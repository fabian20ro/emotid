import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { IDBFactory, IDBObjectStore } from 'fake-indexeddb'
import type { Session } from '../data/types'

const session: Session = {
  id: 'session-1', timestamp: 1, modelId: 'wheel',
  selections: [], results: [], crisisTier: 'none',
}

beforeEach(() => {
  vi.resetModules()
  vi.stubGlobal('indexedDB', new IDBFactory())
  vi.stubGlobal('BroadcastChannel', undefined)
})
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })

describe('session repository with real IndexedDB transaction semantics', () => {
  it('reconciles missed deletes once, without changing the full-clear epoch or reading texts', async () => {
    const { createGuardedStore } = await import('../data/guarded-store')
    const a = createGuardedStore('shared', 'rows')
    const b = createGuardedStore('shared', 'rows')
    await a.put('keep', 1)
    await a.put('remove', 2)
    const changed = vi.fn()
    const stop = a.history.subscribe(changed)
    const reads = vi.spyOn(IDBObjectStore.prototype, 'getAll')
    await b.delete('remove')
    expect(await a.history.check('remove')).toBe(false)
    expect(await a.history.check('keep')).toBe(true)
    expect(changed).toHaveBeenCalledExactlyOnceWith(new Set(['keep']))
    expect(reads).not.toHaveBeenCalled()
    stop()
  })

  it('aborted deletion does not publish a revision', async () => {
    const { createGuardedStore } = await import('../data/guarded-store')
    const store = createGuardedStore('rollback', 'rows')
    await store.put('keep', 1)
    const changed = vi.fn()
    const stop = store.history.subscribe(changed)
    vi.spyOn(IDBObjectStore.prototype, 'delete').mockImplementationOnce(function () {
      throw new Error('injected')
    })
    await expect(store.delete('keep')).rejects.toThrow('injected')
    expect(await store.history.check('keep')).toBe(true)
    expect(changed).not.toHaveBeenCalled()
    stop()
  })

  it('honors opt-out while an edit is waiting for IndexedDB', async () => {
    const repo = await import('../data/session-repo')
    await repo.saveSession(session)
    const pending = repo.saveSession({ ...session, selectedNeed: 'rest' }, undefined, 'update')
    localStorage.setItem('emot-id-save-sessions', 'false')
    try {
      await expect(pending).rejects.toThrow()
      expect(await repo.getAllSessions()).toEqual([session])
    } finally {
      localStorage.removeItem('emot-id-save-sessions')
    }
  })

  it('distinguishes create from update and never recreates a deleted record', async () => {
    const repo = await import('../data/session-repo')
    await repo.saveSession(session)
    await expect(repo.saveSession(session)).rejects.toThrow()
    const changed = { ...session, selectedNeed: 'rest' }
    await repo.saveSession(changed, undefined, 'update')
    expect(await repo.getAllSessions()).toEqual([changed])
    await repo.deleteSession(session.id)
    await expect(repo.saveSession(changed, undefined, 'update')).rejects.toThrow()
    vi.resetModules()
    expect(await (await import('../data/session-repo')).getAllSessions()).toEqual([])
  })

  it('round-trips stable choices alongside untouched legacy text', async () => {
    const repo = await import('../data/session-repo')
    const current: Session = { ...session, selectedNeedId: 'grounding', nextStepId: 'write',
      selectedNeed: 'ancorare', nextStep: 'Text at selection time' }
    const legacy = { ...session, id: 'legacy', timestamp: 0, selectedNeed: 'Custom wording' }
    await repo.saveSession(current)
    await repo.saveSession(legacy)
    expect(await repo.getAllSessions()).toEqual([current, legacy])
  })
  it('deletes only the requested key and preserves optional fields', async () => {
    const repo = await import('../data/session-repo')
    await repo.saveSession({ ...session, selectedNeed: 'quiet and rest' })
    await repo.saveSession({ ...session, id: 'session-2' })
    await repo.deleteSession('session-2')
    expect(await repo.getAllSessions()).toEqual([{ ...session, selectedNeed: 'quiet and rest' }])
  })

  it('fails closed on invalid persisted records without deleting them', async () => {
    const repo = await import('../data/session-repo')
    await repo.saveSession({ ...session, timestamp: NaN })
    await expect(repo.getAllSessions()).rejects.toMatchObject({ name: 'StoredDataValidationError' })
  })

  it('rolls back an active write when its signal aborts', async () => {
    const repo = await import('../data/session-repo')
    await repo.getAllSessions()
    const controller = new AbortController()
    const original = IDBObjectStore.prototype.put
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (...args) {
      const request = original.apply(this, args)
      controller.abort()
      return request
    })
    await expect(repo.saveSession(session, controller.signal)).rejects.toMatchObject({ name: 'AbortError' })
    expect(await repo.getAllSessions()).toEqual([])
  })

  it('rejects cancellation while opening without persisting', async () => {
    const repo = await import('../data/session-repo')
    const controller = new AbortController()
    const write = repo.saveSession(session, controller.signal)
    controller.abort()
    await expect(write).rejects.toBe(controller.signal.reason)
    expect(await repo.getAllSessions()).toEqual([])
  })

  it('rejects an already cancelled write without opening a database', async () => {
    const repo = await import('../data/session-repo')
    const open = vi.spyOn(indexedDB, 'open')
    const controller = new AbortController()
    controller.abort()
    await expect(repo.saveSession(session, controller.signal)).rejects.toBe(controller.signal.reason)
    expect(open).not.toHaveBeenCalled()
  })
})
