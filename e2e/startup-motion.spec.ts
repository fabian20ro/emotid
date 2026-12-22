import { expect, test } from '@playwright/test'
import { startWithPreferences } from './helpers'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }

test.use({ serviceWorkers: 'block' })

for (const language of ['en', 'ro'] as const) for (const reducedMotion of ['reduce', 'no-preference'] as const) {
  test(`introduction and first map placement need no animation runtime: ${language}/${reducedMotion}`, async ({ page }) => {
    const copy = language === 'en' ? en : ro
    const requests: string[] = []
    page.on('request', request => {
      if (/\/(vendor-motion-|framer-motion[.])/.test(request.url())) requests.push(request.url())
    })
    await page.emulateMedia({ reducedMotion })
    await startWithPreferences(page, { language, onboarding: true })
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const heading = page.getByTestId('onboarding-heading')
    await expect(heading).toBeFocused()
    expect(requests).toEqual([])
    await button(copy.onboarding.next).press('Enter')
    await expect(heading).toHaveText(copy.onboarding.screen2Title)
    await expect(heading).toBeFocused()
    const animation = reducedMotion === 'reduce' ? 'none' : 'enter-content'
    await expect(page.locator('.onboarding-copy')).toHaveCSS('animation-name', animation)
    await button(copy.onboarding.next).click()
    await button(copy.onboarding.getStarted).click()
    await button(copy.today.placeFeeling).click()
    await page.getByRole('group', { name: copy.dimensional.fieldLabel }).press('ArrowUp')
    const tray = page.getByTestId('dimensional-suggestion-tray')
    await expect(tray).toHaveCSS('animation-name', animation)
    await tray.locator('.dimensional-suggestion-chip').first().click()
    await expect(button(copy.affectMap.continue)).toBeEnabled()
    expect(requests).toEqual([])
  })
}
