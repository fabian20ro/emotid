import { expect, test } from '@playwright/test'
import { completeQuick, finishReflection, openApp } from './helpers'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }

test.use({ viewport: { width: 320, height: 568 }, serviceWorkers: 'block' })

for (const language of ['en', 'ro'] as const) for (const theme of ['light', 'dark'] as const) {
  test(`latest reflection is private on return and reload (${language}/${theme})`, async ({ page }) => {
    const copy = language === 'en' ? en : ro
    await openApp(page, { language, theme })
    await completeQuick(page)
    await finishReflection(page)
    const recent = page.locator('.recent-thread')
    const show = recent.getByRole('button', { name: language === 'en' ? 'Show latest reflection' : 'Arată ultima reflecție', expanded: false })
    const privateState = async () => {
      await expect(show).toBeVisible()
      await expect(recent.locator('.recent-thread-main')).toHaveCount(0)
      await expect(recent).not.toContainText(/anxiety|anxietate/i)
    }
    await privateState()
    await show.press('Enter')
    await expect(recent.locator('strong')).toContainText(/anxiety|anxietate/i)
    const hide = recent.getByRole('button', { expanded: true })
    await expect(hide).toBeFocused()
    await hide.press('Space')
    await privateState()
    await show.click()
    await expect(recent.locator('strong')).toBeVisible()
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide')))
    await privateState()
    await show.click()
    await expect(recent.locator('strong')).toBeVisible()
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true })
      document.dispatchEvent(new Event('visibilitychange'))
      Reflect.deleteProperty(document, 'hidden')
    })
    await privateState()
    await show.click()
    await expect(recent.locator('strong')).toBeVisible()
    await page.evaluate(() => localStorage.setItem('emot-id-save-sessions', 'false'))
    await page.reload()
    await expect(page.getByText(copy.privacyData.savingOff, { exact: true })).toBeVisible()
    await privateState()
    await show.click()
    await expect(recent.locator('strong')).toContainText(/anxiety|anxietate/i)
    await recent.getByRole('button', { name: copy.today.continue }).click()
    await expect(page.locator('.journal-list button')).toHaveCount(1)
    await page.getByRole('button', { name: copy.navigation.today, exact: true }).click()
    await privateState()
  })
}
