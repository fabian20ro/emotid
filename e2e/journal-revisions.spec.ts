import { expect, test, type Page } from '@playwright/test'
import { seedHistory } from '../e2e-performance/history-browser'
import { holdReads, releaseRead, waitForRead } from './held-reads'
import { completeQuick, finishReflection, openApp, revealRecent, suppressNotifications } from './helpers'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }

test.use({ serviceWorkers: 'block' })

const click = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()
const saved = (page: Page) => expect(page.getByTestId('session-save-status')).toHaveClass(/is-saved/)

for (const notifications of [true, false]) {
  test(`new sessions reach an already hydrated peer once, newest first: notifications=${notifications}`, async ({ page, context }) => {
    await openApp(page)
    const reader = await context.newPage()
    if (!notifications) await suppressNotifications(reader)
    await reader.goto('./')
    await click(reader, 'Journal')
    await expect(reader.getByText(en.journalScreen.emptyTitle)).toBeVisible()
    if (!notifications) await click(reader, 'Explore')
    await completeQuick(page)
    await saved(page)
    if (!notifications) await click(reader, 'Journal')
    const rows = reader.locator('.journal-list button')
    await expect(rows).toHaveCount(1)
    await expect(rows.first()).toContainText('anxiety')
    await click(reader, 'Explore')
    await finishReflection(page)
    await completeQuick(page, 'joy')
    await finishReflection(page)
    await click(reader, 'Journal')
    await expect(rows).toHaveText([/joy/i, /anxiety/i])
    await click(reader, 'Explore')
    await click(reader, 'Journal')
    await expect(rows).toHaveCount(2)
  })
}

test('finishing an earlier reflection does not reorder a newer peer session', async ({ page, context }) => {
  await openApp(page)
  await completeQuick(page)
  await saved(page)
  const peer = await context.newPage()
  await peer.goto('./')
  await completeQuick(peer, 'joy')
  await finishReflection(peer)
  await finishReflection(page)
  const rows = page.locator('.journal-list button')
  await click(page, 'Journal')
  await expect(rows).toHaveText([/joy/i, /anxiety/i])
  await page.reload()
  await click(page, 'Journal')
  await expect(rows).toHaveText([/joy/i, /anxiety/i])
})

test('a late creation snapshot cannot restore a subsequently deleted session', async ({ page, context }) => {
  await openApp(page)
  const reader = await context.newPage()
  await suppressNotifications(reader)
  await reader.goto('./')
  await click(reader, 'Journal')
  await expect(reader.getByText(en.journalScreen.emptyTitle)).toBeVisible()
  await click(reader, 'Explore')
  await completeQuick(page)
  await finishReflection(page)
  await holdReads(reader, 'emot-id-sessions')
  await click(reader, 'Journal')
  await waitForRead(reader)
  await click(reader, 'Explore')
  await click(page, 'Journal')
  await page.locator('.journal-list button').click()
  await click(page, en.sessionDetail.delete)
  await page.getByRole('dialog').getByRole('button', { name: en.sessionDetail.confirmAction }).click()
  await expect(page.getByText(en.journalScreen.emptyTitle)).toBeVisible()
  await click(reader, 'Journal')
  await waitForRead(reader, 2)
  await releaseRead(reader, 1)
  await expect(reader.getByText(en.journalScreen.emptyTitle)).toBeVisible()
  await releaseRead(reader)
  await reader.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  await expect(reader.getByText(en.journalScreen.emptyTitle)).toBeVisible()
})

async function forbidFullRead(reader: Page) {
  await reader.evaluate(() => {
    const getAll = IDBObjectStore.prototype.getAll
    IDBObjectStore.prototype.getAll = function (...args: Parameters<typeof getAll>) {
      if (this.name === 'sessions') throw new Error('Unexpected full journal reload')
      return getAll.apply(this, args)
    }
  })
}

test('one missed creation crosses a page boundary without a full read', async ({ page, context, baseURL }) => {
  await seedHistory(page, baseURL!, 20, 'en', 'light')
  const reader = await context.newPage()
  await suppressNotifications(reader)
  await reader.goto('./')
  await expect(reader.getByRole('button', { name: en.today.showRecent })).toBeVisible()
  await forbidFullRead(reader)
  await completeQuick(page)
  await saved(page)
  await click(reader, 'Journal')
  const rows = reader.locator('.journal-list button')
  await expect(rows).toHaveCount(20)
  await expect(rows.first()).toContainText('anxiety')
  await reader.getByRole('button', { name: en.historyPagination.next }).first().click()
  await expect(rows).toHaveCount(1)
  await reader.getByRole('button', { name: en.historyPagination.previous }).first().click()
  await expect(rows).toHaveCount(20)
  await expect(rows.first()).toContainText('anxiety')
})

test('one missed edit revalidates the journal without reloading 5000 sessions', async ({ page, context, baseURL }) => {
  await seedHistory(page, baseURL!, 4999, 'en', 'light')
  await completeQuick(page)
  await saved(page)
  const reader = await context.newPage()
  await suppressNotifications(reader)
  await reader.goto('./')
  await expect(reader.getByRole('button', { name: en.today.showRecent })).toBeVisible()
  await forbidFullRead(reader)
  await click(page, en.reflectionScreen.no)
  await saved(page)
  await click(reader, en.navigation.journal)
  await expect(reader.locator('.journal-list button').first()).toContainText(en.journalScreen.relationship.rejected)
  await expect(reader.locator('.journal-list button')).toHaveCount(20)
})

test('without notifications Today and Journal each recheck before revealing an edit', async ({ page, context }) => {
  await openApp(page)
  await completeQuick(page)
  await saved(page)
  const reader = await context.newPage()
  await suppressNotifications(reader)
  await reader.goto('./')
  await expect(reader.getByRole('button', { name: en.today.showRecent })).toBeVisible()

  await click(page, en.reflectionScreen.yes)
  await saved(page)
  await revealRecent(reader)
  await expect(reader.locator('.recent-thread')).toContainText(en.journalScreen.relationship.fit)
  await click(page, en.reflectionScreen.partly)
  await saved(page)
  await click(page, en.reflectionScreen.no)
  await saved(page)
  await click(reader, en.navigation.journal)
  await expect(reader.locator('.journal-list button')).toContainText(en.journalScreen.relationship.rejected)
})

test('a malformed revision from an older client cannot disclose cached text', async ({ page }) => {
  await openApp(page)
  await completeQuick(page)
  await finishReflection(page)
  await click(page, en.navigation.journal)
  const row = page.locator('.journal-list button')
  await expect(row).toContainText('anxiety')
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open('emot-id-sessions')
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const tx = db.transaction('sessions', 'readwrite')
      const store = tx.objectStore('sessions')
      const first = store.openCursor()
      first.onsuccess = () => first.result!.update({ id: first.result!.key, results: 'invalid' })
      tx.oncomplete = () => { db.close(); resolve() }
      tx.onabort = () => { db.close(); reject(tx.error) }
    }
  }))
  await row.click()
  await expect(page.getByText(en.journalScreen.errorTitle)).toBeVisible()
  await expect(page.getByTestId('session-detail-screen')).toHaveCount(0)
  await expect(row).toHaveCount(0)
})

for (const language of ['en', 'ro'] as const) for (const theme of ['light', 'dark'] as const) {
  const copy = language === 'en' ? en : ro
  for (const notifications of [true, false]) {
    test(`rejection updates detail and removes the three-entry summary: ${language}/${theme} notifications=${notifications}`, async ({ page, context }) => {
      await openApp(page, { language, theme })
      for (const word of ['joy', 'sadness']) {
        await completeQuick(page, word)
        await finishReflection(page)
      }
      await completeQuick(page)
      await saved(page)

      const reader = await context.newPage()
      if (!notifications) await suppressNotifications(reader)
      await reader.goto('./')
      await click(reader, copy.navigation.journal)
      const rows = reader.locator('.journal-list button')
      await expect(rows).toHaveCount(3)
      const summary = reader.getByRole('region', { name: copy.journalScreen.patterns })
      await expect(summary).toBeVisible()
      const detail = reader.getByTestId('session-detail-screen')
      if (notifications) {
        await rows.first().click()
        await expect(detail).toContainText(copy.sessionDetail.relationship.named)
      }
      await click(page, copy.reflectionScreen.no)
      await saved(page)
      if (!notifications) await rows.first().click()
      await expect(detail).toContainText(copy.sessionDetail.rejectedChoice)
      await expect(detail).toContainText(copy.reflectionScreen.no)
      await click(reader, copy.navigation.back)
      await expect(rows).toHaveCount(3)
      await expect(rows.first()).toContainText(copy.journalScreen.relationship.rejected)
      await expect(reader.getByText(copy.journalScreen.earlyTitle, { exact: true })).toBeVisible()
      await expect(summary).toHaveCount(0)
      await click(reader, copy.navigation.today)
      await revealRecent(reader)
      await expect(reader.locator('.recent-thread')).toContainText(copy.journalScreen.relationship.rejected)
    })
  }
}
