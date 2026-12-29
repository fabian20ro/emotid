import { expect, test, type Page } from '@playwright/test'
import { seedHistory } from '../e2e-performance/history-browser'
import { holdReads, releaseRead, waitForRead } from './held-reads'
import { suppressNotifications } from './helpers'
import en from '../src/i18n/en.json' with { type: 'json' }

test.use({ serviceWorkers: 'block' })

async function openList(page: Page, exercise: boolean) {
  await page.getByRole('button', { name: en.navigation.journal, exact: true }).click()
  if (exercise) await page.getByRole('button', { name: /Open journal exercises/ }).click()
  const rows = page.locator(exercise ? '[data-entry-id]' : '.journal-list button')
  await expect(rows).toHaveCount(2)
  return rows
}

async function deleteDetail(page: Page, exercise: boolean) {
  const remove = exercise ? en.chainAnalysis.deleteOne : en.sessionDetail.delete
  await page.getByRole('button', { name: remove, exact: true }).click()
  await page.getByRole('dialog').getByRole('button', {
    name: exercise ? remove : en.sessionDetail.confirmAction, exact: true,
  }).click()
  await expect(page.locator(exercise ? '[data-entry-id]' : '.journal-list button')).toHaveCount(1)
}

for (const notifications of [true, false]) {
  for (const exercise of [false, true]) {
    test(`late detail survives unrelated peer deletion (exercise=${exercise}, notifications=${notifications})`, async ({ page, context, baseURL }) => {
      if (!notifications) await suppressNotifications(page, true)
      await seedHistory(page, baseURL!, 2, 'en', 'light')
      const peer = await context.newPage()
      await peer.goto(baseURL!)
      const other = await openList(peer, exercise)
      await other.last().click()
      await page.bringToFront()
      const rows = await openList(page, exercise)
      const detail = page.getByTestId(exercise ? 'chain-entry-detail' : 'session-detail-screen')
      await holdReads(page, exercise ? 'emot-id-chain-analysis' : 'emot-id-sessions', 2)
      await rows.first().click()
      await waitForRead(page)
      await deleteDetail(peer, exercise)
      // Simulate foreground reconciliation after a missed broadcast.
      if (!notifications) await page.evaluate(() => window.dispatchEvent(new Event('pageshow')))
      await waitForRead(page, 2)
      await releaseRead(page, 1)
      await expect(detail).toHaveCount(0)
      await releaseRead(page)
      await expect(detail).toBeVisible()
      if (exercise) await expect(detail).toContainText('Synthetic moment 00000')
      await page.goBack()
      await expect(rows).toHaveCount(1)
      await expect(rows.first()).toBeFocused()
    })
  }
}
