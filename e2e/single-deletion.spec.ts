import { expect, test, type Page } from '@playwright/test'
import { completeQuick, finishReflection, openApp, recordCounts, suppressNotifications, revealRecent } from './helpers'
import en from '../src/i18n/en.json' with { type: 'json' }

test.use({ serviceWorkers: 'block', locale: 'en-US' })

const click = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true }).click()
const anxiety = /Open reflection: anxiety/i
const exercises = /Open journal exercise/i

test('returning to Journal reconciles missed deletes before another detail is requested', async ({ page }) => {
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
  await click(page, 'Journal')
  await expect(page.getByText(en.journalScreen.emptyTitle)).toBeVisible()
  await click(page, 'Today')
  await expect(page.getByText(en.today.recentEmpty)).toBeVisible()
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
