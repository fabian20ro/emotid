import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import { useSessionHistory } from '../hooks/useSessionHistory'
import { useChainAnalysis } from '../hooks/useChainAnalysis'
import { useHistoryRecords } from '../hooks/useHistoryRecords'

const repos = vi.hoisted(() => ({ load: vi.fn(), clear: vi.fn(), save: vi.fn() }))
vi.mock('../data/session-repo', () => ({ sessionHistory: { subscribe: () => () => {} }, getAllSessions: repos.load, clearAllSessions: repos.clear }))
vi.mock('../data/chain-analysis-repo', () => ({ exerciseHistory: { subscribe: () => () => {} }, getAllChainAnalyses: repos.load, clearAllChainAnalyses: repos.clear, saveChainAnalysis: repos.save }))
beforeEach(() => { vi.resetAllMocks(); repos.clear.mockResolvedValue(undefined) })

it.each([true, false])('revalidates an explicit recovery read before publishing (valid: %s)', async valid => {
  const history = { subscribe: () => () => {}, check: vi.fn().mockResolvedValue(valid) }
  const rows = [{ id: 'existing' }]
  const load = repos.load.mockRejectedValueOnce(new Error('unavailable')).mockResolvedValue(rows)
  const { result } = renderHook(() => useHistoryRecords(load, history))
  await waitFor(() => expect(result.current.error).toBe(true))
  expect(history.check).not.toHaveBeenCalled()
  await act(async () => result.current.retry())
  expect(history.check).toHaveBeenCalledOnce()
  expect(result.current.records).toEqual(valid ? rows : [])
  expect(result.current.error).toBe(!valid)
  expect(result.current.loading).toBe(false)
})

it.each([true, false])('only clears a history error after a complete reread (available: %s)', async available => {
  const history = { subscribe: () => () => {}, check: vi.fn().mockResolvedValue(true) }
  const load = repos.load.mockRejectedValue(new Error('unavailable'))
  const { result } = renderHook(() => useHistoryRecords(load, history))
  await waitFor(() => expect(result.current.error).toBe(true))
  if (available) load.mockResolvedValue([{ id: 'new' }, { id: 'older' }])
  await act(() => result.current.save({ id: 'new' }, async () => {}))
  await waitFor(() => expect(load).toHaveBeenCalledTimes(2))
  expect(result.current.error).toBe(!available)
  if (available) expect(result.current.records).toEqual([{ id: 'new' }, { id: 'older' }])
})

it('does not repopulate history when a recovery read finishes after clear', async () => {
  const history = { subscribe: () => () => {}, check: vi.fn() }
  let finish!: (rows: { id: string }[]) => void
  const load = repos.load.mockRejectedValueOnce(new Error('unavailable'))
    .mockReturnValueOnce(new Promise(resolve => { finish = resolve }))
  const { result } = renderHook(() => useHistoryRecords(load, history))
  await waitFor(() => expect(result.current.error).toBe(true))
  await act(() => result.current.save({ id: 'new' }, async () => {}))
  expect(load).toHaveBeenCalledTimes(2)
  act(() => result.current.clear())
  await act(async () => { finish([{ id: 'old' }, { id: 'new' }]) })
  expect(result.current.records).toEqual([])
  expect(result.current.error).toBe(false)
})

it('merges confirmed additions in timestamp order during hydration without duplicating them', async () => {
  type Row = { id: string; timestamp: number }
  let notify!: (rows: unknown[], additions?: boolean) => void
  const history = {
    subscribe: (_: unknown, update?: typeof notify) => { notify = update!; return () => {} },
    check: vi.fn(),
  }
  let finish!: (rows: Row[]) => void
  const pending = new Promise<Row[]>(resolve => { finish = resolve })
  const load = () => pending
  const decode = (rows: unknown[]) => rows as Row[]
  const { result } = renderHook(() => useHistoryRecords(load, history, decode))
  const recent = { id: 'new', timestamp: 3 }
  const earlier = { id: 'older', timestamp: 1 }
  act(() => notify([earlier, recent], true))
  await act(async () => finish([{ id: 'middle', timestamp: 2 }, earlier]))
  expect(result.current.records.map(r => r.id)).toEqual(['new', 'middle', 'older'])
  act(() => notify([recent], true))
  expect(result.current.records).toHaveLength(3)
  await act(() => result.current.save(earlier, async () => {}))
  expect(result.current.records.map(r => r.id)).toEqual(['new', 'middle', 'older'])
})

it('keeps edits received during hydration and ignores late edits of removed records', async () => {
  type Row = { id: string; value: string }
  let edit!: (rows: unknown[]) => void
  const history = {
    subscribe: (_: unknown, update?: typeof edit) => { edit = update!; return () => {} },
    check: vi.fn(),
  }
  let finish!: (rows: Row[]) => void
  const pending = new Promise<Row[]>(resolve => { finish = resolve })
  const load = () => pending
  const decode = (rows: unknown[]) => rows as Row[]
  const { result } = renderHook(() => useHistoryRecords(load, history, decode))
  const updated = { id: 'keep', value: 'new' }
  act(() => edit([updated]))
  await act(async () => finish([{ ...updated, value: 'old' }]))
  expect(result.current.records).toEqual([updated])
  act(() => result.current.remove(updated.id))
  act(() => edit([updated]))
  expect(result.current.records).toEqual([])
})

it('filters late hydration without replacing a newer local save', async () => {
  let reconcile!: (keys: Set<string>) => void
  const history = {
    subscribe: (listener: typeof reconcile) => { reconcile = listener; return () => {} },
    check: vi.fn(),
  }
  let finish!: (rows: { id: string; value: string }[]) => void
  const pending = new Promise<Parameters<typeof finish>[0]>(resolve => { finish = resolve })
  const load = () => pending
  const { result } = renderHook(() => useHistoryRecords(load, history))
  act(() => reconcile(new Set(['keep'])))
  await act(() => result.current.save({ id: 'keep', value: 'new' }, async () => {}))
  await act(async () => { finish([{ id: 'keep', value: 'old' }, { id: 'deleted', value: 'private' }]) })
  expect(result.current.records).toEqual([{ id: 'keep', value: 'new' }])
})

it('does not restore an erased exercise when its earlier save acknowledgment arrives late', async () => {
  repos.load.mockResolvedValue([])
  let finish!: () => void
  repos.save.mockReturnValue(new Promise<void>((resolve) => { finish = resolve }))
  const { result } = renderHook(useChainAnalysis)
  await waitFor(() => expect(result.current.loading).toBe(false))
  let write!: Promise<void>
  act(() => { write = result.current.save({ id: 'erased', timestamp: 1, version: 2, situation: 'Old', noticed: '', response: '', outcome: '' }) })
  await act(() => result.current.clearAll())
  await act(async () => { finish(); await write })
  expect(result.current.entries).toEqual([])
})

for (const [name, hook] of [['sessions', useSessionHistory], ['exercises', useChainAnalysis]] as const) {
  it(`${name}: successful clear recovers from a load error`, async () => {
    repos.load.mockRejectedValue(new Error('invalid data'))
    const { result } = renderHook(hook)
    await waitFor(() => expect(result.current.error).toBe(true))
    await act(() => result.current.clearAll())
    expect(result.current.error).toBe(false)
    expect(result.current.loading).toBe(false)
  })

  it(`${name}: a late load cannot restore data after clear`, async () => {
    let finish!: (values: unknown[]) => void
    repos.load.mockReturnValue(new Promise((resolve) => { finish = resolve }))
    const { result } = renderHook(hook)
    await act(() => result.current.clearAll())
    await act(async () => { finish([{ id: 'erased' }]) })
    const state = result.current
    expect('sessions' in state ? state.sessions : state.entries).toEqual([])
    expect(state.loading).toBe(false)
  })

  it(`${name}: failed clear does not hide an existing load error`, async () => {
    repos.load.mockRejectedValue(new Error('invalid data'))
    repos.clear.mockRejectedValue(new Error('clear failed'))
    const { result } = renderHook(hook)
    await waitFor(() => expect(result.current.error).toBe(true))
    await act(async () => { await expect(result.current.clearAll()).rejects.toThrow('clear failed') })
    expect(result.current.error).toBe(true)
  })
}
