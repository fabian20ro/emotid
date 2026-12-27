import { useCallback } from 'react'
import { sessionHistory, getAllSessions, saveSession, deleteSession, clearAllSessions } from '../data/session-repo'
import type { Session } from '../data/types'
import { useHistoryRecords } from './useHistoryRecords'
import { decodeSessions } from '../data/record-validation'

export function useSessionHistory() {
  const { records, loading, error, retry, save: commit, remove: forget, clear } = useHistoryRecords(getAllSessions, sessionHistory, decodeSessions)

  const save = useCallback((record: Session, signal?: AbortSignal, mode?: 'create' | 'update') =>
    commit(record, () => saveSession(record, signal, mode)), [commit])

  const remove = useCallback(async (id: string) => {
    await deleteSession(id)
    forget(id)
  }, [forget])

  const clearAll = useCallback(async () => {
    await clearAllSessions()
    clear()
  }, [clear])

  return { sessions: records, loading, error, retry, save, remove, clearAll }
}
