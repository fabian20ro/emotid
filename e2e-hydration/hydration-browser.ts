import { expect, type Page } from '@playwright/test'
import type {} from './hydration-runtime'

declare global {
  interface Window {
    __hydrationDom: { mountedAtMs: number | null; firstActionAtMs: number | null; todayReadyAtMs: number | null }
  }
}

export async function observeStartup(page: Page, count: number) {
  await page.addInitScript(({ count }) => {
    const state: Window['__hydrationDom'] = { mountedAtMs: null, firstActionAtMs: null, todayReadyAtMs: null }
    window.__hydrationDom = state
    // Sample independently: the recent section may finish before or after the button.
    const sampleAction = () => {
      const button = document.querySelector('.today-entry-actions button.primary-button:enabled')
      if (button && !button.closest('[inert], [aria-disabled="true"]')) {
        const { x, y, width, height } = button.getBoundingClientRect()
        if (width && height && button.contains(document.elementFromPoint(x + width / 2, y + height / 2))) {
          state.firstActionAtMs = performance.now()
          return
        }
      }
      requestAnimationFrame(sampleAction)
    }
    let scheduled = false
    const ready = () => {
      const recent = document.querySelector('.recent-thread')
      return recent && !recent.querySelector('[role="status"]')
        && (count === 0 || recent.querySelector('button[aria-expanded="false"]'))
    }
    const observe = () => {
      if (state.mountedAtMs === null && document.querySelector('[data-testid="today-screen"]')) {
        state.mountedAtMs = performance.now()
        requestAnimationFrame(sampleAction)
      }
      if (scheduled || !ready()) return
      scheduled = true
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (!ready()) { scheduled = false; observe(); return }
        state.todayReadyAtMs = performance.now()
        observer.disconnect()
      }))
    }
    const observer = new MutationObserver(observe)
    observer.observe(document, { subtree: true, childList: true, characterData: true })
  }, { count })
}

export async function hydratedSnapshot(page: Page) {
  await expect.poll(() => page.evaluate(() => Object.keys(window.__EMOTID_HYDRATION_PROBE__.snapshot.commits).length)).toBe(2)
  return page.evaluate(() => window.__EMOTID_HYDRATION_PROBE__.snapshot)
}

export async function renderedStartup(page: Page) {
  await page.waitForFunction(() => window.__hydrationDom.todayReadyAtMs !== null && window.__hydrationDom.firstActionAtMs !== null)
  return page.evaluate(() => ({ ...window.__hydrationDom, domNodes: document.querySelectorAll('*').length,
    heapBytes: (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? null }))
}
