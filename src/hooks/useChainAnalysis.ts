import { useCallback } from 'react'
import { exerciseHistory, getAllChainAnalyses, saveChainAnalysis, deleteChainAnalysis, clearAllChainAnalyses } from '../data/chain-analysis-repo'
import type { ChainAnalysisEntry } from '../data/types'
import { decodeChainEntries } from '../data/record-validation'
import { useHistoryRecords } from './useHistoryRecords'

export function useChainAnalysis() {
  const { records, loading, error, retry, save: commit, remove: forget, clear } = useHistoryRecords(
    getAllChainAnalyses, exerciseHistory, decodeChainEntries,
  )

  const save = useCallback((record: ChainAnalysisEntry) =>
    commit(record, () => saveChainAnalysis(record)), [commit])

  const remove = useCallback(async (id: string) => {
    await deleteChainAnalysis(id)
    forget(id)
  }, [forget])

  const clearAll = useCallback(async () => {
    await clearAllChainAnalyses()
    clear()
  }, [clear])

  return { entries: records, loading, error, retry, save, remove, clearAll }
}
