import { announceStorageChange, getStorageInvalidation, invalidateStorage, watchStorage } from './storage-lifecycle'

const META = '_lifecycle'
const EPOCH = 'epoch'
const INSTANCE = 'instance'
const DELETION = 'lastDeletion'
const EDIT = 'lastEdit'
type Edit = { revision: number; key?: string; created?: boolean }
type EditListener = (rows: unknown[], additions?: boolean) => void
type HistoryListener = (keys: ReadonlySet<IDBValidKey> | null) => void

// Both unfiltered requests traverse primary keys in the same transaction order.
// The repository decoders still own record shape and required fields.
function checkedRows(values: unknown[], keys: IDBValidKey[]) {
  if (values.length !== keys.length) throw new Error('Invalid stored record count')
  values.forEach((value, index) => {
    if (value && typeof value === 'object' && 'id' in value && value.id !== keys[index]) {
      throw new Error('Invalid stored record identity')
    }
  })
  return values
}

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
  let instance: string | undefined
  let epoch: string | undefined
  let deletion: string | undefined
  const listeners = new Set<HistoryListener>()
  const editListeners = new Set<EditListener>()
  const pendingEdits = new Map<string, { skipped: boolean }>()
  let seenEdit = 0
  let checkSequence = 0
  let applied = 0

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
          // A recreated database can also have epoch zero. Establish its identity
          // once, atomically across tabs, without changing the schema version.
          const first = epoch === undefined
          const tx = db.transaction(META, first ? 'readwrite' : 'readonly')
          const meta = tx.objectStore(META)
          const read = meta.get(EPOCH)
          const revision = meta.get(DELETION)
          const edit = meta.get(EDIT)
          const identity = meta.get(INSTANCE)
          let current: string | undefined
          identity.onsuccess = () => {
            current = identity.result
            if (first && read.result === undefined && current === undefined) {
              current = crypto.randomUUID()
              meta.add(current, INSTANCE)
            }
          }
          tx.oncomplete = () => {
            const persisted = read.result ?? '0'
            const stale = first
              ? recovering && persisted !== '0' && persisted !== initialEpoch
              : persisted !== epoch || current !== instance
            if (stale) {
              db.close()
              invalidateStorage(first || current !== instance ? 'unverified' : 'deleted')
              reject(new StaleStorageError())
              return
            }
            // Preserve the last observed revisions so check() reconciles missed changes.
            if (first) {
              instance = current
              epoch = persisted
              deletion = revision.result
              seenEdit = edit.result?.revision ?? 0
            }
            db.onclose = () => { opening = undefined }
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

  async function readRows(capture?: (meta: IDBObjectStore) => void) {
    await initialize()
    let keys!: IDBRequest<IDBValidKey[]>
    const values = await transact<unknown[]>('readonly', (store, meta) => {
      capture?.(meta)
      keys = store.getAllKeys()
      return store.getAll()
    })
    return checkedRows(values, keys.result)
  }

  let watching = false
  const initialize = async () => {
    await open()
    if (!watching) {
      watching = true
      watchStorage(() => check())
    }
  }

  // Read the marker and the affected rows in one snapshot. One missed edit
  // needs one row; a gap can cover several different keys.
  async function check(id?: string, stillViewing?: () => boolean): Promise<boolean> {
    let keys: IDBRequest<IDBValidKey[]> | undefined
    let lookup: IDBRequest<IDBValidKey | undefined> | undefined
    let edit: Edit | undefined
    let all: IDBRequest<unknown[]> | undefined
    const rows = new Map<string, IDBRequest<unknown>>()
    try {
      await initialize()
      const expectedEpoch = epoch
      const sequence = ++checkSequence
      const current = await transact<string | undefined>('readonly', (store, meta) => {
        if (id !== undefined) lookup = store.getKey(id)
        if (editListeners.size) {
          const latest = meta.get(EDIT)
          latest.onsuccess = () => {
            edit = latest.result
            if (edit && edit.revision > seenEdit + 1) {
              keys = store.getAllKeys()
              all = store.getAll()
              return
            }
            if (edit?.key && edit.revision > seenEdit) rows.set(edit.key, store.get(edit.key))
            // Older tabs can edit a row without updating the marker.
            if (id !== undefined && !rows.has(id)) rows.set(id, store.get(id))
          }
        }
        const revision = meta.get(DELETION)
        revision.onsuccess = () => {
          if (revision.result !== deletion || (lookup && lookup.result === undefined)) keys ??= store.getAllKeys()
        }
        return revision
      })
      // Deletion can leave the edit revision unchanged. Ignore older snapshots
      // delivered after a newer check or a local deletion.
      if (expectedEpoch !== epoch) return false
      if (sequence < applied) {
        // A newer refresh need not have checked this ID. Retry an active
        // detail once, without reapplying the stale snapshot or looping.
        return id !== undefined && stillViewing?.() ? check(id) : false
      }
      applied = sequence
      if (keys && (current !== deletion || (lookup && lookup.result === undefined))) {
        deletion = current
        const remaining = new Set(keys.result)
        listeners.forEach(listener => listener(remaining))
      }
      if ((edit?.revision ?? 0) >= seenEdit) {
        const updates = all ? checkedRows(all.result, keys!.result) : Array.from(rows, ([key, request]) => {
          if (request.result === undefined) return undefined
          if ((request.result as { id?: string })?.id !== key) throw new Error('Invalid stored record identity')
          return request.result
        }).filter(row => row !== undefined)
        // A physically committed local edit may still be awaiting acknowledgment.
        const confirmed = updates.filter(row => {
          const pending = pendingEdits.get((row as { id: string }).id)
          if (!pending) return true
          pending.skipped = true
          return false
        })
        if (confirmed.length) editListeners.forEach(listener => {
          if (all) listener(confirmed, true)
          else if (edit?.created && edit.revision > seenEdit) {
            for (const row of confirmed) listener([row], (row as { id: string }).id === edit.key)
          } else listener(confirmed)
        })
        seenEdit = edit?.revision ?? 0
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
      subscribe(listener: HistoryListener, onEdit?: EditListener) {
        listeners.add(listener)
        if (onEdit) editListeners.add(onEdit)
        return () => {
          listeners.delete(listener)
          if (onEdit) editListeners.delete(onEdit)
        }
      },
    },
    values: () => readRows(),
    async exportSnapshot() {
      // Capture both markers with the rows. A history refresh can advance
      // the tab's cached revisions while this export is still pending.
      let snapshotDeletion!: IDBRequest<string | undefined>
      let snapshotEdit!: IDBRequest<Edit | undefined>
      let snapshotEpoch: string | undefined
      const values = await readRows(meta => {
        snapshotEpoch = epoch
        snapshotDeletion = meta.get(DELETION)
        snapshotEdit = meta.get(EDIT)
      })
      const deletionRevision = snapshotDeletion.result
      const editRevision = snapshotEdit.result?.revision
      async function verify() {
        // transact also checks the persisted epoch, even without notifications.
        let currentEdit!: IDBRequest<Edit | undefined>
        const currentDeletion = await transact('readonly', (_, meta) => {
          currentEdit = meta.get(EDIT)
          return meta.get(DELETION)
        })
        if (epoch !== snapshotEpoch || currentDeletion !== deletionRevision || currentEdit.result?.revision !== editRevision) {
          throw new StaleStorageError()
        }
      }
      return { values, verify }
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
      let writtenRevision = 0
      const pending = { skipped: false }
      pendingEdits.set(key, pending)
      try {
        await transact('readwrite', (store, meta) => {
          const previous = meta.get(EDIT)
          // Check, edit and advance the marker under the same lock.
          const lookup = store.getKey(key)
          lookup.onsuccess = () => {
            if ((lookup.result === undefined) !== (mode === 'create')) {
              store.transaction.abort()
              if (mode === 'update') invalidateStorage('deleted')
              return
            }
            try {
              put(store)
              writtenRevision = (previous.result?.revision ?? 0) + 1
              meta.put({ revision: writtenRevision, key, created: mode === 'create' }, EDIT)
            } catch { store.transaction.abort() }
          }
          return lookup
        }, signal)
        pending.skipped = false
      } finally {
        pendingEdits.delete(key)
        // A failed write cannot replace a peer edit skipped by a concurrent check.
        if (pending.skipped) void check(key, () => true)
      }
      // Never skip an unseen peer revision just because our own write committed.
      if (writtenRevision === seenEdit + 1) seenEdit = writtenRevision
      announceStorageChange('edited')
    },
    async delete(key: string) {
      await initialize()
      await transact('readwrite', (store, meta) => {
        meta.put(crypto.randomUUID(), DELETION)
        const latest = meta.get(EDIT)
        latest.onsuccess = () => {
          if (latest.result?.key === key) meta.put({ revision: latest.result.revision }, EDIT)
        }
        return store.delete(key)
      })
      applied = ++checkSequence
      announceStorageChange('erased')
    },
    async clear() {
      await initialize()
      const next = crypto.randomUUID()
      await transact('readwrite', (store, meta) => {
        meta.put(next, EPOCH)
        meta.delete(INSTANCE)
        meta.delete(EDIT)
        return store.clear()
      })
      epoch = next
      instance = undefined
      seenEdit = 0
      try { localStorage.setItem(marker, next) }
      catch { /* The clear committed. A later uncertain recovery must fail closed. */ }
      announceStorageChange('erased')
    },
  }
}
