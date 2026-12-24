import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Session } from '../../../data/types'
import { decodeSessions } from '../../../data/record-validation'
import { isSessionEligibleForPatterns } from '../../../data/session-policy'
import type { AnalysisResult, BaseEmotion } from '../../../models/types'
import { somaticRegions } from '../../../models/somatic'
import { useCheckInWorkflow } from './useCheckInWorkflow'
import { CheckInDraftContext, useDraftState } from './draft'

const selection: BaseEmotion = {
  id: 'joy',
  label: { en: 'joy', ro: 'bucurie' },
  color: '#ffd54f',
}
const analysis: AnalysisResult = {
  ...selection,
  description: { en: 'Possible joy.', ro: 'Posibilă bucurie.' },
}

function renderWorkflow(
  saveSession: (session: Session, signal?: AbortSignal) => Promise<void>,
  saveSessions = true,
  writeTimeoutMs?: number,
) {
  const onShowReflection = vi.fn()
  const onReturnToday = vi.fn()
  const hook = renderHook(() => useCheckInWorkflow({
    saveSessions,
    saveSession,
    onShowReflection,
    onReturnToday,
    writeTimeoutMs,
  }))
  return { ...hook, onShowReflection, onReturnToday }
}

describe('useCheckInWorkflow', () => {
  it('only withdraws an acknowledged reflection missing from verified history', async () => {
    let acknowledge!: () => void
    const save = vi.fn(() => new Promise<void>(resolve => { acknowledge = resolve }))
    const { result, rerender } = renderHook((verifiedSessions: Session[] | undefined) => useCheckInWorkflow({
      saveSessions: true, saveSession: save, verifiedSessions, onShowReflection: vi.fn(), onReturnToday: vi.fn(),
    }), { initialProps: [] as Session[] | undefined })
    act(() => { result.current.complete('words', 'wheel', [selection], [analysis]) })
    await waitFor(() => expect(save).toHaveBeenCalledOnce())
    expect(result.current.state).toMatchObject({ saveState: 'saving' })
    const current = result.current.currentSession!
    rerender(undefined)
    await act(async () => acknowledge())
    expect(result.current.state).toMatchObject({ saveState: 'saved' })
    rerender([current])
    expect(result.current.state).toMatchObject({ saveState: 'saved' })
    rerender([{ ...current, id: 'unrelated' }])
    expect(result.current.state).toMatchObject({ saveState: 'removed' })
    rerender(undefined)
    await act(async () => {
      expect(await result.current.saveReflection({ reflectionAnswer: 'yes' })).toBe('not-saved')
    })
    act(() => result.current.retryBaseSave())
    expect(result.current.state).toMatchObject({ saveState: 'removed' })
    expect(save).toHaveBeenCalledOnce()
  })

  it.each(['storage', 'local'] as const)('protects changes made during a temporary %s opt-out', async (source) => {
    const save = vi.fn().mockResolvedValue(undefined)
    const { result, rerender } = renderHook((saveSessions) => useCheckInWorkflow({
      saveSessions, saveSession: save, onShowReflection: vi.fn(), onReturnToday: vi.fn(),
    }), { initialProps: true })
    act(() => { result.current.complete('words', 'wheel', [selection], [analysis]) })
    await waitFor(() => expect(result.current.state).toMatchObject({ saveState: 'saved' }))
    if (source === 'local') rerender(false)
    else localStorage.setItem('emot-id-save-sessions', 'false')
    try {
      const need = renderHook(() => useDraftState('selectedNeedId', undefined), {
        wrapper: ({ children }) => <CheckInDraftContext.Provider value={result.current.draft}>{children}</CheckInDraftContext.Provider>,
      })
      act(() => need.result.current[1]('rest'))
    } finally {
      localStorage.removeItem('emot-id-save-sessions')
      rerender(true)
    }
    await act(async () => { await result.current.saveReflection({ selectedNeedId: 'rest' }) })
    act(() => result.current.retryBaseSave())
    expect(result.current.state).toMatchObject({ saveState: 'disabled', sessionCaptured: true })
    expect(save).toHaveBeenCalledOnce()
  })

  it('accepts only explicit affect observations, without inferred emotions or patterns', async () => {
    const save = vi.fn().mockResolvedValue(undefined)
    const { result } = renderWorkflow(save)
    const observe = () => result.current.complete('affect', 'dimensional', [], [])
    for (const placement of [null, { valence: NaN, arousal: 0 }, { valence: 0, arousal: -2 }]) {
      result.current.draft.set('placement', placement)
      expect(observe()).toBe(false)
    }
    const placement = { valence: 0, arousal: 0 }
    result.current.draft.set('placement', placement)
    expect(result.current.complete('affect', 'wheel', [], [])).toBe(false)
    act(() => { expect(observe()).toBe(true) })
    await waitFor(() => expect(save).toHaveBeenCalledOnce())
    const [session] = decodeSessions([save.mock.calls[0][0]])
    expect(session).toMatchObject({ placement, selections: [], results: [], crisisTier: 'none' })
    // Older tabs reject the entire history for any unknown outcome discriminator.
    expect(session.outcome).toBeUndefined()
    expect(isSessionEligibleForPatterns(session)).toBe(false)
    for (const invalid of [{ placement: null }, { placement: { valence: 1.1, arousal: 0 } },
      { entryRoute: 'body' }, { results: [analysis] }, { selections: [selection] }, { reflectionAnswer: 'yes' },
      { outcome: 'body-observation' }, { selectedResultIds: [] }, { crisisTier: 'tier4' }]) {
      expect(() => decodeSessions([{ ...session, ...invalid }])).toThrow()
    }
    act(() => { result.current.complete('affect', 'dimensional', [selection], [analysis]) })
    await waitFor(() => expect(save).toHaveBeenCalledTimes(2))
    const [revision] = decodeSessions([save.mock.calls[1][0]])
    expect(revision.id).toBe(session.id)
    expect(revision.placement).toBeUndefined()
    expect(revision.outcome).toBeUndefined()
  })

  it('keeps a draft private if saving resumes before its first completion', async () => {
    const save = vi.fn().mockResolvedValue(undefined)
    const { result } = renderWorkflow(save)
    localStorage.setItem('emot-id-save-sessions', 'false')
    try {
      act(() => result.current.begin())
    } finally {
      localStorage.removeItem('emot-id-save-sessions')
    }
    act(() => { result.current.complete('words', 'wheel', [selection], [analysis]) })
    expect(result.current.state).toMatchObject({ saveState: 'disabled', sessionCaptured: false })
    await act(async () => { await result.current.saveReflection({ reflectionAnswer: 'yes' }) })
    act(() => result.current.retryBaseSave())
    expect(save).not.toHaveBeenCalled()

    act(() => result.current.begin())
    act(() => { result.current.complete('words', 'wheel', [selection], [analysis]) })
    await waitFor(() => expect(result.current.state).toMatchObject({ saveState: 'saved' }))
    expect(save).toHaveBeenCalledOnce()
  })

  it('keeps the previous saved version distinct from a private revision', async () => {
    const save = vi.fn().mockResolvedValue(undefined)
    const { result } = renderWorkflow(save)
    act(() => { result.current.complete('quick', 'wheel', [selection], [analysis]) })
    await waitFor(() => expect(result.current.state).toMatchObject({ saveState: 'saved' }))
    localStorage.setItem('emot-id-save-sessions', 'false')
    try {
      act(() => { result.current.complete('quick', 'wheel', [selection], [analysis], 'revision') })
      expect(result.current.state).toMatchObject({ saveState: 'disabled', sessionCaptured: true })
      expect(save).toHaveBeenCalledOnce()
    } finally {
      localStorage.removeItem('emot-id-save-sessions')
    }
  })

  it('does not backfill a private reflection after another tab enables saving', async () => {
    const save = vi.fn().mockResolvedValue(undefined)
    const { result } = renderWorkflow(save)
    localStorage.setItem('emot-id-save-sessions', 'false')
    try {
      act(() => { result.current.complete('quick', 'wheel', [selection], [analysis]) })
    } finally {
      localStorage.removeItem('emot-id-save-sessions')
    }
    await act(async () => { await result.current.saveReflection({ reflectionAnswer: 'yes' }) })
    expect(save).not.toHaveBeenCalled()
    expect(result.current.state).toMatchObject({ saveState: 'disabled' })
  })

  it('revises between observation-only and suggested results without stale completion metadata', async () => {
    const save = vi.fn<(session: Session) => Promise<void>>().mockResolvedValue(undefined)
    const { result } = renderWorkflow(save)
    const signal = { ...somaticRegions.chest, selectedSensation: 'pressure', selectedIntensity: 1 }
    act(() => { result.current.complete('body', 'somatic', [signal], []) })
    await waitFor(() => expect(save).toHaveBeenCalledOnce())
    const original = save.mock.calls[0][0]
    expect(original).toMatchObject({ outcome: 'body-observation', crisisTier: 'none' })
    act(() => { result.current.complete('body', 'somatic', [signal], [{ ...analysis, id: 'despair' }], 'revision') })
    await waitFor(() => expect(save).toHaveBeenCalledTimes(2))
    expect(save.mock.calls[1][0]).toMatchObject({ id: original.id, timestamp: original.timestamp, crisisTier: 'tier1' })
    expect(save.mock.calls[1][0].outcome).toBeUndefined()
    await act(async () => { await result.current.saveReflection({ reflectionAnswer: 'yes', selectedNeedId: 'support' }) })
    act(() => { result.current.complete('body', 'somatic', [signal], [], 'revision') })
    await waitFor(() => expect(save).toHaveBeenCalledTimes(4))
    const observed = save.mock.calls[3][0]
    expect(observed).toMatchObject({ id: original.id, timestamp: original.timestamp, outcome: 'body-observation', crisisTier: 'none' })
    expect(observed.reflectionAnswer).toBeUndefined()
    expect(observed.selectedNeedId).toBeUndefined()
    expect(result.current.draft.get('fit')).toBeUndefined()
  })
  it.each([
    { ids: undefined, answer: 'yes', nextIds: undefined, nextAnswer: 'yes' },
    { ids: undefined, answer: 'no', nextIds: undefined, nextAnswer: 'no' },
    { ids: ['joy'], answer: 'yes', nextIds: ['joy'], nextAnswer: 'yes' },
    { ids: ['joy'], answer: 'no', nextIds: ['joy'], nextAnswer: 'no' },
    { ids: ['joy'], answer: undefined, nextIds: ['joy'], nextAnswer: undefined },
  ] as const)('restores the exact answer for reordered but identical results: $answer / $ids', async ({ ids, answer, nextIds, nextAnswer }) => {
    const save = vi.fn<(session: Session) => Promise<void>>().mockResolvedValue(undefined)
    const { result } = renderWorkflow(save)
    const other = { ...analysis, id: 'gratitude' }
    act(() => { result.current.complete('body', 'somatic', [selection], [analysis, other]) })
    await waitFor(() => expect(save).toHaveBeenCalledOnce())
    await act(async () => { await result.current.saveReflection({ reflectionAnswer: answer, selectedResultIds: ids && [...ids] }) })
    act(() => { result.current.complete('body', 'somatic', [selection], [other, analysis]) })
    await waitFor(() => expect(save).toHaveBeenCalledTimes(3))
    expect(save.mock.calls[2][0]).toMatchObject({ reflectionAnswer: nextAnswer, selectedResultIds: nextIds })
    expect(result.current.draft.get('fit')).toBe(nextAnswer)
  })

  it.each([
    { ids: ['joy', 'gratitude'], answer: 'yes', nextIds: ['joy'], eligible: true },
    { ids: ['joy'], answer: undefined, nextIds: ['joy'], eligible: true },
    { ids: ['joy'], answer: 'no', nextIds: undefined, eligible: false },
    { ids: ['gratitude'], answer: 'yes', nextIds: undefined, eligible: false },
    { ids: [], answer: 'no', nextIds: undefined, eligible: false },
  ] as const)('retains only non-rejected choices without inferring fit after revision: $ids / $answer', async ({ ids, answer, nextIds, eligible }) => {
    const save = vi.fn<(session: Session) => Promise<void>>().mockResolvedValue(undefined)
    const { result } = renderWorkflow(save)
    act(() => { result.current.complete('body', 'somatic', [selection], [analysis, { ...analysis, id: 'gratitude' }]) })
    await waitFor(() => expect(save).toHaveBeenCalledOnce())
    await act(async () => { await result.current.saveReflection({ reflectionAnswer: answer, selectedResultIds: [...ids] }) })
    act(() => { result.current.complete('body', 'somatic', [selection], [analysis, { ...analysis, id: 'grief' }]) })
    await waitFor(() => expect(save).toHaveBeenCalledTimes(3))
    const revised = save.mock.calls[2][0]
    expect(revised.reflectionAnswer).toBeUndefined()
    expect(revised.selectedResultIds).toEqual(nextIds)
    expect(result.current.draft.get('fit')).toBeUndefined()
    expect(result.current.draft.get('selectedResultIds')).toEqual(nextIds)
    expect(isSessionEligibleForPatterns(revised)).toBe(eligible)
  })

  it.each(['yes', 'partly', 'no'] as const)('requires a fresh global %s answer when result identities change', async (answer) => {
    const save = vi.fn<(session: Session) => Promise<void>>().mockResolvedValue(undefined)
    const { result } = renderWorkflow(save)
    act(() => { result.current.complete('body', 'somatic', [selection], [analysis]) })
    await waitFor(() => expect(save).toHaveBeenCalledOnce())
    await act(async () => { await result.current.saveReflection({ reflectionAnswer: answer }) })
    act(() => { result.current.draft.set('fit', answer) })
    const originalId = result.current.currentSession!.id
    act(() => { result.current.complete('body', 'somatic', [selection], [{ ...analysis, id: 'grief' }]) })
    await waitFor(() => expect(save).toHaveBeenCalledTimes(3))

    const revised = save.mock.calls[2][0]
    expect(revised.id).toBe(originalId)
    expect(revised.reflectionAnswer).toBeUndefined()
    expect(revised.selectedResultIds).toBeUndefined()
    expect(result.current.draft.get('fit')).toBeUndefined()
    expect(isSessionEligibleForPatterns(revised)).toBe(false)
  })

  it('invalidates the active reflection even if a destructive reset partly fails', async () => {
    const save = vi.fn().mockResolvedValue(undefined)
    const { result } = renderWorkflow(save)
    act(() => { result.current.complete('quick', 'quick-check-in', [selection], [analysis]) })
    await waitFor(() => expect(save).toHaveBeenCalledOnce())
    await act(async () => {
      await expect(result.current.runExclusiveReset(async () => { throw new Error('one store failed') })).rejects.toThrow('one store failed')
    })
    expect(result.current.currentSession).toBeNull()
    expect(result.current.state).toEqual({ phase: 'idle' })
    await act(async () => { expect(await result.current.saveReflection({ reflectionAnswer: 'yes' })).toBe('not-saved') })
    expect(save).toHaveBeenCalledOnce()
  })
  it.each(['new', 'revision'] as const)('does not let an old exit close a %s completion', async (intent) => {
    let release!: () => void
    const save = vi.fn<(session: Session) => Promise<void>>()
      .mockResolvedValueOnce(undefined)
      .mockImplementationOnce(() => new Promise((resolve) => { release = resolve }))
      .mockResolvedValue(undefined)
    const { result, onReturnToday } = renderWorkflow(save)
    act(() => { result.current.complete('quick', 'quick-check-in', [selection], [analysis]) })
    await waitFor(() => expect(save).toHaveBeenCalledOnce())
    const oldFinish = result.current.finish
    let detail!: Promise<unknown>
    act(() => { detail = result.current.saveReflection({ reflectionAnswer: 'no' }) })
    await waitFor(() => expect(save).toHaveBeenCalledTimes(2))
    await new Promise((resolve) => setTimeout(resolve, 10))
    act(() => { result.current.complete('quick', 'quick-check-in', [selection], [analysis], intent) })
    const newId = result.current.currentSession!.id
    await act(async () => { release(); await detail; oldFinish() })
    await waitFor(() => expect(save).toHaveBeenCalledTimes(3))
    expect(save.mock.calls[1][0].reflectionAnswer).toBe('no')
    expect(save.mock.calls[2][0].id).toBe(newId)
    expect(result.current.currentSession?.id).toBe(newId)
    expect(onReturnToday).not.toHaveBeenCalled()
  })

  it('keeps the latest rejection in memory while writes are pending, and retries it after failure', async () => {
    let rejectDetail!: (error: Error) => void
    const save = vi.fn<(session: Session) => Promise<void>>()
      .mockResolvedValueOnce(undefined)
      .mockImplementationOnce(() => new Promise((_, reject) => { rejectDetail = reject }))
      .mockResolvedValue(undefined)
    const { result } = renderWorkflow(save)
    act(() => { result.current.complete('quick', 'quick-check-in', [selection], [analysis]) })
    await waitFor(() => expect(save).toHaveBeenCalledOnce())
    let write!: Promise<unknown>
    act(() => { write = result.current.saveReflection({ reflectionAnswer: 'no' }).catch(() => undefined) })
    expect(result.current.currentSession?.reflectionAnswer).toBe('no')
    expect(result.current.state).toMatchObject({ saveState: 'saving' })
    await waitFor(() => expect(save).toHaveBeenCalledTimes(2))
    await act(async () => { rejectDetail(new Error('disk')); await write })
    expect(result.current.state).toMatchObject({ saveState: 'error' })
    act(() => result.current.retryBaseSave())
    await waitFor(() => expect(result.current.state).toMatchObject({ saveState: 'saved' }))
    expect(save.mock.calls[2][0].reflectionAnswer).toBe('no')
  })

  it('starts a distinct quick entry after an abandoned reflection without overwriting it', async () => {
    const save = vi.fn<(session: Session) => Promise<void>>().mockResolvedValue(undefined)
    const { result } = renderWorkflow(save)
    act(() => { result.current.complete('affect', 'dimensional', [selection], [analysis]) })
    await waitFor(() => expect(save).toHaveBeenCalledOnce())
    const original = save.mock.calls[0][0]
    await new Promise((resolve) => setTimeout(resolve, 10))
    act(() => {
      result.current.complete('quick', 'quick-check-in', [selection], [analysis], 'new')
      result.current.complete('quick', 'quick-check-in', [selection], [analysis], 'new')
    })
    await waitFor(() => expect(save).toHaveBeenCalledTimes(2))
    expect(save.mock.calls[1][0].id).not.toBe(original.id)
    expect(save.mock.calls[1][0].timestamp).toBeGreaterThan(original.timestamp)
    expect(original.entryRoute).toBe('affect')
  })

  it('keeps the original identity during an explicit revision', async () => {
    const save = vi.fn<(session: Session) => Promise<void>>().mockResolvedValue(undefined)
    const { result } = renderWorkflow(save)
    act(() => { result.current.complete('words', 'wheel', [selection], [analysis]) })
    await waitFor(() => expect(save).toHaveBeenCalledOnce())
    await new Promise((resolve) => setTimeout(resolve, 10))
    act(() => { result.current.complete('words', 'wheel', [selection], [analysis], 'revision') })
    await waitFor(() => expect(save).toHaveBeenCalledTimes(2))
    expect(save.mock.calls[1][0].id).toBe(save.mock.calls[0][0].id)
    expect(save.mock.calls[1][0].timestamp).toBe(save.mock.calls[0][0].timestamp)
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('performs no write when local saving is disabled', async () => {
    const saveSession = vi.fn<(session: Session) => Promise<void>>()
    const { result, onShowReflection } = renderWorkflow(saveSession, false)

    act(() => {
      expect(result.current.complete(
        'quick',
        'quick-check-in',
        [selection],
        [analysis],
      )).toBe(true)
    })

    expect(onShowReflection).toHaveBeenCalledOnce()
    expect(saveSession).not.toHaveBeenCalled()
    expect(result.current.state).toMatchObject({
      phase: 'reflecting',
      saveState: 'disabled',
    })
    await expect(result.current.saveReflection({ reflectionAnswer: 'yes' }))
      .resolves.toBe('not-saved')
  })

  it('retries a failed base write without changing session identity', async () => {
    vi.spyOn(crypto, 'randomUUID').mockReturnValue('00000000-0000-4000-8000-000000000001')
    const saveSession = vi.fn<(session: Session) => Promise<void>>()
      .mockRejectedValueOnce(new Error('disk unavailable'))
      .mockResolvedValueOnce(undefined)
    const { result } = renderWorkflow(saveSession)

    act(() => {
      result.current.complete('quick', 'quick-check-in', [selection], [analysis])
    })
    await waitFor(() => {
      expect(result.current.state).toMatchObject({
        phase: 'reflecting',
        saveState: 'error',
      })
    })

    act(() => result.current.retryBaseSave())
    await waitFor(() => {
      expect(result.current.state).toMatchObject({
        phase: 'reflecting',
        saveState: 'saved',
        sessionCaptured: true,
      })
    })

    expect(saveSession).toHaveBeenCalledTimes(2)
    expect(saveSession.mock.calls[0][0].id).toBe('00000000-0000-4000-8000-000000000001')
    expect(saveSession.mock.calls[1][0].id).toBe('00000000-0000-4000-8000-000000000001')
  })

  it('orders optional details after the base write and keeps one identity', async () => {
    vi.spyOn(crypto, 'randomUUID').mockReturnValue('00000000-0000-4000-8000-000000000002')
    const writes: string[] = []
    let releaseBase: (() => void) | undefined
    const saveSession = vi.fn<(session: Session) => Promise<void>>().mockImplementation(async (session) => {
      writes.push(session.reflectionAnswer ? 'detail-start' : 'base-start')
      if (!session.reflectionAnswer) {
        await new Promise<void>((resolve) => {
          releaseBase = resolve
        })
        writes.push('base-end')
      } else {
        writes.push('detail-end')
      }
    })
    const { result } = renderWorkflow(saveSession)

    act(() => {
      result.current.complete('quick', 'quick-check-in', [selection], [analysis])
    })
    const detailWrite = result.current.saveReflection({ reflectionAnswer: 'yes' })
    await waitFor(() => expect(writes).toEqual(['base-start']))

    act(() => releaseBase?.())
    await expect(detailWrite).resolves.toBe('saved')

    expect(writes).toEqual([
      'base-start',
      'base-end',
      'detail-start',
      'detail-end',
    ])
    expect(saveSession.mock.calls[0][0].id).toBe('00000000-0000-4000-8000-000000000002')
    expect(saveSession.mock.calls[1][0].id).toBe('00000000-0000-4000-8000-000000000002')
  })

  it('fails a stuck save after the deadline and makes retry recoverable after late settlement', async () => {
    vi.useFakeTimers()
    let releaseBase: (() => void) | undefined
    const saveSession = vi.fn<(session: Session) => Promise<void>>()
      .mockImplementationOnce(() => new Promise<void>((resolve) => {
        releaseBase = resolve
      }))
      .mockResolvedValue(undefined)
    const { result } = renderWorkflow(saveSession, true, 1_000)

    act(() => {
      result.current.complete('quick', 'quick-check-in', [selection], [analysis])
    })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_000)
    })
    expect(result.current.state).toMatchObject({ saveState: 'error' })

    act(() => result.current.retryBaseSave())
    await act(async () => Promise.resolve())
    expect(result.current.state).toMatchObject({ saveState: 'error' })
    expect(saveSession).toHaveBeenCalledOnce()

    await act(async () => {
      releaseBase?.()
      await Promise.resolve()
      await Promise.resolve()
    })
    act(() => result.current.retryBaseSave())
    await act(async () => {
      await Promise.resolve()
      await Promise.resolve()
    })

    expect(saveSession).toHaveBeenCalledTimes(2)
    expect(result.current.state).toMatchObject({
      saveState: 'saved',
      sessionCaptured: true,
    })
  })

  it('drains an in-flight write before running an exclusive local-data reset', async () => {
    let releaseBase: (() => void) | undefined
    const saveSession = vi.fn<(session: Session, signal?: AbortSignal) => Promise<void>>()
      .mockImplementation(() => new Promise<void>((resolve) => {
        releaseBase = resolve
      }))
    const clearStores = vi.fn().mockResolvedValue(undefined)
    const { result } = renderWorkflow(saveSession)

    act(() => {
      result.current.complete('quick', 'quick-check-in', [selection], [analysis])
    })
    await waitFor(() => expect(saveSession).toHaveBeenCalledOnce())

    let resetPromise!: Promise<void>
    act(() => {
      resetPromise = result.current.runExclusiveReset(clearStores)
    })
    await act(async () => Promise.resolve())
    expect(clearStores).not.toHaveBeenCalled()
    expect(result.current.complete('quick', 'quick-check-in', [selection], [analysis])).toBe(false)

    await act(async () => {
      releaseBase?.()
      await resetPromise
    })

    expect(clearStores).toHaveBeenCalledOnce()
    expect(result.current.state).toEqual({ phase: 'idle' })
  })
})
