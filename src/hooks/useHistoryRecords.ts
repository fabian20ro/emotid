import { useState, useCallback, useEffect, useRef } from 'react'
import type { createGuardedStore } from '../data/guarded-store'

type History = ReturnType<typeof createGuardedStore>['history']

function newestFirst(a: { timestamp?: number }, b: { timestamp?: number }) {
  return (b.timestamp ?? 0) - (a.timestamp ?? 0)
}

export function useHistoryRecords<T extends { id: string; timestamp?: number }>(
  load: () => Promise<T[]>, history: History, decodeEdits?: (rows: unknown[]) => T[],
) {
  const [records, setRecords] = useState<T[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [reload, setReload] = useState(0)
  const generation = useRef(0)
  const changes = useRef(0)

  useEffect(() => {
    let active = true
    let hydrating = true
    const started = generation.current
    let retained: ReadonlySet<IDBValidKey> | undefined
    const edits = new Map<string, T>()
    const unsubscribe = history.subscribe(keys => {
      changes.current++
      if (!keys) {
        generation.current++
        setRecords([])
        setError(true)
        setLoading(false)
        return
      }
      if (hydrating) retained = keys
      setRecords(previous => previous.filter(record => keys.has(record.id)))
    }, decodeEdits ? (rows, additions) => {
      const updates = new Map(decodeEdits(rows).map(row => [row.id, row]))
      if (hydrating) updates.forEach((row, id) => edits.set(id, row))
      setRecords(previous => additions
        ? [...updates.values(), ...previous.filter(record => !updates.has(record.id))].sort(newestFirst)
        : previous.map(record => updates.get(record.id) ?? record))
    } : undefined)
    load().then(async loaded => {
      if (!active || started !== generation.current) return
      // A peer can erase data during recovery even if its notification never arrives.
      if (reload && !await history.check()) throw new Error('Unverified history')
      if (!active || started !== generation.current) return
      setError(false)
      const snapshot = retained
      const current = edits.size ? loaded.map(record => edits.get(record.id) ?? record) : loaded
      setRecords(previous => {
        if (!snapshot && !previous.length) return current
        const ids = new Set(previous.map(record => record.id))
        return [...previous, ...current.filter(record => !ids.has(record.id) && (!snapshot || snapshot.has(record.id)))].sort(newestFirst)
      })
    }).catch(() => {
      if (active && started === generation.current) setError(true)
    }).finally(() => {
      if (active && started === generation.current) setLoading(false)
      hydrating = false
      edits.clear()
      retained = undefined
    })
    return () => { active = false; unsubscribe() }
  }, [load, history, reload, decodeEdits])

  const save = useCallback(async (record: T, write: () => Promise<void>) => {
    const started = generation.current
    const revision = changes.current
    await write()
    if (revision !== changes.current && !await history.check(record.id)) return
    if (started === generation.current) {
      setRecords(previous => [record, ...previous.filter(item => item.id !== record.id)].sort(newestFirst))
      // One successful write does not prove that the rest of the history is readable.
      if (error) setReload(previous => previous + 1)
    }
  }, [error, history])

  const remove = useCallback((id: string) => {
    setRecords(previous => previous.filter(record => record.id !== id))
  }, [])

  const clear = useCallback(() => {
    generation.current++
    setRecords([])
    setError(false)
    setLoading(false)
  }, [])

  const retry = useCallback(() => {
    if (!error || loading) return
    setLoading(true)
    setRecords([])
    setReload(previous => previous + 1)
  }, [error, loading])

  return { records, loading, error, save, remove, clear, retry }
}
