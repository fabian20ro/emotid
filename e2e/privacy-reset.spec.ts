import { expect, test } from '@playwright/test'
import { completeQuick, openApp, openSettings, recordCounts, suppressNotifications } from './helpers'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }

test.use({ serviceWorkers: 'block' })

for (const language of ['en', 'ro'] as const) test.describe(language, () => {
  test.use({ locale: language === 'ro' ? 'ro-RO' : 'en-US' })
  const copy = language === 'ro' ? ro : en
  const t = copy.privacyData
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
      await other.evaluate(() => {
        localStorage.setItem('emot-id-hint-audit', 'true')
        const remove = Storage.prototype.removeItem
        Storage.prototype.removeItem = function (key) {
          if (key === 'emot-id-hint-audit') {
            Storage.prototype.removeItem = remove
            throw new Error('blocked')
          }
          remove.call(this, key)
        }
      })
      await other.getByRole('button', { name: t.clear, exact: true }).click()
      await expect(other.getByRole('dialog')).toHaveAccessibleDescription(t.confirmClear)
      await other.getByRole('button', { name: t.confirmAction, exact: true }).click()
      await expect(other.getByRole('alert')).toHaveText(t.resetError)
      await expect(other.getByRole('status')).toHaveCount(0)
      expect(await recordCounts(other)).toEqual([0, 0])
      const preferences = () => page.evaluate(() => ['save-sessions', 'allow-external-ai', 'hint-audit']
        .map(key => localStorage.getItem('emot-id-' + key)))
      expect(await preferences()).toEqual(['false', 'false', 'true'])
      await other.getByRole('button', { name: t.retryReset }).click()
      await expect(other.getByRole('status')).toHaveText(t.clearSuccess)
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
