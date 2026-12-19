import { expect, test, type Page } from '@playwright/test'
import { completeQuick, openApp, openSettings, recordCounts, suppressNotifications } from './helpers'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }

test.use({ serviceWorkers: 'block' })

async function blockOpen(page: Page, database = 'emot-id-sessions') {
  await page.addInitScript(database => {
    const open = IDBFactory.prototype.open
    IDBFactory.prototype.open = function (name, version) {
      if (name === database && !sessionStorage.getItem('allow-open')) {
        throw new DOMException('Temporary test failure', 'UnknownError')
      }
      return open.call(this, name, version)
    }
  }, database)
}

for (const exercise of [false, true]) {
  test(`retry cannot restore a ${exercise ? 'journal exercise' : 'reflection'} after a missed clear before first open`, async ({ page, context }) => {
    await suppressNotifications(page)
    await blockOpen(page, exercise ? 'emot-id-chain-analysis' : 'emot-id-sessions')
    await openApp(page)
    const retry = page.getByRole('button', { name: exercise ? en.chainAnalysis.save : en.reflectionScreen.retrySave, exact: true })
    if (exercise) {
      await page.getByRole('button', { name: 'Journal', exact: true }).click()
      await page.getByRole('button', { name: 'Unpack a moment', exact: true }).click()
      await page.locator('#chain-situation').fill('Before clear')
      await retry.click()
      await expect(page.locator('.chain-form').getByRole('alert')).toHaveText(en.chainAnalysis.saveError)
    } else {
      await completeQuick(page)
      await expect(retry).toBeVisible()
    }

    const other = await context.newPage()
    await other.goto('./')
    await openSettings(other)
    await other.getByRole('button', { name: en.settingsScreen.privacy, exact: true }).click()
    await other.getByRole('button', { name: en.privacyData.clear, exact: true }).click()
    await other.getByRole('button', { name: en.privacyData.confirmAction, exact: true }).click()
    await expect(other.getByRole('status')).toHaveText(en.privacyData.clearSuccess)
    expect(await recordCounts(other)).toEqual([0, 0])

    await page.evaluate(() => sessionStorage.setItem('allow-open', 'true'))
    await retry.click()
    await expect(page.getByRole('heading', { name: en.storageRecovery.unverifiedTitle })).toBeFocused()
    expect(await recordCounts(other)).toEqual([0, 0])
    await page.getByRole('button', { name: en.storageRecovery.reload }).click()
    await expect(page.getByTestId('today-screen')).toBeVisible()
    await completeQuick(page, 'joy')
    await expect(page.getByText(en.reflectionScreen.baseSaved)).toBeVisible()
    expect(await recordCounts(other)).toEqual([1, 0])
  })
}

for (const language of ['en', 'ro'] as const) for (const theme of ['light', 'dark'] as const) {
  test(`retry reopens storage and saves only the current answer (${language}/${theme})`, async ({ page }) => {
    const copy = language === 'en' ? en : ro
    const t = copy.reflectionScreen
    await blockOpen(page)
    await openApp(page, { language, theme })
    await completeQuick(page)
    const status = page.locator('.session-save-status')
    await expect(status).toContainText(t.baseSaveError)
    await page.getByRole('button', { name: t.yes, exact: true }).click()
    await expect(status).toContainText(t.baseSaveError)
    await page.evaluate(() => sessionStorage.setItem('allow-open', 'true'))
    await page.getByRole('button', { name: t.retrySave }).click()
    await expect(status).toContainText(t.baseSaved)
    await page.getByRole('button', { name: t.done, exact: true }).click()
    await expect(page.getByRole('button', { name: copy.today.showRecent })).toBeVisible()
    await page.reload()
    await page.getByRole('button', { name: copy.navigation.journal, exact: true }).click()
    const row = page.locator('.journal-list button')
    await expect(row).toHaveCount(1)
    await expect(row).toContainText(copy.journalScreen.relationship.fit)
  })
}

test('retry respects a missed opt-out from another tab', async ({ page, context }) => {
  await suppressNotifications(page)
  await blockOpen(page)
  await openApp(page)
  await completeQuick(page)
  const retry = page.getByRole('button', { name: en.reflectionScreen.retrySave })
  await expect(retry).toBeVisible()
  const other = await context.newPage()
  await other.goto('./')
  await other.evaluate(() => localStorage.setItem('emot-id-save-sessions', 'false'))
  await page.evaluate(() => sessionStorage.setItem('allow-open', 'true'))
  await retry.click()
  await expect(page.locator('.session-save-status')).toContainText(en.reflectionScreen.baseNotSaved)
  expect(await recordCounts(other)).toEqual([0, 0])
})
