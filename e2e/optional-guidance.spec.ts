import { test, expect } from '@playwright/test'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }
import { completeQuick, openApp } from './helpers'

test.use({ viewport: { width: 320, height: 568 }, serviceWorkers: 'block' })

for (const language of ['en', 'ro'] as const) for (const theme of ['light', 'dark'] as const) {
  const copy = language === 'ro' ? ro : en
  const t = copy.reflectionScreen

  test(`offline notice distinguishes web links and keeps support available (${language}/${theme})`, async ({ page, context }) => {
    await openApp(page, { language, theme })
    const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
    await click(copy.navigation.settings)
    await click(copy.settingsScreen.support)
    const phone = page.getByRole('link', { name: copy.supportScreen.romania })
    await expect(phone).toBeVisible()
    await context.setOffline(true)
    const notice = page.getByRole('status').filter({ hasText: /offline/i })
    await expect(notice).toContainText(language === 'ro' ? /linkurile web.*internet/i : /web links.*internet/i)
    await expect(notice).toBeInViewport({ ratio: 1 })
    await expect(phone).toHaveAttribute('href', /^tel:/)
    await expect(page.getByRole('link', { name: copy.supportScreen.international })).toBeVisible()
    await context.setOffline(false)
    await expect(notice).toHaveCount(0)
  })

  test(`exploration keeps the fit question optional (${language}/${theme})`, async ({ page }) => {
    await openApp(page, { language, theme })
    await completeQuick(page)
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await button(t.exploreMore).click()
    const hint = page.getByText(copy.analyze.aiNeedsFit)
    await expect(hint).toContainText(language === 'ro' ? /ecranul anterior.*opțională/i : /previous screen.*optional/i)
    await expect(hint).not.toContainText(new RegExp(`\\b(${t.yes}|${t.partly})\\b`, 'i'))
    await expect(page.getByTestId('external-ai-link')).toHaveCount(0)
    await button(copy.navigation.back).click()
    await expect(button(t.exploreMore)).toBeFocused()
    for (const name of [t.yes, t.partly, t.no]) {
      await expect(button(name)).toHaveAttribute('aria-pressed', 'false')
    }
    await button(t.done).click()
    await expect(page.getByTestId('today-screen')).toBeVisible()
  })
}
