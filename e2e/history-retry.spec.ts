import { expect, test, type Page } from '@playwright/test'
import { seedHistory } from '../e2e-performance/history-browser'
import { holdReads, releaseRead, waitForRead } from './held-reads'
import { openSettings, recordCounts, suppressNotifications } from './helpers'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }

test.use({ serviceWorkers: 'block' })

async function failReads(page: Page) {
  await page.addInitScript(() => {
    const remaining = new Map([['sessions', 2], ['entries', 1]])
    const read = IDBObjectStore.prototype.getAll
    IDBObjectStore.prototype.getAll = function (...args) {
      const count = remaining.get(this.name)
      if (count) {
        remaining.set(this.name, count - 1)
        throw new DOMException('Unavailable', 'UnknownError')
      }
      return read.apply(this, args)
    }
  })
}

for (const language of ['en', 'ro'] as const) for (const theme of ['light', 'dark'] as const) {
  test(`independent history retries preserve draft (${language}/${theme})`, async ({ page, baseURL }) => {
    const copy = language === 'en' ? en : ro
    const t = copy.journalScreen
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await failReads(page)
    await seedHistory(page, baseURL!, 2, language, theme)
    await button(copy.navigation.journal).click()
    await expect(page.getByText(t.errorTitle)).toBeVisible()
    await expect(page.getByText(t.exerciseErrorTitle)).toBeVisible()
    await button(t.unpack).click()
    const field = page.locator('#chain-situation')
    await field.fill('Unsaved draft')
    await button(copy.navigation.back).click()
    await button(t.retryExercises).click()
    const exercises = page.getByText(t.openExercises, { exact: true })
    await expect(exercises).toBeVisible()
    await button(t.retrySessions).press('Enter')
    await expect(button(t.retrySessions)).toBeVisible()
    await expect(exercises).toBeVisible()
    await button(t.retrySessions).press('Enter')
    await expect(page.locator('.journal-list button')).toHaveCount(2)
    await expect(exercises).toBeVisible()
    expect(await recordCounts(page)).toEqual([2, 2])
    await button(copy.chainAnalysis.resumeEntry).click()
    await expect(field).toHaveValue('Unsaved draft')
  })
}

test('a late retry cannot restore erased exercises without notifications', async ({ page, context, baseURL }) => {
  await suppressNotifications(page)
  await failReads(page)
  await seedHistory(page, baseURL!, 2, 'en', 'light')
  await page.getByRole('button', { name: en.navigation.journal }).click()
  await expect(page.getByText(en.journalScreen.exerciseErrorTitle)).toBeVisible()
  await holdReads(page, 'emot-id-chain-analysis', 1)
  await page.getByRole('button', { name: en.journalScreen.retryExercises }).click()
  await waitForRead(page)
  const peer = await context.newPage()
  await peer.goto('./')
  await openSettings(peer)
  for (const name of [en.settingsScreen.privacy, en.privacyData.clear, en.privacyData.confirmAction]) {
    await peer.getByRole('button', { name, exact: true }).click()
  }
  await expect(peer.getByRole('status')).toHaveText(en.privacyData.clearSuccess)
  await releaseRead(page)
  await expect(page.getByTestId('storage-invalidated')).toBeVisible()
  await expect(page.getByText(en.journalScreen.openExercises)).toHaveCount(0)
  expect(await recordCounts(peer)).toEqual([0, 0])
})
