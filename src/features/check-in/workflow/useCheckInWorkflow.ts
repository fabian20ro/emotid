import { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react'
import { addReflectionDetail, createSession } from '../../../data/session'
import { storage } from '../../../data/storage'
import type { Session } from '../../../data/types'
import type { AnalysisResult, BaseEmotion } from '../../../models/types'
import type {
  CheckInRoute,
  ReflectionDetail,
  ReflectionSaveOutcome,
} from '../../../navigation/types'
import { buildCheckInCompletion } from './build-completion'
import { createCheckInDraft } from './draft'
import { isAffectPlacement } from '../../../models/dimensional/placement'
import { isCompleteSomaticSelection } from '../../../models/somatic/selection'
import { MODEL_IDS } from '../../../models/constants'
import {
  checkInWorkflowReducer,
  INITIAL_CHECK_IN_WORKFLOW_STATE,
} from './reducer'
import {
  createSessionWriteCoordinator,
  emitSessionWriteDiagnostic,
  SESSION_WRITE_TIMEOUT_MS,
  type SessionWriteCoordinator,
  type SessionWriteDiagnostic,
} from './session-write-coordinator'

interface UseCheckInWorkflowOptions {
  verifiedSessions?: readonly Session[]
  saveSessions: boolean
  saveSession: (session: Session, signal?: AbortSignal, mode?: 'create' | 'update') => Promise<void>
  onShowReflection: (sessionId: string) => void
  onReturnToday: () => void
  writeTimeoutMs?: number
  onWriteDiagnostic?: (diagnostic: SessionWriteDiagnostic) => void
}

export function useCheckInWorkflow({
  verifiedSessions,
  saveSessions,
  saveSession,
  onShowReflection,
  onReturnToday,
  writeTimeoutMs = SESSION_WRITE_TIMEOUT_MS,
  onWriteDiagnostic = emitSessionWriteDiagnostic,
}: UseCheckInWorkflowOptions) {
  const [state, dispatch] = useReducer(
    checkInWorkflowReducer,
    INITIAL_CHECK_IN_WORKFLOW_STATE,
  )
  const activeSessionRef = useRef<Session | null>(null)
  const [currentSession, setCurrentSession] = useState<Session | null>(null)
  const [fields, setFields] = useState(createCheckInDraft)
  const [privateDraft, setPrivateDraft] = useState(false)
  const saveSessionRef = useRef(saveSession)
  const persistence = useRef({ committed: false, private: false })
  const writeCoordinatorRef = useRef<SessionWriteCoordinator | null>(null)
  if (writeCoordinatorRef.current === null) {
    writeCoordinatorRef.current = createSessionWriteCoordinator({
      timeoutMs: writeTimeoutMs,
      onDiagnostic: onWriteDiagnostic,
    })
  }
  const latestWriteRef = useRef<Promise<void> | null>(null)
  const latestBaseWriteRef = useRef<Promise<void> | null>(null)
  const completionInFlightRef = useRef(false)
  const activeCompletionRef = useRef<ReturnType<typeof buildCheckInCompletion> | null>(null)
  const renderedCompletion = state.phase === 'reflecting' ? state.completion : null

  useLayoutEffect(() => {
    if (!verifiedSessions || !currentSession || state.phase !== 'reflecting'
      || !state.sessionCaptured || state.saveState === 'saving') return
    if (verifiedSessions.some(session => session.id === currentSession.id)) return
    persistence.current.private = true
    dispatch({ type: 'removed' })
  }, [verifiedSessions, currentSession, state])

  useEffect(() => {
    saveSessionRef.current = saveSession
  }, [saveSession])

  const reset = useCallback((startedPrivate = false) => {
    persistence.current = { committed: false, private: startedPrivate }
    // A new draft must not cancel an already committed observation/correction.
    // Destructive resets still pause, cancel and drain the coordinator below.
    activeSessionRef.current = null
    activeCompletionRef.current = null
    setCurrentSession(null)
    setFields(createCheckInDraft())
    setPrivateDraft(startedPrivate)
    latestWriteRef.current = null
    latestBaseWriteRef.current = null
    completionInFlightRef.current = false
    dispatch({ type: 'reset' })
  }, [])

  const begin = useCallback(() => {
    reset(!saveSessions || !storage.enabled('saveSessions'))
  }, [reset, saveSessions])

  const queueSessionSave = useCallback((kind: 'base' | 'detail', session: Session) => {
    // Queued revisions share the first physical commit, even if a new draft starts meanwhile.
    const record = persistence.current
    const write = writeCoordinatorRef.current!.enqueue(
      kind,
      async (signal) => {
        await saveSessionRef.current(session, signal, record.committed ? 'update' : 'create')
        record.committed = true
      },
    )
    latestWriteRef.current = write
    return write
  }, [])

  const canSave = useCallback(() => {
    // Never backfill private answers when another tab re-enables saving.
    if (!persistence.current.private && (!saveSessions || !storage.enabled('saveSessions'))) {
      persistence.current.private = true
      setPrivateDraft(true)
    }
    return !persistence.current.private
  }, [saveSessions])

  const draft = useMemo(() => ({ ...fields, onEdit: canSave }), [fields, canSave])

  const persistBaseSession = useCallback((session: Session) => {
    if (!canSave()) {
      dispatch({ type: 'saving-disabled' })
      return
    }

    dispatch({ type: 'save-started' })
    const write = queueSessionSave('base', session)
    latestBaseWriteRef.current = write
    void write.then(
      () => {
        if (latestBaseWriteRef.current !== write) return
        dispatch({
          type: 'base-saved',
          isLatestWrite: latestWriteRef.current === write,
        })
      },
      () => {
        if (latestBaseWriteRef.current === write) {
          dispatch({ type: canSave() ? 'write-failed' : 'saving-disabled' })
        }
      },
    )
  }, [queueSessionSave, canSave])

  const complete = useCallback((
    route: CheckInRoute,
    modelId: string,
    selections: BaseEmotion[],
    results: AnalysisResult[],
    intent: 'new' | 'new-private' | 'revision' = 'revision',
  ) => {
    if (completionInFlightRef.current) return false
    const placement = draft.get('placement')
    const mapObservation = intent === 'revision' && route === 'affect' && modelId === MODEL_IDS.DIMENSIONAL
      && !selections.length && !results.length && isAffectPlacement(placement)
    const bodyObservation = route === 'body' && modelId === MODEL_IDS.SOMATIC && selections.every(isCompleteSomaticSelection)
    if (!mapObservation && (!selections.length || (!results.length && !bodyObservation))) return false

    if (intent !== 'revision') reset(intent === 'new-private')
    completionInFlightRef.current = true
    draft.set('selectedNeedId', undefined)
    draft.set('nextStepId', undefined)
    draft.set('tier4Acknowledged', false)
    const completion = buildCheckInCompletion({ route, modelId, selections, results, ...(mapObservation ? { placement } : {}) })
    activeCompletionRef.current = completion
    const existing = activeSessionRef.current
    let session = createSession(
      completion,
      existing ? { id: existing.id, timestamp: existing.timestamp } : undefined,
    )
    const observation = completion.outcome || completion.placement
    if (existing && !observation) {
      const sameResults = existing.results.length === results.length
        && existing.results.every((previous) => results.some((result) => result.id === previous.id))
      const retainedIds = !sameResults && existing.reflectionAnswer === 'no' ? undefined
        : existing.selectedResultIds?.filter((id) => results.some((result) => result.id === id))
      const selectedResultIds = retainedIds?.length && results.length > 1 ? retainedIds : undefined
      const reflectionAnswer = sameResults ? existing.reflectionAnswer : undefined
      session = addReflectionDetail(session, { reflectionAnswer, selectedResultIds })
      draft.set('fit', reflectionAnswer)
      draft.set('selectedResultIds', selectedResultIds)
    }
    if (observation) {
      draft.set('fit', undefined)
      draft.set('selectedResultIds', undefined)
    }
    activeSessionRef.current = session
    setCurrentSession(session)
    dispatch({ type: 'completed', completion, saveEnabled: saveSessions && !persistence.current.private })
    persistBaseSession(session)
    onShowReflection(session.id)
    window.setTimeout(() => {
      completionInFlightRef.current = false
    }, 0)
    return true
  }, [draft, onShowReflection, persistBaseSession, reset, saveSessions])

  const saveReflection = useCallback(async (
    detail: ReflectionDetail,
  ): Promise<ReflectionSaveOutcome> => {
    const session = activeSessionRef.current
    if (!session) return 'not-saved'

    const updated = addReflectionDetail(session, detail)
    activeSessionRef.current = updated
    setCurrentSession(updated)
    if (!canSave()) {
      dispatch({ type: 'saving-disabled' })
      return 'not-saved'
    }
    dispatch({ type: 'save-started' })
    const write = queueSessionSave('detail', updated)
    try {
      await write
      if (latestWriteRef.current === write) {
        dispatch({ type: 'write-succeeded' })
      }
      return 'saved'
    } catch (error) {
      if (latestWriteRef.current === write && !canSave()) {
        dispatch({ type: 'saving-disabled' })
        return 'not-saved'
      }
      if (latestWriteRef.current === write) {
        dispatch({ type: 'write-failed' })
      }
      throw error
    }
  }, [queueSessionSave, canSave])

  const retryBaseSave = useCallback(() => {
    if (activeSessionRef.current) persistBaseSession(activeSessionRef.current)
  }, [persistBaseSession])

  const finish = useCallback(() => {
    // A revision keeps the session ID but owns a different completion.
    if (!renderedCompletion || renderedCompletion !== activeCompletionRef.current) return
    reset()
    onReturnToday()
  }, [renderedCompletion, onReturnToday, reset])

  const runExclusiveReset = useCallback(async (action: () => Promise<void>) => {
    completionInFlightRef.current = true
    const coordinator = writeCoordinatorRef.current!
    try {
      await coordinator.pauseAndDrain()
      await action()
    } finally {
      // A failed multi-store clear may already have erased sessions. Never retain
      // a draft that could reinsert them when the coordinator resumes.
      reset()
      coordinator.resume()
    }
  }, [reset])

  return {
    state,
    draft,
    privateDraft,
    currentSession,
    begin,
    complete,
    saveReflection,
    retryBaseSave,
    finish,
    runExclusiveReset,
  }
}
