import { storage, type PreferenceSnapshot } from './storage'
import { readExerciseExport } from './chain-analysis-repo'
import { readSessionExport } from './session-repo'
import type { ChainAnalysisEntry, Session } from './types'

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
    sessions,
    chainEntries,
    preferences,
    ...(preferences === null && { preferencesUnavailable: true as const }),
  }
}

export async function exportStoredUserDataJSON(signal: AbortSignal) {
  const [reflections, exercises] = await Promise.all([readSessionExport(), readExerciseExport()])
  signal.throwIfAborted()
  const data = buildUserDataExport(reflections.sessions, exercises.chainEntries)
  const json = JSON.stringify(data, null, 2)
  // Check after potentially lengthy serialization. The two databases do not
  // share a transaction; never return a file if either check fails.
  await Promise.all([reflections.verify(), exercises.verify()])
  return { json, preferencesUnavailable: data.preferencesUnavailable === true }
}
