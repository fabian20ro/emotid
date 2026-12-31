import { useCallback, useRef, useState } from 'react'
import type { ChainAnalysisEntry, ChainReflectionEntry } from '../data/types'

export type ChainField = 'situation' | 'noticed' | 'response' | 'outcome'
type Fields = Pick<ChainReflectionEntry, ChainField>
const EMPTY: Fields = { situation: '', noticed: '', response: '', outcome: '' }

export function useChainDraft(onSave: (entry: ChainAnalysisEntry) => Promise<void>) {
  const [fields, setFields] = useState<Fields>(EMPTY)
  const [state, setState] = useState<'editing' | 'saving' | 'error' | { savedId: string }>('editing')
  const status = typeof state === 'string' ? state : 'saved'
  const savedId = typeof state === 'string' ? undefined : state.savedId
  const generation = useRef(0)
  const pending = useRef(false)
  const canSave = status !== 'saving' && Boolean(fields.situation.trim() || fields.noticed.trim())

  const reset = useCallback(() => {
    generation.current += 1
    pending.current = false
    setFields(EMPTY)
    setState('editing')
  }, [])

  const setField = useCallback((field: ChainField, value: string) => {
    if (pending.current) return
    setFields((previous) => ({ ...previous, [field]: value }))
  }, [])

  const clearSaved = async (clear: () => Promise<void>) => {
    if (pending.current) throw new Error('Exercise save in progress')
    const started = generation.current
    await clear()
    if (status === 'saved' && started === generation.current) reset()
  }

  const save = async () => {
    if (pending.current || !canSave) return
    const started = generation.current
    pending.current = true
    setState('saving')
    try {
      const id = crypto.randomUUID()
      await onSave({
        id, timestamp: Date.now(), version: 2,
        situation: fields.situation.trim(), noticed: fields.noticed.trim(),
        response: fields.response.trim(), outcome: fields.outcome.trim(),
      })
      if (started === generation.current) {
        setFields(EMPTY)
        setState({ savedId: id })
      }
    } catch {
      if (started === generation.current) setState('error')
    } finally {
      if (started === generation.current) pending.current = false
    }
  }

  const hasDraft = Object.values(fields).some(Boolean)
  return { fields, hasDraft, canSave, status, savedId, setField, save, reset, clearSaved }
}

export type ChainDraft = ReturnType<typeof useChainDraft>
