// Self-contained: Playwright and WebDriver both execute this in the page.
export function failSecondSessionWrite() {
  const put = IDBObjectStore.prototype.put
  let attempts = 0
  IDBObjectStore.prototype.put = function (...args) {
    if (this.name === 'sessions' && ++attempts === 2) {
      IDBObjectStore.prototype.put = put
      throw new DOMException('Simulated local save failure', 'QuotaExceededError')
    }
    return Reflect.apply(put, this, args)
  }
}
