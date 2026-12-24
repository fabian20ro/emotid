import { expect, test, type Page } from '@playwright/test'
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

async function savingInOtherTab(page: Page, copy: typeof en) {
  const other = await page.context().newPage()
  await other.goto('./')
  await other.getByRole('button', { name: copy.navigation.settings, exact: true }).click()
  await other.getByRole('button', { name: copy.settingsScreen.privacy, exact: true }).click()
  return other.getByRole('switch', { name: copy.privacyData.saving })
}

for (const muted of [false, true]) {
  for (const route of ['map', 'words', 'body', 'plutchik', 'quick', 'mode only'] as const) {
    test(`mid-draft opt-out: ${route} ${muted ? 'without' : 'with'} notifications`, async ({ page }) => {
      if (muted) await suppressNotifications(page)
      await openApp(page)
      const saving = await savingInOtherTab(page, en)
      const button = (name: string) => page.getByRole('button', { name, exact: true })
      if (route === 'map' || route === 'mode only') {
        await button(en.today.placeFeeling).click()
        if (route === 'map') await button(en.dimensional.sliders).click()
      } else if (route === 'plutchik') {
        await button('Explore').click()
        await page.getByTestId('explore-plutchik').click()
        await page.getByTestId('plutchik-emotion-joy').click()
      } else if (route === 'quick') {
        await page.getByTestId('quick-feeling-anxiety').click()
      } else {
        await openArrival(page)
        await page.getByTestId(`arrival-${route}`).click()
        if (route === 'body') await button('Chest').click()
        else await button('Explore more specific words under Happy').waitFor()
      }

      await saving.click()
      await expect(saving).not.toBeChecked()
      switch (route) {
        case 'map': await page.getByRole('slider').first().press('ArrowUp'); break
        case 'mode only': await button(en.dimensional.sliders).click(); break
        case 'words': await button('Explore more specific words under Happy').click(); break
        case 'body': await button('Pressure').click(); break
        case 'plutchik': await page.getByTestId('plutchik-emotion-trust').click(); break
        case 'quick': await page.getByTestId('quick-feeling-sadness').click(); break
      }
      await saving.click()
      await expect(saving).toBeChecked()
      await page.bringToFront()

      if (route === 'mode only') await page.getByRole('slider').first().press('ArrowUp')
      if (route === 'map' || route === 'mode only') {
        await expect(page.getByTestId('affect-readout')).toContainText(en.dimensional.readoutMoreEnergy)
        await button(en.affectMap.keepObservation).click()
      } else if (route === 'body') {
        await page.getByRole('button', { name: /^Mild/ }).click()
        await button('See what might fit').click()
        await button(en.reflectionScreen.continueWithoutSaving).click()
      } else if (route === 'words') {
        await button('Continue with Happy').click()
      } else if (route === 'plutchik') {
        await page.locator('.route-action button').click()
      } else {
        await page.getByTestId('quick-continue').click()
      }
      const status = page.getByTestId('session-save-status')
      const expected = route === 'mode only' ? 1 : 0
      await expect(status).toHaveText(expected ? en.reflectionScreen.baseSaved : en.reflectionScreen.baseNotSaved)
      if (route === 'map') {
        await button(en.navigation.back).click()
        await page.getByRole('slider').first().press('ArrowUp')
        await button(en.affectMap.keepObservation).click()
        await expect(status).toHaveText(en.reflectionScreen.baseNotSaved)
      }
      await finishReflection(page)
      expect(await recordCounts(page)).toEqual([expected, 0])
      await completeQuick(page, 'joy')
      await expect(status).toHaveText(en.reflectionScreen.baseSaved)
      await page.reload()
      await expect(page.getByTestId('today-screen')).toBeVisible()
      expect(await recordCounts(page)).toEqual([expected + 1, 0])
    })
  }

  for (const [route, language, theme] of cases) {
    test(`private start: ${route} ${language}/${theme} before first completion ${muted ? 'without' : 'with'} notifications`, async ({ page }) => {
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

      const saving = await savingInOtherTab(page, copy)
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
      expect(await recordCounts(page)).toEqual([0, 0])

      await completeQuick(page, 'joy')
      await expect(status).toContainText(copy.reflectionScreen.baseSaved)
      expect(await recordCounts(page)).toEqual([1, 0])
    })
  }
}
