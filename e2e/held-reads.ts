import type { Page } from '@playwright/test'

type HeldReads = typeof window & { pendingReads: Array<() => void> }

// Hold delivery of IndexedDB read results, not the database lock in the other tab.
export async function holdReads(page: Page, database: string, limit = Infinity) {
  await page.evaluate(({ name, limit }) => {
    const pending: Array<() => void> = []
    Object.assign(window, { pendingReads: pending })
    const descriptor = Object.getOwnPropertyDescriptor(IDBTransaction.prototype, 'oncomplete')!
    Object.defineProperty(IDBTransaction.prototype, 'oncomplete', {
      ...descriptor,
      set(this: IDBTransaction, handler: IDBTransaction['oncomplete']) {
        if (this.db.name !== name || this.mode !== 'readonly' || !handler || limit === 0) {
          return descriptor.set!.call(this, handler)
        }
        limit--
        descriptor.set!.call(this, (event: Event) => pending.push(() => handler.call(this, event)))
      },
    })
  }, { name: database, limit })
}

export async function waitForRead(page: Page, count = 1) {
  await page.waitForFunction(n => (window as HeldReads).pendingReads.length >= n, count)
}

export async function releaseRead(page: Page, index = 0) {
  await page.evaluate(i => (window as HeldReads).pendingReads.splice(i, 1)[0](), index)
}
