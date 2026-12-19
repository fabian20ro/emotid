import { announceErasure, getStorageInvalidation, invalidateStorage, watchStorage } from './storage-lifecycle'

const META = '_lifecycle'
const EPOCH = 'epoch'
const DELETION = 'lastDeletion'
type HistoryListener = (keys: ReadonlySet<IDBValidKey> | null) => void

export class StaleStorageError extends Error {
  constructor() { super('Local data changed in another tab'); this.name = 'StaleStorageError' }
}

/** Epoch and records share one transaction; notification delivery is not a safety boundary. */
export function createGuardedStore(database: string, records: string, canPut = () => true) {
  // Snapshot before any open can fail. Only IndexedDB can confirm this hint.
  const marker = `${database}-clear-epoch`
  let initialEpoch: string | null = null
  try { initialEpoch = localStorage.getItem(marker) }
  catch { /* No independent proof of a previous clear. */ }
  let recovering = false
  let opening: Promise<IDBDatabase> | undefined
  let epoch: string | undefined
  let deletion: string | undefined
  const listeners = new Set<HistoryListener>()

  const open = () => {
    if (getStorageInvalidation()) return Promise.reject(new StaleStorageError())
    opening ??= new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(database, 2)
      let blocked = false
      request.onupgradeneeded = () => {
        const db = request.result
        if (!db.objectStoreNames.contains(records)) db.createObjectStore(records)
        if (!db.objectStoreNames.contains(META)) db.createObjectStore(META)
      }
      request.onblocked = () => {
        blocked = true
        invalidateStorage('upgrade')
        reject(new Error('Close older app tabs before upgrading local storage'))
      }
      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        const db = request.result
        if (blocked) { db.close(); return }
        db.onversionchange = () => { db.close(); invalidateStorage('upgrade') }
        try {
          const tx = db.transaction(META)
          const read = tx.objectStore(META).get(EPOCH)
          const revision = tx.objectStore(META).get(DELETION)
          tx.oncomplete = () => {
            epoch = read.result ?? '0'
            if (recovering && epoch !== '0' && epoch !== initialEpoch) {
              db.close()
              invalidateStorage('unverified')
              reject(new StaleStorageError())
              return
            }
            deletion = revision.result
            resolve(db)
          }
          tx.onabort = () => {
            db.close()
            reject(tx.error ?? new DOMException('Metadata read aborted', 'AbortError'))
          }
        } catch (error) {
          db.close()
          reject(error)
        }
      }
    }).catch(error => {
      // Share this failure with current callers, but let the next operation try again.
      recovering = true
      opening = undefined
      throw error
    })
    return opening
  }

  const transact = async <T>(mode: IDBTransactionMode, action: (store: IDBObjectStore, meta: IDBObjectStore) => IDBRequest<T>, signal?: AbortSignal): Promise<T> => {
    if (signal?.aborted) throw signal.reason
    const db = await open()
    if (signal?.aborted) throw signal.reason
    if (getStorageInvalidation()) throw new StaleStorageError()
    const expected = epoch
    return new Promise<T>((resolve, reject) => {
      const tx = db.transaction([records, META], mode)
      let result: IDBRequest<T> | undefined
      let failure: unknown
      const abort = () => {
        failure = signal?.reason
        try { tx.abort() }
        catch { /* Commit may have finished before its completion event was delivered. */ }
      }
      signal?.addEventListener('abort', abort, { once: true })
      const cleanup = () => signal?.removeEventListener('abort', abort)
      tx.oncomplete = () => { cleanup(); resolve(result!.result) }
      tx.onabort = () => { cleanup(); reject(failure ?? tx.error ?? new DOMException('Transaction aborted', 'AbortError')) }
      const meta = tx.objectStore(META)
      const read = meta.get(EPOCH)
      read.onsuccess = () => {
        if ((read.result ?? '0') !== expected) {
          failure = new StaleStorageError()
          tx.abort()
          invalidateStorage('deleted')
          return
        }
        try { result = action(tx.objectStore(records), meta) }
        catch (error) { failure = error; tx.abort() }
      }
    })
  }

  let watching = false
  const initialize = async () => {
    await open()
    if (!watching) {
      watching = true
      watchStorage(() => check())
    }
  }

  // Read only keys on a revision change. Detail access also checks the key
  // directly, including deletes from older clients without a revision.
  async function check(id?: string): Promise<boolean> {
    let keys: IDBRequest<IDBValidKey[]> | undefined
    let lookup: IDBRequest<IDBValidKey | undefined> | undefined
    try {
      await initialize()
      const current = await transact<string | undefined>('readonly', (store, meta) => {
        if (id !== undefined) lookup = store.getKey(id)
        const revision = meta.get(DELETION)
        revision.onsuccess = () => {
          if (revision.result !== deletion || (lookup && lookup.result === undefined)) keys = store.getAllKeys()
        }
        return revision
      })
      if (keys && (current !== deletion || (lookup && lookup.result === undefined))) {
        deletion = current
        const remaining = new Set(keys.result)
        listeners.forEach(listener => listener(remaining))
      }
      return !lookup || lookup.result !== undefined
    } catch {
      listeners.forEach(listener => listener(null))
      return false
    }
  }

  return {
    history: {
      check,
      subscribe(listener: HistoryListener) {
        listeners.add(listener)
        return () => { listeners.delete(listener) }
      },
    },
    async values(): Promise<unknown[]> {
      await initialize()
      return transact('readonly', (store) => store.getAll())
    },
    async put(key: string, value: unknown, signal?: AbortSignal, mode: 'create' | 'update' | 'upsert' = 'upsert') {
      if (signal?.aborted) throw signal.reason
      await initialize()
      const put = (store: IDBObjectStore) => {
        if (!canPut()) throw new Error('Saving disabled')
        return store.put(value, key)
      }
      if (mode === 'upsert') {
        await transact('readwrite', put, signal)
        return
      }
      await transact('readwrite', (store) => {
        // Check and write under the same lock, even if another tab missed every notification.
        const lookup = store.getKey(key)
        lookup.onsuccess = () => {
          if ((lookup.result === undefined) !== (mode === 'create')) {
            store.transaction.abort()
            if (mode === 'update') invalidateStorage('deleted')
            return
          }
          try { put(store) }
          catch { store.transaction.abort() }
        }
        return lookup
      }, signal)
    },
    async delete(key: string) {
      await initialize()
      await transact('readwrite', (store, meta) => {
        meta.put(crypto.randomUUID(), DELETION)
        return store.delete(key)
      })
      announceErasure()
    },
    async clear() {
      await initialize()
      const next = crypto.randomUUID()
      await transact('readwrite', (store, meta) => {
        meta.put(next, EPOCH)
        return store.clear()
      })
      epoch = next
      try { localStorage.setItem(marker, next) }
      catch { /* The clear committed. A later uncertain recovery must fail closed. */ }
      announceErasure()
    },
  }
}
