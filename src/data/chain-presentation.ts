import type { ChainAnalysisEntry } from './types'

export function getLatestChainEntry(entries: ChainAnalysisEntry[]): ChainAnalysisEntry | undefined {
  return entries.reduce<ChainAnalysisEntry | undefined>(
    (latest, entry) => !latest || entry.timestamp > latest.timestamp ? entry : latest,
    undefined,
  )
}
