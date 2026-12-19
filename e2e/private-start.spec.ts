import { expect, test } from '@playwright/test'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }
import { completeQuick, finishReflection, openApp, openArrival, recordCounts, suppressNotifications } from './helpers'

const cases = [
  ['words', 'en', 'light'],
  ['body', 'en', 'light'],
  ['quick', 'en', 'light'],
  ['quick', 'en', 'dark'],
  ['quick', 'ro', 'light'],
  ['quick', 'ro', 'dark'],
] as const

for (const muted of [false, true]) {
  for (const [route, language, theme] of cases) {
    test(`private start: ${route} ${language}/${theme} before first completion ${muted ? 'without' : 'with'} notifications`, async ({ page, context }) => {
      const copy = language === 'en' ? en : ro
      if (muted) await suppressNotifications(page)
      await openApp(page, { language, theme, saveSessions: false })
      if (route === 'quick') {
        await page.getByTestId('quick-feeling-anxiety').click()
      } else {
        await openArrival(page)
        await page.getByTestId(`arrival-${route}`).click()
        if (route === 'words') {
          await page.getByRole('button', { name: 'Explore more specific words under Happy' }).click()
        } else {
          await page.getByRole('button', { name: 'Chest', exact: true }).click()
          await page.getByRole('button', { name: 'Pressure', exact: true }).click()
          await page.getByRole('button', { name: /^Mild/ }).click()
        }
      }

      const other = await context.newPage()
      await other.goto('./')
      await other.getByRole('button', { name: copy.navigation.settings, exact: true }).click()
      await other.getByRole('button', { name: copy.settingsScreen.privacy, exact: true }).click()
      const saving = other.getByRole('switch', { name: copy.privacyData.saving })
      await expect(saving).not.toBeChecked()
      await saving.click()
      await expect(saving).toBeChecked()
      await page.bringToFront()

      if (route === 'body') {
        await page.getByRole('button', { name: 'See what might fit' }).click()
        await page.getByRole('button', { name: 'Continue without saving' }).click()
      } else if (route === 'quick') {
        await page.getByTestId('quick-feeling-sadness').click()
        await expect(page.locator('.privacy-line')).toHaveText(copy.reflectionScreen.baseNotSaved)
        await page.getByTestId('quick-continue').click()
      } else {
        await page.getByRole('button', { name: 'Continue with Happy' }).click()
      }
      const status = page.locator('.session-save-status')
      await expect(status).toHaveText(copy.reflectionScreen.baseNotSaved)
      if (route !== 'body') await page.getByRole('button', { name: copy.reflectionScreen.yes, exact: true }).click()
      await finishReflection(page)
      expect(await recordCounts(other)).toEqual([0, 0])

      await completeQuick(page, 'joy')
      await expect(status).toContainText(copy.reflectionScreen.baseSaved)
      expect(await recordCounts(other)).toEqual([1, 0])
    })
  }
}
