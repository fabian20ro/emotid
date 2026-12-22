import { expect, test } from '@playwright/test'
import { seedHistory } from '../e2e-performance/history-browser'
import { HISTORY_NOW } from '../e2e-performance/history-fixtures'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }

test.use({ serviceWorkers: 'block' })

const week = 7 * 86400000
for (const language of ['en', 'ro'] as const) for (const theme of ['light', 'dark'] as const) {
  const copy = language === 'en' ? en : ro
  test(`weekly counts expire on an open journal and recover on return: ${language}/${theme}`, async ({ page, baseURL }) => {
    await page.clock.install({ time: HISTORY_NOW })
    await seedHistory(page, baseURL!, 6, language, theme)
    await page.getByRole('button', { name: copy.navigation.journal, exact: true }).click()
    const title = page.getByText(copy.history.valenceTitle, { exact: true })
    await expect(title).toBeVisible()
    await page.clock.fastForward(week)
    await expect(title).toHaveCount(0)
    await expect(page.locator('.journal-stats strong').first()).toHaveText('3')
    await page.clock.setSystemTime(HISTORY_NOW)
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    await expect(title).toBeVisible()
    await page.clock.setSystemTime(HISTORY_NOW + week)
    await page.evaluate(() => window.dispatchEvent(new Event('pageshow')))
    await expect(title).toHaveCount(0)
    await expect(page.locator('.journal-list button')).toHaveCount(6)
  })

  test(`a new peer entry counts while the journal stays open: ${language}/${theme}`, async ({ page, context, baseURL }) => {
    await page.clock.setFixedTime(HISTORY_NOW)
    await seedHistory(page, baseURL!, 3, language, theme)
    await page.getByRole('button', { name: copy.navigation.journal, exact: true }).click()
    const rows = page.locator('.journal-list button')
    await expect(rows).toHaveCount(3)
    const title = page.getByText(copy.history.valenceTitle, { exact: true })
    await expect(title).toHaveCount(0)
    await page.clock.setFixedTime(HISTORY_NOW + 60000)
    const writer = await context.newPage()
    await writer.goto('./')
    const click = (name: string) => writer.getByRole('button', { name, exact: true }).click()
    await click(copy.today.placeFeeling)
    await click(copy.dimensional.sliders)
    await click(copy.dimensional.useCenter)
    await writer.locator('.dimensional-suggestion-chip').first().click()
    await click(copy.affectMap.continue)
    await click(copy.reflectionScreen.yes)
    await expect(writer.getByTestId('session-save-status')).toHaveClass(/is-saved/)
    await expect(rows).toHaveCount(4)
    await expect(title).toBeVisible()
  })
}
