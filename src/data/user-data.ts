import { storage, type PreferenceSnapshot } from './storage'
import { readExerciseExport } from './chain-analysis-repo'
import { readSessionExport } from './session-repo'
import { StaleStorageError } from './guarded-store'
import type { ChainAnalysisEntry, SerializedSelection, Session } from './types'
import type { AnalysisResult } from '../models/types'

// Only copy named scalar fields from decoded records. Nested objects need
// their own projection: IndexedDB can contain more than the TypeScript shape.
function pick<T, K extends keyof T>(source: T, ...keys: K[]): Pick<T, K> {
  const result = {} as Pick<T, K>
  for (const key of keys) if (source[key] !== undefined) result[key] = source[key]
  return result
}

const label = (value: AnalysisResult['label']) => pick(value, 'ro', 'en')

function exportSelection({ emotionId, label: name, extras }: SerializedSelection): SerializedSelection {
  const selection: SerializedSelection = { emotionId, label: label(name) }
  if (extras) {
    selection.extras = {}
    if (typeof extras.sensationType === 'string') selection.extras.sensationType = extras.sensationType
    if (Number.isFinite(extras.intensity)) selection.extras.intensity = extras.intensity
  }
  return selection
}

function exportResult(value: AnalysisResult) {
  return {
    ...pick(value, 'id', 'color', 'needId', 'valence', 'arousal'),
    label: label(value.label),
    ...(value.description && { description: label(value.description) }),
    ...(value.needs && { needs: label(value.needs) }),
    ...(value.matchStrength && { matchStrength: label(value.matchStrength) }),
    ...(value.componentLabels && { componentLabels: value.componentLabels.map(label) }),
    ...(value.hierarchyPath && { hierarchyPath: value.hierarchyPath.map(label) }),
    // Somatic results predate the common result contract.
    ...('score' in value && Number.isFinite(value.score) && { score: value.score }),
  }
}

function exportSession(value: Session): Session {
  return {
    ...pick(value, 'id', 'timestamp', 'modelId', 'crisisTier', 'reflectionAnswer', 'explicitFit',
      'categoricalNo', 'interventionResponse', 'entryRoute', 'outcome', 'selectedNeed',
      'selectedNeedId', 'nextStep', 'nextStepId'),
    selections: value.selections.map(exportSelection),
    results: value.results.map(exportResult),
    ...(value.placement && { placement: pick(value.placement, 'valence', 'arousal') }),
    ...(value.selectedResultIds && { selectedResultIds: [...value.selectedResultIds] }),
  }
}

function exportExercise(value: ChainAnalysisEntry): ChainAnalysisEntry {
  if ('version' in value && value.version === 2) {
    return pick(value, 'id', 'timestamp', 'version', 'situation', 'noticed', 'response', 'outcome')
  }
  if ('triggeringEvent' in value) {
    return pick(value, 'id', 'timestamp', 'triggeringEvent', 'vulnerabilityFactors', 'promptingEvent',
      'emotion', 'urge', 'action', 'consequence')
  }
  throw new Error('Unsupported exercise format')
}

export interface UserDataExport {
  schemaVersion: 3
  exportedAt: string
  sessions: Session[]
  chainEntries: ChainAnalysisEntry[]
  preferences: PreferenceSnapshot | null
  preferencesUnavailable?: true
}

export function buildUserDataExport(
  sessions: Session[],
  chainEntries: ChainAnalysisEntry[],
  preferences: PreferenceSnapshot | null = storage.getPreferenceSnapshot(),
  exportedAt = new Date().toISOString(),
): UserDataExport {
  return {
    schemaVersion: 3,
    exportedAt,
    sessions: sessions.map(exportSession),
    chainEntries: chainEntries.map(exportExercise),
    preferences: preferences && {
      ...pick(preferences, 'model', 'language', 'saveSessions', 'dimensionalAxisHintSeen', 'allowExternalAI', 'theme'),
      dismissedHints: [...preferences.dismissedHints],
    },
    ...(preferences === null && { preferencesUnavailable: true as const }),
  }
}

export async function exportStoredUserDataJSON(signal: AbortSignal) {
  const [reflections, exercises] = await Promise.all([readSessionExport(), readExerciseExport()])
  signal.throwIfAborted()
  const preferences = storage.getPreferenceSnapshot()
  const data = buildUserDataExport(reflections.sessions, exercises.chainEntries, preferences)
  const json = JSON.stringify(data, null, 2)
  // Check after potentially lengthy serialization. The two databases do not
  // share a transaction; never return a file if either check fails.
  await Promise.all([reflections.verify(), exercises.verify()])
  if (preferences && JSON.stringify(preferences) !== JSON.stringify(storage.getPreferenceSnapshot())) {
    throw new StaleStorageError()
  }
  return { json, preferencesUnavailable: data.preferencesUnavailable === true }
}
