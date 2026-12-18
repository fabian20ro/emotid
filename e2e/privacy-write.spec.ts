import { expect, test, type Page } from '@playwright/test'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }
import { completeQuick, finishReflection, openApp, recordCounts, startWithPreferences } from './helpers'

async function denyNextWrite(page: Page, key: string) {
  await page.evaluate(key => {
    const write = Storage.prototype.setItem
    Storage.prototype.setItem = function (name, value) {
      if (name !== key) return write.call(this, name, value)
      Storage.prototype.setItem = write
      throw new DOMException('Blocked', 'QuotaExceededError')
    }
  }, key)
}

test('real settings survive reload and a fresh navigation on the seeded page', async ({ page }) => {
  await openApp(page, { language: 'ro', theme: 'dark', saveSessions: false })
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await click(ro.navigation.settings)
  await click(ro.settingsScreen.light)
  await click('EN')
  await click(en.settingsScreen.privacy)
  const saving = page.getByRole('switch', { name: en.privacyData.saving })
  await expect(saving).not.toBeChecked()
  await saving.click()
  await expect(saving).toBeChecked()
  await page.reload()
  await expect(page.getByTestId('today-screen')).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await page.goto('./')
  await click(en.navigation.settings)
  await click(en.settingsScreen.privacy)
  await expect(saving).toBeChecked()
})

test('retrying one of two blocked choices does not change the other', async ({ page }) => {
  await openApp(page)
  await page.getByRole('button', { name: en.navigation.settings, exact: true }).click()
  await page.getByRole('button', { name: en.privacyData.title, exact: true }).click()
  await denyNextWrite(page, 'emot-id-save-sessions')
  await page.getByRole('switch', { name: en.privacyData.saving }).click()
  await denyNextWrite(page, 'emot-id-allow-external-ai')
  await page.getByRole('switch', { name: en.privacyData.external }).click()
  await expect(page.getByRole('alert')).toHaveCount(2)
  await page.getByRole('button', { name: `${en.privacyData.retryPreference}: ${en.privacyData.external}` }).click()
  await expect(page.getByRole('alert')).toHaveCount(1)
  await expect(page.getByRole('switch', { name: en.privacyData.saving })).toHaveAccessibleDescription(en.privacyData.temporaryOff)
  expect(await page.evaluate(() => [localStorage.getItem('emot-id-save-sessions'), localStorage.getItem('emot-id-allow-external-ai')])).toEqual(['true', 'false'])
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await completeQuick(page)
  await expect(page.getByText(en.reflectionScreen.baseNotSaved)).toBeVisible()
  await page.getByRole('button', { name: 'Yes', exact: true }).click()
  await finishReflection(page)
  expect(await recordCounts(page)).toEqual([0, 0])
})

for (const language of ['en', 'ro'] as const) for (const theme of ['light', 'dark'] as const) {
  const copy = language === 'en' ? en : ro
  const t = copy.privacyData
  test(`only an explicit exercise save survives automatic saving off (${language}/${theme})`, async ({ page, context }) => {
    await openApp(page, { language, theme })
    await page.getByRole('button', { name: copy.navigation.settings, exact: true }).click()
    await page.getByRole('button', { name: t.title, exact: true }).click()
    const saving = page.getByRole('switch', { name: t.saving })
    await expect(saving).toHaveAccessibleDescription(t.savingHint)
    await saving.click()
    await expect(saving).not.toBeChecked()
    await page.reload()
    await expect(page.getByText(t.savingOff)).toBeVisible()
    const tab = await context.newPage()
    await tab.setViewportSize({ width: 320, height: 568 })
    await tab.goto('./')
    await completeQuick(tab)
    await expect(tab.getByText(copy.reflectionScreen.baseNotSaved)).toBeVisible()
    await finishReflection(tab)
    const click = (name: string) => tab.getByRole('button', { name, exact: true }).click()
    await click(copy.navigation.journal)
    await click(copy.journalScreen.unpack)
    const chain = copy.chainAnalysis
    await tab.getByLabel(chain.situation, { exact: true }).fill('Manual entry')
    const save = tab.getByRole('button', { name: chain.save, exact: true })
    await save.scrollIntoViewIfNeeded()
    await expect(tab.getByText(chain.saveHint)).toBeInViewport()
    await expect(save).toHaveAccessibleDescription(chain.saveHint)
    expect(await recordCounts(tab)).toEqual([0, 0])
    await save.click()
    await click(chain.done)
    await expect(tab.getByTestId('journal-screen')).toBeVisible()
    await tab.reload()
    await expect(tab.getByText(t.savingOff)).toBeVisible()
    await click(copy.navigation.journal)
    await expect(tab.getByText(t.savingOff)).toBeVisible()
    expect(await recordCounts(tab)).toEqual([0, 1])
    await tab.getByRole('button', { name: new RegExp('^' + copy.journalScreen.openExercises) }).click()
    await tab.locator('.guided-recent-list button').click()
    await expect(tab.getByTestId('chain-entry-detail')).toContainText('Manual entry')
  })

  test(`privacy failures and retry stay local until saved (${language}/${theme})`, async ({ page, context }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await openApp(page, { language, theme })
    const other = await context.newPage()
    await other.goto('./')
    for (const tab of [page, other]) {
      await tab.getByRole('button', { name: copy.navigation.settings, exact: true }).click()
      await tab.getByRole('button', { name: t.title, exact: true }).click()
    }
    for (const [label, key, hint] of [[t.saving, 'emot-id-save-sessions', t.savingHint], [t.external, 'emot-id-allow-external-ai', t.externalHint]]) {
      const toggle = page.getByRole('switch', { name: label })
      await expect(toggle).toHaveAccessibleDescription(hint)
      const hintSize = await page.getByText(hint, { exact: true }).evaluate(el => parseFloat(getComputedStyle(el).fontSize))
      expect(hintSize).toBeGreaterThanOrEqual(14)
      const peer = other.getByRole('switch', { name: label })
      const alert = page.getByRole('alert')
      await denyNextWrite(page, key)
      await toggle.click()
      await expect(alert).toBeVisible()
      await expect(alert).toHaveText(t.temporaryOff)
      await expect(toggle).toHaveAccessibleDescription(t.temporaryOff)
      await expect(toggle).not.toBeChecked()
      await expect(peer).toBeChecked()
      await page.getByRole('button', { name: t.retryPreference }).click()
      await expect(alert).toHaveCount(0)
      await expect(toggle).toBeFocused()
      await expect(toggle).toHaveAccessibleDescription(hint)
      await expect(peer).not.toBeChecked()
      await denyNextWrite(page, key)
      await toggle.click()
      await expect(alert).toHaveText(t.enableFailed)
      await expect(toggle).toHaveAccessibleDescription(t.enableFailed)
      await expect(toggle).not.toBeChecked()
      await expect(peer).not.toBeChecked()
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      await page.getByRole('button', { name: t.retryPreference }).click()
      await expect(alert).toHaveCount(0)
      await expect(peer).toBeChecked()
    }
    const button = page.getByRole('button', { name: t.export, exact: true })
    await button.scrollIntoViewIfNeeded()
    await expect(button).toHaveAccessibleDescription(t.exportHint)
    await expect(page.getByText(t.exportHint)).toBeInViewport({ ratio: 1 })
    let downloads = 0
    let requests = 0
    page.on('download', () => { downloads++ })
    page.on('request', request => { if (/^https?:/.test(request.url())) requests++ })
    const pending = page.waitForEvent('download')
    await button.click()
    const file = await pending
    expect(await file.failure()).toBeNull()
    await expect(page.getByText(t.exportSuccess)).toBeVisible()
    expect(downloads).toBe(1)
    expect(requests).toBe(0)
  })

  test(`onboarding reports a temporary saving choice (${language}/${theme})`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await startWithPreferences(page, { language, theme, onboarding: true })
    const next = page.getByRole('button', { name: copy.onboarding.next })
    await next.click()
    await next.click()
    await denyNextWrite(page, 'emot-id-save-sessions')
    const toggle = page.getByRole('switch', { name: t.saving })
    await toggle.click()
    await expect(page.getByRole('alert')).toBeVisible()
    await expect(toggle).toHaveAccessibleDescription(t.temporaryOff)
    await page.getByRole('button', { name: t.retryPreference }).click()
    await expect(toggle).not.toBeChecked()
    await expect(page.getByRole('alert')).toHaveCount(0)
    expect(await page.evaluate(() => localStorage.getItem('emot-id-save-sessions'))).toBe('false')
  })
}
