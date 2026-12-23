import { expect, test } from '@playwright/test'
import { expectAccessibleTextContrast } from './contrast'
import { completeQuick, openApp, openChestWarmthSuggestions, recordCounts } from './helpers'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }

const attributedChoice = /selected|chosen|you (picked|chose)|selectat|alese|ai ales/i

for (const language of ['en', 'ro'] as const) {
  for (const theme of ['light', 'dark'] as const) {
    const copy = language === 'en' ? en : ro
    const t = copy.reflectionScreen

    test(`body context follows revised observations, not checked words: ${language} ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 568 })
      await openChestWarmthSuggestions(page, language, theme)
      const roMode = language === 'ro'
      const chest = roMode ? 'Piept' : 'Chest'
      const stomach = roMode ? 'Stomac / Intestine' : 'Stomach / Gut'
      const warmth = roMode ? 'Căldură · Moderată' : 'Warmth · Moderate'
      const button = (name: string) => page.getByRole('button', { name, exact: true })
      const context = page.locator('.more-context')
      const openContext = async () => {
        await button(t.exploreMore).click()
        await context.locator('summary').press('Enter')
      }
      await openContext()
      await expect(context.getByText(warmth, { exact: true })).toBeVisible()
      await expect(context.getByText(chest, { exact: true })).toHaveCount(1)
      await button(copy.navigation.back).click()
      await button(copy.navigation.back).click()
      await button(roMode ? 'Editează Piept' : 'Edit Chest').click()
      await button(roMode ? 'Greutate' : 'Heaviness').click()
      await page.getByRole('button', { name: /strong|puternică/i }).click()
      await button(stomach).click()
      await button(roMode ? 'Tensiune' : 'Tension').click()
      await page.getByRole('button', { name: /moderate|moderată/i }).click()
      await page.locator('.route-action button').click()
      await page.getByRole('checkbox').first().check()
      await openContext()
      const signals = context.getByRole('listitem')
      await expect(context.getByRole('heading', { name: t.observations })).toBeVisible()
      await expect(signals).toHaveCount(2)
      await expect(signals.filter({ hasText: chest })).toContainText(roMode ? 'Greutate · Puternică' : 'Heaviness · Strong')
      await expect(signals.filter({ hasText: stomach })).toContainText(roMode ? 'Tensiune · Moderată' : 'Tension · Moderate')
      await expect(context).not.toContainText(warmth)
      const observed = await signals.allTextContents()
      expect(await context.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
      await button(t.done).click()
      await expect(page.getByTestId('today-screen')).toBeVisible()
      await page.reload()
      await button(copy.navigation.journal).click()
      await page.locator('.journal-list button').click()
      await expect(page.locator('.detail-signals li')).toHaveText(observed)
    })

    test(`fit follows the checked words: ${language} ${theme}`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width: 320, height: 568 })
      await openChestWarmthSuggestions(page, language, theme)
      await expect(page.getByRole('group', { name: t.allFit })).toBeVisible()
      const first = page.getByRole('checkbox').first()
      const word = await page.locator('.result-choice strong').first().innerText()
      await expect(first).toHaveAccessibleName(word)
      await first.focus()
      await page.keyboard.press('Space')
      await expect(first).toBeChecked()
      await expect(page.getByRole('button', { pressed: true })).toHaveCount(0)
      await expect(first).toBeFocused()
      await expect(page.getByRole('group', { name: t.selectedFit })).toBeVisible()
      expect((await page.getByRole('main').innerText()).split(word)).toHaveLength(2)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
      await expectAccessibleTextContrast(page, 'checked words')
      await page.screenshot({ path: testInfo.outputPath('checked-words.png'), fullPage: true })
      await page.getByRole('button', { name: t.yes, exact: true }).click()
      await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(1)
      await expect(first).toBeChecked()
      await first.uncheck()
      await expect(page.getByRole('button', { pressed: true })).toHaveCount(0)
      await expect(page.getByRole('group', { name: t.allFit })).toBeVisible()
      await first.check()
      await page.getByRole('button', { name: t.partly, exact: true }).click()
      await page.getByRole('button', { name: t.done, exact: true }).click()
      await expect(page.getByTestId('today-screen')).toBeVisible()
      await page.reload()
      await page.getByRole('button', { name: copy.navigation.journal, exact: true }).click()
      await page.locator('.journal-list button').click()
      const detail = page.getByTestId('session-detail-screen')
      await expect(detail.getByText(t.partly, { exact: true })).toBeVisible()
      await expect(detail.getByText(word, { exact: true })).toBeVisible()
    })

    for (const answer of ['yes', 'no'] as const) {
      test(`body revision requires renewed ${answer} and persists an unconfirmed result: ${language} ${theme}`, async ({ page }) => {
        await openChestWarmthSuggestions(page, language, theme)
        await page.getByRole('button', { name: t.groupAnswers[answer], exact: true }).click()
        await expect(page.getByTestId('session-save-status')).toHaveClass(/is-saved/)
        await page.getByRole('button', { name: copy.navigation.back, exact: true }).click()
        await page.getByRole('button', { name: language === 'en' ? 'Edit Chest' : 'Editează Piept', exact: true }).click()
        await page.getByRole('button', { name: language === 'en' ? 'Heaviness' : 'Greutate', exact: true }).click()
        await page.getByRole('button', { name: /strong|puternică/i }).click()
        await page.locator('.route-action button').click()
        await expect(page.getByRole('checkbox')).toHaveCount(2)
        await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(0)
        const message = page.locator('.crisis-message')
        await expect(message).toBeVisible()
        await expect(message).not.toHaveText(attributedChoice)
        for (const fit of ['yes', 'partly', 'no'] as const) {
          await expect(page.getByRole('button', { name: t.groupAnswers[fit], exact: true })).toHaveAttribute('aria-pressed', 'false')
        }
        await page.getByRole('button', { name: t.exploreMore }).click()
        await expect(page.getByTestId('external-ai-link')).toHaveCount(0)
        await page.getByRole('button', { name: t.done }).click()
        await expect(page.getByTestId('today-screen')).toBeVisible()
        await page.reload()
        await page.getByRole('button', { name: language === 'en' ? 'Journal' : 'Jurnal', exact: true }).click()
        await expect(page.locator('.journal-list button')).toHaveCount(1)
        await page.locator('.journal-list button').click()
        const detail = page.getByTestId('session-detail-screen')
        await expect(detail.getByText(copy.sessionDetail.relationship.suggested, { exact: true })).toBeVisible()
        await expect(detail.getByText(copy.sessionDetail.fit, { exact: true })).toHaveCount(0)
      })
    }

    test(`selection remains temporary with saving off: ${language} ${theme}`, async ({ page }) => {
      await openChestWarmthSuggestions(page, language, theme, false)
      const first = page.getByRole('checkbox').first()
      await first.check()
      await expect(first).toBeChecked()
      await expect(page.getByRole('button', { pressed: true })).toHaveCount(0)
      await page.getByRole('button', { name: t.done, exact: true }).click()
      await expect(page.getByTestId('today-screen')).toBeVisible()
      expect(await recordCounts(page)).toEqual([0, 0])
    })

    test(`saving preference is not a failed save: ${language} ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 568 })
      await openApp(page, { language, theme, saveSessions: false })
      const status = language === 'en' ? 'Automatic saving is off.' : 'Salvarea automată e oprită.'
      const home = page.getByTestId('today-screen')
      await expect(home.getByText(status)).toBeVisible()
      await expect(home.getByText(t.baseSaveErrorTitle)).toHaveCount(0)
      await completeQuick(page, 'joy')
      await page.getByRole('button', { name: t.done, exact: true }).click()
      await expect(home.getByText(status)).toBeVisible()
      await page.getByRole('button', { name: copy.navigation.journal, exact: true }).click()
      await expect(page.locator('.journal-empty')).toContainText(status)
    })

    test(`support remains reachable through exploration and step: ${language} ${theme}`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width: 320, height: 568 })
      await openApp(page, { language, theme })
      await completeQuick(page, 'numb')
      const support = page.locator('.crisis-banner')
      const message = await support.locator('.crisis-message').textContent()
      expect(message).not.toMatch(attributedChoice)
      await page.getByRole('button', { name: t.exploreMore }).click()
      await expect(support.locator('.crisis-message')).toHaveText(message!)
      const step = page.getByRole('button', { name: t.nextStep, exact: true })
      await step.press('Enter')
      await expect(page.getByRole('heading', { name: t.nextStep })).toBeFocused()
      const link = support.getByRole('link', { name: /deprehub/i })
      await link.scrollIntoViewIfNeeded()
      await expect(link).toBeInViewport()
      await expect(link).toHaveAttribute('href', 'tel:+40374456420')
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
      await page.screenshot({ path: testInfo.outputPath('support-step.png'), fullPage: true })
      await page.getByRole('button', { name: copy.navigation.back, exact: true }).press('Enter')
      await expect(step).toBeFocused()
      await expect(step).toBeInViewport({ ratio: 1 })
      await expect(support).toHaveCount(1)
      await page.getByRole('button', { name: copy.navigation.back, exact: true }).click()
      await expect(page.getByTestId('reflection-explore-more')).toBeFocused()
      await expect(support).toHaveCount(1)
      await expect(page.getByTestId('session-save-status')).toHaveClass(/is-saved/)
      await page.evaluate(() => {
        const originalPut = IDBObjectStore.prototype.put
        IDBObjectStore.prototype.put = function (value, key) {
          if (this.name === 'sessions') throw new DOMException('Synthetic save failure', 'QuotaExceededError')
          return originalPut.call(this, value, key)
        }
      })
      await page.getByRole('button', { name: t.done }).click()
      await expect(page.getByTestId('reflection-save-error-screen')).toBeVisible()
      await expect(page.getByRole('heading', { name: t.detailSaveErrorTitle })).toBeFocused()
      const back = page.getByRole('button', { name: copy.navigation.back, exact: true })
      await expect.poll(() => back.evaluate((button) => {
        const icon = button.querySelector('svg')!.getBoundingClientRect()
        const label = document.createRange()
        label.selectNodeContents(button.lastChild!)
        const text = label.getBoundingClientRect()
        return Math.abs(icon.y + icon.height / 2 - text.y - text.height / 2)
      })).toBeLessThan(3)
      await expect(support.locator('.crisis-message')).toHaveText(message!)
      await link.scrollIntoViewIfNeeded()
      await expect(link).toBeInViewport()
      const exit = page.getByRole('button', { name: t.finishWithoutDetails })
      await exit.scrollIntoViewIfNeeded()
      await expect(exit).toBeInViewport()
      await page.screenshot({ path: testInfo.outputPath('support-save-error.png'), fullPage: true })
      await exit.click()
      await expect(page.getByTestId('today-screen')).toBeVisible()
    })
  }
}
