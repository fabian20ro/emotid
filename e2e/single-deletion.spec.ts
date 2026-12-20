import { seedHistory } from '../e2e-performance/history-browser'
import { expect, test, type Page } from '@playwright/test'
import { completeQuick, finishReflection, openApp, recordCounts, suppressNotifications, revealRecent } from './helpers'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }

test.use({ serviceWorkers: 'block', locale: 'en-US' })

const click = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true }).click()
const anxiety = /Open reflection: anxiety/i
const exercises = /Open journal exercise/i

type HeldReads = typeof window & { pendingReads: Array<() => void> }

// Hold delivery of IndexedDB read results, not the database lock in the other tab.
async function holdReads(page: Page, database: string) {
  await page.evaluate((name) => {
    const pending: Array<() => void> = []
    Object.assign(window, { pendingReads: pending })
    const descriptor = Object.getOwnPropertyDescriptor(IDBTransaction.prototype, 'oncomplete')!
    Object.defineProperty(IDBTransaction.prototype, 'oncomplete', {
      ...descriptor,
      set(this: IDBTransaction, handler: IDBTransaction['oncomplete']) {
        if (this.db.name !== name || this.mode !== 'readonly' || !handler) {
          return descriptor.set!.call(this, handler)
        }
        descriptor.set!.call(this, (event: Event) => pending.push(() => handler.call(this, event)))
      },
    })
  }, database)
}

async function waitForRead(page: Page, count = 1) {
  await page.waitForFunction(n => (window as HeldReads).pendingReads.length >= n, count)
}

async function releaseRead(page: Page, index = 0) {
  await page.evaluate(i => (window as HeldReads).pendingReads.splice(i, 1)[0](), index)
}

test('an older delayed journal check cannot overwrite a newer rejection', async ({ page, context }) => {
  await openApp(page)
  await completeQuick(page)
  const saved = () => expect(page.getByTestId('session-save-status')).toHaveClass(/is-saved/)
  await saved()
  const reader = await context.newPage()
  await suppressNotifications(reader)
  await reader.goto('./')
  await expect(reader.getByRole('button', { name: en.today.showRecent })).toBeVisible()
  await click(page, en.reflectionScreen.yes)
  await saved()
  await holdReads(reader, 'emot-id-sessions')
  await click(reader, 'Journal')
  await waitForRead(reader)
  await click(reader, 'Explore')
  await click(page, en.reflectionScreen.no)
  await saved()
  await click(reader, 'Journal')
  await waitForRead(reader, 2)
  await releaseRead(reader, 1)
  const row = reader.locator('.journal-list button')
  await expect(row).toContainText(en.journalScreen.relationship.rejected)
  await releaseRead(reader)
  await reader.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  await expect(row).toContainText(en.journalScreen.relationship.rejected)
})

test('Back follows the entry across pages after a missed deletion', async ({ page, context, baseURL }) => {
  await suppressNotifications(page)
  await seedHistory(page, baseURL!, 41, 'en', 'light')
  const journal = en.navigation.journal
  await page.getByRole('button', { name: journal, exact: true }).click()
  await page.getByRole('button', { name: en.historyPagination.next }).first().click()
  const rows = page.locator('.journal-list button')
  await expect(page.getByRole('spinbutton').first()).toHaveValue('2')
  const label = await rows.first().getAttribute('aria-label')
  await rows.first().click()
  await expect(page.getByTestId('session-detail-screen')).toBeVisible()

  const other = await context.newPage()
  await other.goto('./')
  await other.getByRole('button', { name: journal, exact: true }).click()
  await other.locator('.journal-list button').first().click()
  await other.getByRole('button', { name: en.sessionDetail.delete, exact: true }).click()
  await other.getByRole('dialog').getByRole('button', { name: en.sessionDetail.confirmAction }).click()
  await expect(other.getByTestId('journal-screen')).toBeVisible()
  await page.bringToFront()
  await holdReads(page, 'emot-id-chain-analysis')
  await click(page, en.navigation.back)
  await waitForRead(page)
  await expect(rows).toHaveCount(20)
  await releaseRead(page)
  await expect(rows.last()).toHaveAccessibleName(label!)
  await expect(rows.last()).toBeFocused()
  await expect(rows.last()).toBeInViewport({ ratio: 1 })
  await page.getByRole('button', { name: en.historyPagination.next }).first().click()
  await expect(page.getByRole('spinbutton').first()).toHaveValue('2')
  await expect(page.locator('.history-page-summary')).toBeFocused()
})

test('a delayed return to Journal respects focus moved during revalidation', async ({ page }) => {
  await suppressNotifications(page)
  await openApp(page)
  await completeQuick(page)
  await finishReflection(page)
  await click(page, 'Journal')
  await click(page, anxiety)
  await expect(page.getByTestId('session-detail-screen')).toBeVisible()
  await holdReads(page, 'emot-id-sessions')
  await click(page, en.navigation.back)
  await waitForRead(page)
  const settings = page.getByRole('button', { name: en.navigation.settings })
  await settings.focus()
  await releaseRead(page)
  await expect(page.getByRole('button', { name: anxiety })).toBeVisible()
  await expect(settings).toBeFocused()
})

test('returning to Journal hides missed deletes before reconciliation finishes', async ({ page }) => {
  await suppressNotifications(page)
  await openApp(page)
  await completeQuick(page)
  await finishReflection(page)
  await revealRecent(page)
  await expect(page.locator('.recent-thread')).toContainText(/anxiety/i)
  const other = await peer(page)
  await click(other, anxiety)
  await click(other, 'Delete this reflection')
  await click(other, 'Delete reflection')
  await expect(other.getByTestId('journal-screen')).toBeVisible()
  await page.bringToFront()
  await holdReads(page, 'emot-id-sessions')
  await click(page, 'Journal')
  await waitForRead(page)
  const journal = page.getByTestId('journal-screen')
  await expect(journal).toBeVisible()
  await expect(journal).not.toContainText(/anxiety/i)
  await expect(page.getByRole('button', { name: anxiety })).toHaveCount(0)
  await expect(page.locator('#patterns-title')).toHaveCount(0)
  await expect(page.getByText(en.journalScreen.loading)).toBeVisible()
  await releaseRead(page)
  await expect(page.getByText(en.journalScreen.emptyTitle)).toBeVisible()
  await click(page, 'Today')
  await expect(page.getByText(en.today.recentEmpty)).toBeVisible()
})

test('returning to Journal hides a deleted exercise independently of reflections', async ({ page }) => {
  await suppressNotifications(page)
  await openApp(page)
  await completeQuick(page)
  await finishReflection(page)
  await click(page, 'Journal')
  await click(page, 'Unpack a moment')
  await page.locator('#chain-situation').fill('Deleted note')
  await click(page, 'Save reflection')
  await click(page, 'Done')
  await expect(page.getByRole('button', { name: exercises })).toBeVisible()
  await click(page, 'Today')
  const other = await peer(page)
  await click(other, exercises)
  await other.locator('.guided-recent-list > button').click()
  await click(other, 'Delete this exercise')
  await other.getByRole('dialog').getByRole('button', { name: 'Delete this exercise' }).click()
  await expect(other.getByRole('dialog')).toHaveCount(0)
  expect(await recordCounts(other)).toEqual([1, 0])
  await page.bringToFront()
  await holdReads(page, 'emot-id-chain-analysis')
  await click(page, 'Journal')
  await waitForRead(page)
  await expect(page.getByRole('button', { name: anxiety })).toBeVisible()
  await expect(page.getByRole('button', { name: exercises })).toHaveCount(0)
  await expect(page.getByText(en.journalScreen.loadingExercises)).toBeVisible()
  await releaseRead(page)
  await expect(page.getByRole('button', { name: 'Unpack a moment' })).toBeVisible()
  await expect(page.getByRole('button', { name: exercises })).toHaveCount(0)
})

test('a late result cannot unlock a later Journal visit after a missed delete (ro)', async ({ page }) => {
  await suppressNotifications(page)
  await openApp(page, { language: 'ro', theme: 'dark' })
  await completeQuick(page)
  await finishReflection(page)
  await holdReads(page, 'emot-id-sessions')
  await click(page, ro.navigation.journal)
  await waitForRead(page)
  await expect(page.getByText(ro.journalScreen.loading)).toBeVisible()
  await click(page, ro.navigation.explore)

  const other = await page.context().newPage()
  await other.goto('./')
  await click(other, ro.navigation.journal)
  await click(other, /Deschide reflecția: anxietate/i)
  await click(other, ro.sessionDetail.delete)
  await click(other, ro.sessionDetail.confirmAction)
  await expect(other.getByText(ro.journalScreen.emptyTitle)).toBeVisible()

  await page.bringToFront()
  await click(page, ro.navigation.journal)
  await waitForRead(page, 2)
  await releaseRead(page)
  await expect(page.getByText(ro.journalScreen.loading)).toBeVisible()
  await expect(page.getByTestId('journal-screen')).not.toContainText(/anxietate/i)
  await releaseRead(page)
  await expect(page.getByText(ro.journalScreen.emptyTitle)).toBeVisible()
})

test('failed journal reconciliation reports unavailable history, not an empty list', async ({ page }) => {
  await openApp(page)
  await completeQuick(page)
  await finishReflection(page)
  await page.evaluate(() => {
    const get = IDBObjectStore.prototype.get
    IDBObjectStore.prototype.get = function (key) {
      if (this.transaction.db.name === 'emot-id-sessions' && key === 'lastDeletion') {
        throw new DOMException('Unavailable', 'UnknownError')
      }
      return get.call(this, key)
    }
  })
  await click(page, 'Journal')
  await expect(page.getByRole('alert')).toContainText(en.journalScreen.errorTitle)
  await expect(page.getByText(en.journalScreen.emptyTitle)).toHaveCount(0)
  await expect(page.locator('#patterns-title, .journal-list')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Unpack a moment' })).toBeVisible()
})

test('a failed preview key check never exposes cached words', async ({ page }) => {
  await openApp(page)
  await completeQuick(page)
  await finishReflection(page)
  await page.evaluate(() => {
    IDBObjectStore.prototype.getKey = () => { throw new DOMException('Unavailable', 'UnknownError') }
  })
  await revealRecent(page)
  const recent = page.locator('.recent-thread')
  await expect(recent).toContainText(en.today.historyUnavailable)
  await expect(recent).not.toContainText(/anxiety/i)
})

test('a failed detail check hides the text and reports unavailable history', async ({ page }) => {
  await openApp(page)
  await completeQuick(page)
  await finishReflection(page)
  await click(page, 'Journal')
  await page.evaluate(() => {
    IDBObjectStore.prototype.getKey = () => { throw new Error('injected read failure') }
  })
  await click(page, anxiety)
  await expect(page.getByText(en.journalScreen.errorTitle)).toBeVisible()
  await expect(page.getByTestId('session-detail-screen')).toHaveCount(0)
})

async function peer(page: Page) {
  const other = await page.context().newPage()
  await other.goto('./')
  await click(other, 'Journal')
  return other
}

for (const notifications of [true, false]) {
  test(`deleted reflection cannot be read in another tab (notifications=${notifications})`, async ({ page }) => {
    if (!notifications) await suppressNotifications(page)
    await openApp(page)
    for (const id of ['joy', 'anxiety']) {
      await completeQuick(page, id)
      await expect(page.getByText(en.reflectionScreen.baseSaved)).toBeVisible()
      await finishReflection(page)
    }
    await click(page, 'Journal')
    if (notifications) await click(page, anxiety)
    const other = await peer(page)
    await click(other, anxiety)
    await click(other, 'Delete this reflection')
    await click(other, 'Delete reflection')
    await expect(other.getByTestId('journal-screen')).toBeVisible()
    expect(await recordCounts(other)).toEqual([1, 0])
    await page.bringToFront()
    if (!notifications) await click(page, anxiety)
    await expect(page.getByRole('button', { name: /Open reflection: joy/i })).toBeVisible()
    await expect(page.getByRole('button', { name: anxiety })).toHaveCount(0)
    if (notifications) await expect(page.locator('#screen-title')).toBeFocused()
    await click(page, 'Today')
    await revealRecent(page)
    await expect(page.locator('.recent-thread')).toContainText(/joy/i)
  })

  test(`deleted exercise cannot be read in another tab (notifications=${notifications})`, async ({ page }) => {
    if (!notifications) await suppressNotifications(page)
    await openApp(page)
    await click(page, 'Journal')
    await click(page, 'Unpack a moment')
    await page.locator('#chain-situation').fill('Deleted note')
    await click(page, 'Save reflection')
    await click(page, 'Read saved reflections')
    await click(page, 'Write a new reflection')
    await page.locator('#chain-situation').fill('Unrelated draft')
    await click(page, 'Read saved reflections')
    const row = page.locator('.guided-recent-list > button')
    if (notifications) await row.click()
    const other = await peer(page)
    await click(other, exercises)
    await other.locator('.guided-recent-list > button').click()
    await click(other, 'Delete this exercise')
    await other.getByRole('dialog').getByRole('button', { name: 'Delete this exercise' }).click()
    await expect(other.getByRole('dialog')).toHaveCount(0)
    expect(await recordCounts(other)).toEqual([0, 0])
    await page.bringToFront()
    if (!notifications) await row.click()
    await expect(page.getByText(en.chainAnalysis.emptyEntries)).toBeVisible()
    await expect(page.getByText('Deleted note')).toHaveCount(0)
    if (notifications) await expect(page.locator('#screen-title')).toBeFocused()
    await click(page, en.chainAnalysis.resumeEntry)
    await expect(page.locator('#chain-situation')).toHaveValue('Unrelated draft')
  })
}
