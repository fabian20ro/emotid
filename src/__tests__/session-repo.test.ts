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
  it('distinguishes a new session from a replacement and reads it only once', async () => {
    const { createGuardedStore } = await import('../data/guarded-store')
    const writer = createGuardedStore('shared', 'rows')
    const cache = createGuardedStore('shared', 'rows')
    await cache.values()
    const refresh = vi.fn()
    cache.history.subscribe(vi.fn(), refresh)
    const reads = vi.spyOn(IDBObjectStore.prototype, 'getAll')
    await writer.put(session.id, session, undefined, 'create')
    await cache.history.check()
    await cache.history.check()
    expect(refresh).toHaveBeenCalledExactlyOnceWith([session], true)
    expect(reads).not.toHaveBeenCalled()
  })

  it('refreshes an edited record without scanning history or relying on notifications', async () => {
    const { createGuardedStore } = await import('../data/guarded-store')
    const writer = createGuardedStore('shared', 'rows')
    await writer.put(session.id, session, undefined, 'create')
    const refresh = vi.fn()
    const cache = createGuardedStore('shared', 'rows')
    await cache.values()
    const stop = cache.history.subscribe(vi.fn(), refresh)
    const reads = vi.spyOn(IDBObjectStore.prototype, 'getAll')
    const changed = { ...session, reflectionAnswer: 'no' }
    await writer.put(session.id, changed, undefined, 'update')
    expect(await cache.history.check()).toBe(true)
    expect(refresh).toHaveBeenCalledExactlyOnceWith([changed])
    await cache.history.check()
    expect(refresh).toHaveBeenCalledOnce()
    expect(reads).not.toHaveBeenCalled()
    stop()
  })

  it('recovers all missed edits, not just the last edited key', async () => {
    const { createGuardedStore } = await import('../data/guarded-store')
    const writer = createGuardedStore('shared', 'rows')
    const cache = createGuardedStore('shared', 'rows')
    for (const id of ['a', 'b']) await writer.put(id, { id })
    await cache.values()
    const refresh = vi.fn()
    cache.history.subscribe(vi.fn(), refresh)
    for (const id of ['a', 'b']) await writer.put(id, { id, edited: true }, undefined, 'update')
    await cache.history.check()
    expect(refresh).toHaveBeenCalledExactlyOnceWith([{ id: 'a', edited: true }, { id: 'b', edited: true }], true)
  })

  it('discards the last edited identifier on single deletion, even without clear', async () => {
    const { createGuardedStore } = await import('../data/guarded-store')
    const store = createGuardedStore('shared', 'rows')
    await store.put(session.id, session)
    await store.put(session.id, session, undefined, 'update')
    await store.delete(session.id)
    const metadata = await new Promise<unknown[]>(resolve => {
      const request = indexedDB.open('shared')
      request.onsuccess = () => {
        const db = request.result
        const values = db.transaction('_lifecycle').objectStore('_lifecycle').getAll()
        values.onsuccess = () => { db.close(); resolve(values.result) }
      }
    })
    expect(JSON.stringify(metadata)).not.toContain(session.id)
  })

  it('does not reread local edits on navigation after their acknowledgment', async () => {
    const { createGuardedStore } = await import('../data/guarded-store')
    const store = createGuardedStore('shared', 'rows')
    await store.put(session.id, session)
    const refresh = vi.fn()
    store.history.subscribe(vi.fn(), refresh)
    await store.put(session.id, session, undefined, 'update')
    await store.put(session.id, session, undefined, 'update')
    const reads = vi.spyOn(IDBObjectStore.prototype, 'getAll')
    await store.history.check()
    expect(reads).not.toHaveBeenCalled()
    expect(refresh).not.toHaveBeenCalled()
  })

  it('does not publish rolled back edits or disclose a row deleted after an edit', async () => {
    const { createGuardedStore } = await import('../data/guarded-store')
    const writer = createGuardedStore('shared', 'rows')
    const cache = createGuardedStore('shared', 'rows')
    await writer.put(session.id, session)
    await cache.values()
    const refresh = vi.fn()
    const remove = vi.fn()
    cache.history.subscribe(remove, refresh)
    const put = IDBObjectStore.prototype.put
    const fault = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (...args) {
      if (this.name === 'rows') throw new Error('injected')
      return put.apply(this, args)
    })
    await expect(writer.put(session.id, session, undefined, 'update')).rejects.toThrow()
    fault.mockRestore()
    await cache.history.check()
    expect(refresh).not.toHaveBeenCalled()
    await writer.put(session.id, session, undefined, 'update')
    await writer.delete(session.id)
    expect(await cache.history.check(session.id)).toBe(false)
    expect(refresh).not.toHaveBeenCalled()
    expect(remove).toHaveBeenCalledExactlyOnceWith(new Set())
  })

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
