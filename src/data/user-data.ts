import { storage, type PreferenceSnapshot } from './storage'
import { getAllChainAnalyses } from './chain-analysis-repo'
import { getAllSessions } from './session-repo'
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

export async function exportStoredUserDataJSON() {
  const [sessions, chainEntries] = await Promise.all([
    getAllSessions(),
    getAllChainAnalyses(),
  ])
  const data = buildUserDataExport(sessions, chainEntries)
  return {
    json: JSON.stringify(data, null, 2),
    preferencesUnavailable: data.preferencesUnavailable === true,
  }
}
