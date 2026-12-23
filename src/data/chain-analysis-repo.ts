import { createGuardedStore } from './guarded-store'
import type { ChainAnalysisEntry } from './types'
import { decodeChainEntries } from './record-validation'

const store = createGuardedStore('emot-id-chain-analysis', 'entries')
export const exerciseHistory = store.history

export async function saveChainAnalysis(entry: ChainAnalysisEntry): Promise<void> {
  await store.put(entry.id, entry, undefined, 'create')
}

function sortedEntries(allValues: unknown[]): ChainAnalysisEntry[] {
  const entries = decodeChainEntries(allValues)
  return entries.sort((a, b) => b.timestamp - a.timestamp)
}

export async function getAllChainAnalyses(): Promise<ChainAnalysisEntry[]> {
  return sortedEntries(await store.values())
}

export async function readExerciseExport() {
  const { values, verify } = await store.exportSnapshot()
  return { chainEntries: sortedEntries(values), verify }
}

export async function clearAllChainAnalyses(): Promise<void> {
  await store.clear()
}

export async function deleteChainAnalysis(id: string): Promise<void> {
  await store.delete(id)
}
