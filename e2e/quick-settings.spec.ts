import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { completeQuick, openApp, openSettings, recordCounts, suppressNotifications } from './helpers'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }

test.use({ serviceWorkers: 'block' })

const joy = (page: Page) => page.getByTestId('quick-feeling-joy')
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

for (const language of ['en', 'ro'] as const) {
  test(`settings subpages return without duplicate settings: ${language}`, async ({ page }) => {
    const copy = language === 'en' ? en : ro
    await openApp(page, { language, theme: language === 'en' ? 'light' : 'dark' })
    await joy(page).tap()
    await openSettings(page)
    for (const route of ['privacy', 'support', 'privacy'] as const) {
      await button(page, copy.settingsScreen[route]).press('Enter')
      await expect(page.getByTestId(route + '-screen').locator('#screen-title')).toBeFocused()
      await expect(button(page, copy.navigation.settings)).toHaveCount(0)
      if (route === 'support') await page.goBack()
      else await button(page, copy.navigation.back).tap()
      await expect(page.getByTestId('settings-screen').locator('#screen-title')).toBeFocused()
    }
    await button(page, copy.navigation.back).press('Enter')
    await expect(joy(page)).toHaveAttribute('aria-pressed', 'true')
    await expect(button(page, copy.navigation.settings)).toBeVisible()
    await expect(page.locator('#screen-title')).toBeFocused()
  })
}

async function privacy(page: Page) {
  await openSettings(page)
  await button(page, en.settingsScreen.privacy).click()
}

for (const notifications of [true, false]) {
  for (const change of ['enable', 'off-on', 'erase'] as const) {
    test(`quick return: ${change}, notifications=${notifications}`, async ({ page, context }) => {
      if (!notifications) await suppressNotifications(page)
      await openApp(page, { saveSessions: change !== 'enable' })
      await joy(page).click()
      await openSettings(page)
      expect(await page.evaluate(() => JSON.stringify(history.state))).not.toContain('joy')
      const peer = await context.newPage()
      await peer.goto('./')
      await expect(joy(peer)).toHaveAttribute('aria-pressed', 'false')
      await privacy(peer)
      if (change === 'erase') {
        await button(peer, en.privacyData.clear).click()
        await button(peer, en.privacyData.confirmAction).click()
        await expect(peer.getByRole('status')).toHaveText(en.privacyData.clearSuccess)
        if (!notifications) await page.goBack()
        await expect(page.getByTestId('storage-invalidated')).toBeVisible()
        await page.reload()
        await expect(joy(page)).toHaveAttribute('aria-pressed', 'false')
        return
      }
      const saving = peer.getByRole('switch', { name: en.privacyData.saving })
      if (change === 'off-on') await saving.click()
      await saving.click()
      await expect(saving).toBeChecked()
      await page.goBack()
      await expect(joy(page)).toHaveAttribute('aria-pressed', 'true')
      await expect(page.locator('.privacy-line')).toContainText(en.reflectionScreen.baseNotSaved)
      await page.getByTestId('quick-continue').click()
      await expect(page.getByText(en.reflectionScreen.baseNotSaved)).toBeVisible()
      await button(page, en.reflectionScreen.done).click()
      await expect(joy(page)).toHaveAttribute('aria-pressed', 'false')
      expect(await recordCounts(peer)).toEqual([0, 0])
      const download = peer.waitForEvent('download')
      await button(peer, en.privacyData.export).click()
      expect(JSON.parse(await readFile(await (await download).path(), 'utf8')).sessions).toEqual([])
      await completeQuick(page)
      await expect(page.getByText(en.reflectionScreen.baseSaved)).toBeVisible()
      expect(await recordCounts(peer)).toEqual([1, 0])
    })
  }
}

test('local erasure discards the pending choice', async ({ page }) => {
  await openApp(page)
  await joy(page).click()
  await privacy(page)
  await button(page, en.privacyData.clear).click()
  await button(page, en.privacyData.confirmAction).click()
  await expect(page.getByRole('status')).toHaveText(en.privacyData.clearSuccess)
  await button(page, en.navigation.back).click()
  await expect(button(page, en.settingsScreen.privacy)).toBeVisible()
  await button(page, en.navigation.back).click()
  await expect(joy(page)).toHaveAttribute('aria-pressed', 'false')
  await expect(page.getByTestId('quick-continue')).toHaveCount(0)
})

test('quick survives Settings but not abandonment or reload', async ({ page }) => {
  await openApp(page)
  await joy(page).click()
  await openSettings(page)
  await button(page, en.navigation.back).click()
  await expect(joy(page)).toHaveAttribute('aria-pressed', 'true')
  await expect(button(page, en.today.quickWithoutSaving)).toBeVisible()
  await page.getByTestId('today-guided-entry').click()
  await page.goBack()
  await expect(joy(page)).toHaveAttribute('aria-pressed', 'false')
  await joy(page).click()
  await page.reload()
  await expect(joy(page)).toHaveAttribute('aria-pressed', 'false')
})
