import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { forceCloseDatabase, IDBDatabase, IDBFactory, IDBObjectStore } from 'fake-indexeddb'

beforeEach(() => {
  localStorage.clear()
  vi.resetModules()
  vi.stubGlobal('indexedDB', new IDBFactory())
  vi.stubGlobal('BroadcastChannel', undefined)
})
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })

it('reconciles an unseen peer revision skipped during a failed update', async () => {
  const { createGuardedStore } = await import('../data/guarded-store')
  const peer = createGuardedStore('shared', 'sessions')
  const local = createGuardedStore('shared', 'sessions', () => false)
  await peer.put('x', { id: 'x' }, undefined, 'create')
  await local.values()
  const refresh = vi.fn()
  local.history.subscribe(vi.fn(), refresh)
  const changed = { id: 'x', value: 'peer' }
  await peer.put('x', changed, undefined, 'update')
  // The read starts first, but its result arrives while the write is pending.
  const read = local.history.check()
  const write = local.put('x', { id: 'x', value: 'local' }, undefined, 'update')
  await expect(read).resolves.toBe(true)
  expect(refresh).not.toHaveBeenCalled()
  await expect(write).rejects.toThrow()
  await vi.waitFor(() => expect(refresh).toHaveBeenCalledWith([changed]))
  await local.history.check()
  expect(refresh).toHaveBeenCalledTimes(1)
})

it('exercise saves signal a creation once and cannot overwrite an existing exercise', async () => {
  const { createGuardedStore } = await import('../data/guarded-store')
  const { saveChainAnalysis, getAllChainAnalyses } = await import('../data/chain-analysis-repo')
  const peer = createGuardedStore('emot-id-chain-analysis', 'entries')
  await peer.values()
  const refresh = vi.fn()
  peer.history.subscribe(vi.fn(), refresh)
  const entry = {
    id: 'one', version: 2 as const, timestamp: 1, situation: 'first', noticed: '', response: '', outcome: '',
  }
  const scans = vi.spyOn(IDBObjectStore.prototype, 'getAll')
  await saveChainAnalysis(entry)
  await peer.history.check()
  await expect(saveChainAnalysis({ ...entry, situation: 'replacement' })).rejects.toThrow()
  await peer.history.check()
  expect(refresh).toHaveBeenCalledExactlyOnceWith([entry], true)
  expect(scans).not.toHaveBeenCalled()
  expect(await getAllChainAnalyses()).toEqual([entry])
})

async function disconnect(db: IDBDatabase) {
  const closed = new Promise<void>(resolve => db.addEventListener('close', () => resolve(), { once: true }))
  forceCloseDatabase(db)
  await closed
}

async function stored(name: string, store: string) {
  return new Promise<unknown[]>((resolve, reject) => {
    const request = indexedDB.open(name)
    request.onsuccess = () => {
      const db = request.result
      const read = db.transaction(store).objectStore(store).getAll()
      read.onsuccess = () => { db.close(); resolve(read.result) }
      read.onerror = () => { db.close(); reject(read.error) }
    }
    request.onerror = () => reject(request.error)
  })
}

for (const [database, records] of [['emot-id-sessions', 'sessions'], ['emot-id-chain-analysis', 'entries']]) {
  it.each(['values', 'exportSnapshot'] as const)(`${database}: %s rejects swapped IDs and recovers after correction`, async method => {
    const { createGuardedStore } = await import('../data/guarded-store')
    const store = createGuardedStore(database, records)
    await store.put('a', { id: 'b' })
    await store.put('b', { id: 'a' })
    await expect(store[method]()).rejects.toThrow('Invalid stored record identity')
    await store.put('a', { id: 'a' })
    await store.put('b', { id: 'b' })
    const result = await store[method]()
    expect(Array.isArray(result) ? result : result.values).toEqual([{ id: 'a' }, { id: 'b' }])
  })

  it(`${database}: revision gap cannot publish a mismatched row`, async () => {
    const { createGuardedStore } = await import('../data/guarded-store')
    const reader = createGuardedStore(database, records)
    const writer = createGuardedStore(database, records)
    await reader.values()
    const update = vi.fn()
    const invalidate = vi.fn()
    reader.history.subscribe(invalidate, update)
    await writer.put('a', { id: 'wrong' }, undefined, 'create')
    await writer.put('b', { id: 'b' }, undefined, 'create')
    expect(await reader.history.check()).toBe(false)
    expect(invalidate).toHaveBeenCalledWith(null)
    expect(update).not.toHaveBeenCalled()
    await writer.put('a', { id: 'a' })
    expect(await reader.history.check()).toBe(true)
    expect(update).toHaveBeenCalledWith([{ id: 'a' }, { id: 'b' }], true)
  })

  it.each(['exists', 'deleted', 'left', 'error'])(`${records}: rechecks only active superseded details (%s)`, async scenario => {
    const { createGuardedStore } = await import('../data/guarded-store')
    const reader = createGuardedStore(database, records)
    const peer = createGuardedStore(database, records)
    await peer.put('one', { id: 'one' }, undefined, 'create')
    await reader.values()
    const lookup = vi.spyOn(IDBObjectStore.prototype, 'getKey')
    const transaction = IDBDatabase.prototype.transaction
    let release!: () => void
    const held = new Promise<void>(resolve => {
      vi.spyOn(IDBDatabase.prototype, 'transaction').mockImplementationOnce(function (this: IDBDatabase, ...args) {
        const tx = transaction.apply(this, args)
        Object.defineProperty(tx, 'oncomplete', { set(handler) {
          tx.addEventListener('complete', event => {
            release = () => handler.call(tx, event)
            resolve()
          })
        } })
        return tx
      })
    })
    let active = true
    const pending = reader.history.check('one', () => active)
    await held
    await reader.history.check()
    if (scenario === 'deleted') await peer.delete('one')
    if (scenario === 'left') active = false
    if (scenario === 'error') lookup.mockImplementationOnce(() => { throw new Error('unavailable') })
    release()
    expect(await pending).toBe(scenario === 'exists')
    expect(lookup).toHaveBeenCalledTimes(active ? 2 : 1)
  })

  it(`${records}: concurrent callers share a lazy reopen without skipping missed changes`, async () => {
    const { createGuardedStore } = await import('../data/guarded-store')
    const peer = createGuardedStore(database, records)
    await peer.put('old', { id: 'old' }, undefined, 'create')
    const open = vi.spyOn(indexedDB, 'open')
    const reader = createGuardedStore(database, records)
    const removed = vi.fn()
    const edited = vi.fn()
    reader.history.subscribe(removed, edited)
    const snapshot = await reader.exportSnapshot()
    await disconnect(open.mock.results[0].value.result)
    await peer.delete('old')
    await peer.put('new', { id: 'new' }, undefined, 'create')
    expect(open).toHaveBeenCalledOnce()
    await Promise.all([reader.values(), reader.history.check()])
    expect(open).toHaveBeenCalledTimes(2)
    expect(removed).toHaveBeenCalledWith(new Set(['new']))
    expect(edited).toHaveBeenCalledWith([{ id: 'new' }], true)
    await expect(snapshot.verify()).rejects.toMatchObject({ name: 'StaleStorageError' })
    await reader.clear()
    expect(await stored(database, '_lifecycle')).toHaveLength(2) // epoch and lastDeletion only
    await disconnect(open.mock.results[1].value.result)
    await reader.put('fresh', { id: 'fresh' }, undefined, 'create')
    expect(await reader.values()).toEqual([{ id: 'fresh' }])
  })

  it(`${records}: an interrupted reopen does not adopt a newer epoch`, async () => {
    const { createGuardedStore } = await import('../data/guarded-store')
    const open = vi.spyOn(indexedDB, 'open')
    const tab = createGuardedStore(database, records)
    await tab.clear()
    await disconnect(open.mock.results[0].value.result)
    open.mockImplementationOnce(() => { throw new Error('temporarily unavailable') })
    await expect(tab.values()).rejects.toThrow('temporarily unavailable')
    await createGuardedStore(database, records).clear()
    await expect(tab.put('stale', 1)).rejects.toMatchObject({ name: 'StaleStorageError' })
    expect(await stored(database, records)).toEqual([])
  })

  it.each(['clear', 'recreate', 'peer recreation'])(`${records}: refuses a stale draft after disconnect and %s`, async change => {
    const { createGuardedStore } = await import('../data/guarded-store')
    const open = vi.spyOn(indexedDB, 'open')
    const tab = createGuardedStore(database, records)
    await tab.values()
    await disconnect(open.mock.results[0].value.result)
    if (change === 'clear') {
      await createGuardedStore(database, records).clear()
    } else {
      await new Promise<void>((resolve, reject) => {
        const request = indexedDB.deleteDatabase(database)
        request.onsuccess = () => resolve()
        request.onerror = () => reject(request.error)
      })
      if (change === 'peer recreation') await createGuardedStore(database, records).values()
    }
    await expect(tab.put('stale', 1)).rejects.toMatchObject({ name: 'StaleStorageError' })
    await expect(tab.exportSnapshot()).rejects.toMatchObject({ name: 'StaleStorageError' })
    expect(await stored(database, records)).toEqual([])
  })

  it.each(['create', 'update'] as const)(`${database}: export detects peer %s after history catches up`, async mode => {
    const { createGuardedStore, StaleStorageError } = await import('../data/guarded-store')
    const reader = createGuardedStore(database, records)
    const writer = createGuardedStore(database, records)
    if (mode === 'update') await writer.put('first', 1, undefined, 'create')
    const snapshot = await reader.exportSnapshot()
    await snapshot.verify()
    await writer.put('first', 2, undefined, mode)
    await reader.history.check()
    const scans = vi.spyOn(IDBObjectStore.prototype, 'getAll')
    await expect(snapshot.verify()).rejects.toBeInstanceOf(StaleStorageError)
    expect(scans).not.toHaveBeenCalled()
    const retry = await reader.exportSnapshot()
    expect(retry.values).toEqual([2])
    await retry.verify()
  })

  it(`${database}: export snapshot rejects peer deletion even after a history refresh`, async () => {
    const { createGuardedStore, StaleStorageError } = await import('../data/guarded-store')
    const reader = createGuardedStore(database, records)
    const writer = createGuardedStore(database, records)
    await writer.put('first', 1)
    const snapshot = await reader.exportSnapshot()
    expect(snapshot.values).toEqual([1])
    await writer.delete('first')
    await reader.history.check()
    await expect(snapshot.verify()).rejects.toBeInstanceOf(StaleStorageError)
    const retry = await reader.exportSnapshot()
    expect(retry.values).toEqual([])
    await retry.verify()
    await reader.clear()
    await expect(retry.verify()).rejects.toBeInstanceOf(StaleStorageError)
  })

  it(`${database}: failed export verification rejects even without a deletion`, async () => {
    const { createGuardedStore } = await import('../data/guarded-store')
    const reader = createGuardedStore(database, records)
    const snapshot = await reader.exportSnapshot()
    vi.spyOn(IDBDatabase.prototype, 'transaction').mockImplementationOnce(() => { throw new Error('unavailable') })
    await expect(snapshot.verify()).rejects.toThrow('unavailable')
  })

  it.each(['throw', 'request', 'metadata', 'transaction'] as const)(`${records}: shares a failed %s open and retries only on demand`, async failure => {
    const { createGuardedStore } = await import('../data/guarded-store')
    const store = createGuardedStore(database, records)
    const original = indexedDB.open.bind(indexedDB)
    const open = vi.spyOn(indexedDB, 'open')
    if (failure === 'throw') {
      open.mockImplementationOnce(() => { throw new DOMException('Unavailable', 'UnknownError') })
    } else if (failure === 'request') {
      open.mockImplementationOnce((name, version) => {
        const request = original(name, version)
        request.addEventListener('upgradeneeded', () => request.transaction!.abort())
        return request
      })
    } else if (failure === 'transaction') {
      vi.spyOn(IDBObjectStore.prototype, 'get').mockImplementationOnce(() => {
        throw new DOMException('Unavailable', 'InvalidStateError')
      })
    } else {
      const get = IDBObjectStore.prototype.get
      vi.spyOn(IDBObjectStore.prototype, 'get').mockImplementationOnce(function (key) {
        const request = get.call(this, key)
        request.addEventListener('success', () => this.transaction.abort())
        return request
      })
    }
    const attempts = await Promise.allSettled([store.values(), store.put('old', 1)])
    expect(attempts.map(result => result.status)).toEqual(['rejected', 'rejected'])
    for (const result of attempts) {
      if (result.status === 'rejected') expect(result.reason).toBeTruthy()
    }
    expect(open).toHaveBeenCalledTimes(1)
    await Promise.all([store.put('new', 2), store.values()])
    expect(await store.values()).toEqual([2])
    expect(open).toHaveBeenCalledTimes(2)
  })

  it.each([false, true])(`${records}: checks clears before the first successful open (intervening clear=%s)`, async cleared => {
    const { createGuardedStore } = await import('../data/guarded-store')
    const other = createGuardedStore(database, records)
    await other.clear()
    const tab = createGuardedStore(database, records)
    vi.spyOn(indexedDB, 'open').mockImplementationOnce(() => {
      throw new DOMException('Unavailable', 'UnknownError')
    })
    await expect(tab.put('draft', 1)).rejects.toMatchObject({ name: 'UnknownError' })
    if (cleared) {
      await other.clear()
      await expect(tab.put('draft', 1)).rejects.toMatchObject({ name: 'StaleStorageError' })
      await expect(tab.values()).rejects.toMatchObject({ name: 'StaleStorageError' })
      expect(await stored(database, records)).toEqual([])
    } else {
      await tab.put('draft', 1)
      expect(await stored(database, records)).toEqual([1])
    }
  })

  it(`${records}: a recovered connection still rejects stale writes after an unannounced clear`, async () => {
    const { createGuardedStore } = await import('../data/guarded-store')
    const a = createGuardedStore(database, records)
    const b = createGuardedStore(database, records)
    await b.put('existing', 1)
    const open = vi.spyOn(indexedDB, 'open').mockImplementationOnce(() => {
      throw new DOMException('Unavailable', 'UnknownError')
    })
    await expect(a.values()).rejects.toMatchObject({ name: 'UnknownError' })
    expect(await a.values()).toEqual([1])
    await b.clear()
    await expect(a.put('existing', 2)).rejects.toMatchObject({ name: 'StaleStorageError' })
    await expect(a.put('existing', 3)).rejects.toMatchObject({ name: 'StaleStorageError' })
    expect(open).toHaveBeenCalledTimes(2)
    expect(await stored(database, records)).toEqual([])
  })

  it(`${records}: old clients cannot write or export after clear without notifications`, async () => {
    const { createGuardedStore } = await import('../data/guarded-store')
    const a = createGuardedStore(database, records)
    const b = createGuardedStore(database, records)
    await a.put('old', { id: 'old' })
    await b.values()
    await b.clear()
    await expect(a.put('old', { id: 'old' })).rejects.toMatchObject({ name: 'StaleStorageError' })
    await expect(a.values()).rejects.toMatchObject({ name: 'StaleStorageError' })
    expect(await stored(database, records)).toEqual([])
  })

  it(`${records}: interrupted clear rolls back all records AND the epoch`, async () => {
    const { createGuardedStore } = await import('../data/guarded-store')
    const a = createGuardedStore(database, records)
    const b = createGuardedStore(database, records)
    await a.put('one', 1)
    await a.put('two', 2)
    await b.values()
    const original = IDBObjectStore.prototype.clear
    const fault = vi.spyOn(IDBObjectStore.prototype, 'clear').mockImplementation(function () {
      const request = original.call(this)
      this.transaction.abort()
      return request
    })
    await expect(b.clear()).rejects.toMatchObject({ name: 'AbortError' })
    fault.mockRestore()
    expect(await a.values()).toEqual([1, 2])
    await a.put('three', 3)
    await b.clear()
    expect(await b.values()).toEqual([])
    await b.put('fresh', 4)
    expect(await b.values()).toEqual([4])
  })
}

it('keeps a committed clear valid without localStorage but blocks an unverifiable retry', async () => {
  const { createGuardedStore } = await import('../data/guarded-store')
  const { getStorageInvalidation } = await import('../data/storage-lifecycle')
  vi.spyOn(localStorage, 'setItem').mockImplementation(() => { throw new Error('full') })
  const other = createGuardedStore('shared', 'rows')
  await other.put('old', 1)
  await expect(other.clear()).resolves.toBeUndefined()
  vi.spyOn(localStorage, 'getItem').mockImplementation(() => { throw new Error('blocked') })
  const tab = createGuardedStore('shared', 'rows')
  vi.spyOn(indexedDB, 'open').mockImplementationOnce(() => { throw new Error('offline') })
  await expect(tab.values()).rejects.toThrow('offline')
  await expect(tab.put('draft', 2)).rejects.toMatchObject({ name: 'StaleStorageError' })
  expect(getStorageInvalidation()).toBe('unverified')
  expect(await stored('shared', 'rows')).toEqual([])
})

it('does not retry a blocked upgrade or reuse its late connection', async () => {
  const legacy = await new Promise<IDBDatabase>(resolve => {
    const request = indexedDB.open('blocked', 1)
    request.onsuccess = () => resolve(request.result)
  })
  const { createGuardedStore } = await import('../data/guarded-store')
  const store = createGuardedStore('blocked', 'rows')
  const open = vi.spyOn(indexedDB, 'open')
  const close = vi.spyOn(IDBDatabase.prototype, 'close')
  await expect(store.values()).rejects.toThrow('Close older app tabs')
  legacy.close()
  await vi.waitFor(() => expect(close).toHaveBeenCalledTimes(2))
  await expect(store.put('stale', 1)).rejects.toThrow()
  expect(open).toHaveBeenCalledTimes(1)
})

it('upgrades v1 in place without changing record keys or values', async () => {
  await new Promise<void>((resolve) => {
    const request = indexedDB.open('legacy', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('records').put({ id: 'keep' }, 'keep')
    request.onsuccess = () => { request.result.close(); resolve() }
  })
  const { createGuardedStore } = await import('../data/guarded-store')
  const store = createGuardedStore('legacy', 'records')
  expect(await store.values()).toEqual([{ id: 'keep' }])
  await store.delete('keep')
  expect(await store.values()).toEqual([])
})

it('optional notification failures cannot turn a committed erasure into a reported failure', async () => {
  vi.stubGlobal('BroadcastChannel', class {
    onmessage = null
    postMessage() { throw new DOMException('Channel unavailable', 'InvalidStateError') }
  })
  const { createGuardedStore } = await import('../data/guarded-store')
  const store = createGuardedStore('notifications', 'records')
  await store.put('old', 1)
  await expect(store.clear()).resolves.toBeUndefined()
  expect(await store.values()).toEqual([])
})

it('storage still works when the browser cannot create a notification channel', async () => {
  vi.stubGlobal('BroadcastChannel', class {
    constructor() { throw new DOMException('Channel unavailable', 'SecurityError') }
  })
  const { createGuardedStore } = await import('../data/guarded-store')
  const store = createGuardedStore('no-channel', 'records')
  await store.put('old', 1)
  expect(await store.values()).toEqual([1])
  await store.clear()
  expect(await store.values()).toEqual([])
})
