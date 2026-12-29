import { expect, test } from '@playwright/test'
import { completeQuick, openApp, openSettings, recordCounts, suppressNotifications } from './helpers'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }

test.use({ serviceWorkers: 'block' })

for (const language of ['en', 'ro'] as const) test.describe(language, () => {
  test.use({ locale: language === 'ro' ? 'ro-RO' : 'en-US' })
  const copy = language === 'ro' ? ro : en
  const t = copy.privacyData
  for (const theme of ['light', 'dark'] as const) {
    test(`global deletion warns about an exercise draft without revealing it (${theme})`, async ({ page }) => {
      await openApp(page, { language, theme })
      const button = (name: string) => page.getByRole('button', { name, exact: true })
      const back = button(copy.navigation.back)
      const draft = 'Private draft text'
      await button(copy.navigation.journal).click()
      await button(copy.journalScreen.unpack).click()
      const situation = page.getByRole('textbox', { name: copy.chainAnalysis.situation })
      await situation.fill(draft)
      await back.click()
      await openSettings(page)
      await button(copy.settingsScreen.privacy).click()
      await button(t.clear).click()
      const dialog = page.getByRole('dialog')
      await expect(dialog).toHaveAccessibleDescription(language === 'en' ? /unsaved exercise draft/ : /ciorna nesalvată/)
      await expect(dialog).not.toContainText(draft)
      await button(t.cancel).click()
      await expect(button(t.clear)).toBeFocused()
      await back.click()
      await back.click()
      await button(copy.chainAnalysis.resumeEntry).click()
      await expect(situation).toHaveValue(draft)
    })
  }
  for (const theme of ['light', 'dark'] as const) for (const notifications of [true, false]) {
    test(`partial reset preserves opt-outs (${theme}, notifications=${notifications})`, async ({ page, context }) => {
      if (!notifications) await suppressNotifications(page)
      await openApp(page, { language, theme })
      await completeQuick(page)
      await expect(page.getByText(copy.reflectionScreen.baseSaved, { exact: true })).toBeVisible()
      expect(await recordCounts(page)).toEqual([1, 0])

      const other = await context.newPage()
      await other.goto('./')
      await openSettings(other)
      await other.getByRole('button', { name: copy.settingsScreen.privacy, exact: true }).click()
      for (const name of [t.saving, t.external]) {
        const toggle = other.getByRole('switch', { name })
        await expect(toggle).toBeChecked()
        await toggle.click()
        await expect(toggle).not.toBeChecked()
      }
      const clearCount = await other.evaluateHandle(() => {
        const clear = IDBObjectStore.prototype.clear
        let clears = 0
        IDBObjectStore.prototype.clear = function () {
          clears++
          return clear.call(this)
        }
        localStorage.setItem('emot-id-hint-audit', 'true')
        const remove = Storage.prototype.removeItem
        Storage.prototype.removeItem = function (key) {
          if (key === 'emot-id-hint-audit') {
            Storage.prototype.removeItem = remove
            throw new Error('blocked')
          }
          remove.call(this, key)
        }
        return () => clears
      })
      await other.getByRole('button', { name: t.clear, exact: true }).click()
      await expect(other.getByRole('dialog')).toHaveAccessibleDescription(t.confirmClear)
      await other.getByRole('button', { name: t.confirmAction, exact: true }).click()
      await expect(other.getByRole('alert')).toHaveText(t.resetError)
      await expect(other.getByRole('status')).toHaveCount(0)
      expect(await recordCounts(other)).toEqual([0, 0])
      expect(await clearCount.evaluate(read => read())).toBe(2)
      const preferences = () => page.evaluate(() => ['save-sessions', 'allow-external-ai', 'hint-audit']
        .map(key => localStorage.getItem('emot-id-' + key)))
      expect(await preferences()).toEqual(['false', 'false', 'true'])
      const retry = other.getByRole('button', { name: t.retryReset })
      await other.getByRole('button', { name: t.clear, exact: true }).click()
      await other.getByRole('button', { name: t.cancel, exact: true }).click()
      await expect(retry).toBeVisible()
      const download = other.waitForEvent('download')
      await other.getByRole('button', { name: t.export, exact: true }).click()
      await download
      await expect(other.getByRole('status')).toHaveText(t.exportSuccess)
      await expect(other.getByRole('alert')).toHaveText(t.resetError)
      await retry.click()
      await expect(retry).toHaveCount(0)
      await expect(other.getByRole('status')).toHaveText(t.resetSuccess)
      expect(await clearCount.evaluate(read => read())).toBe(2)
      await expect(other.getByRole('button', { name: t.clear, exact: true })).toBeFocused()
      await other.reload()
      await expect(other.getByTestId('today-screen')).toBeVisible()
      expect(await preferences()).toEqual(['false', 'false', null])
      await completeQuick(other)
      await expect(other.getByText(copy.reflectionScreen.baseNotSaved)).toBeVisible()
      expect(await recordCounts(other)).toEqual([0, 0])
    })
  }
})
