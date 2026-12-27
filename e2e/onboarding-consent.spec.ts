import { expect, test } from '@playwright/test'
import { startWithPreferences } from './helpers'

const cases = [
  { language: 'en', theme: 'light', next: 'Next', heading: 'Privacy & data', saving: 'Automatically save reflections', hint: /stored only on this device/i },
  { language: 'en', theme: 'dark', next: 'Next', heading: 'Privacy & data', saving: 'Automatically save reflections', hint: /stored only on this device/i },
  { language: 'ro', theme: 'light', next: 'Înainte', heading: 'Confidențialitate și date', saving: 'Salvează automat reflecțiile', hint: /doar pe acest dispozitiv/i },
  { language: 'ro', theme: 'dark', next: 'Înainte', heading: 'Confidențialitate și date', saving: 'Salvează automat reflecțiile', hint: /doar pe acest dispozitiv/i },
] as const

for (const scenario of cases) {
  test(`language names keep their own language in ${scenario.language} ${scenario.theme}`, async ({ page }) => {
    await startWithPreferences(page, { ...scenario, onboarding: true })
    const english = page.getByRole('button', { name: 'English', exact: true })
    const romanian = page.getByRole('button', { name: 'Română', exact: true })
    const check = async (language: 'en' | 'ro') => {
      await expect(page.locator('html')).toHaveAttribute('lang', language)
      await expect(english).toHaveAttribute('lang', 'en')
      await expect(romanian).toHaveAttribute('lang', 'ro')
      await expect(language === 'en' ? english : romanian).toHaveAttribute('aria-pressed', 'true')
    }
    await check(scenario.language)
    const other = scenario.language === 'en' ? 'ro' : 'en'
    await (other === 'en' ? english : romanian).press('Enter')
    await check(other)
    await page.reload()
    await check(other)
  })

  test(`discloses default-on local saving in ${scenario.language} ${scenario.theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await startWithPreferences(page, { language: scenario.language, theme: scenario.theme, onboarding: true })

    await page.getByRole('button', { name: scenario.next }).click()
    await page.getByRole('button', { name: scenario.next }).click()

    await expect(page.locator('html')).toHaveAttribute('data-theme', scenario.theme)
    await expect(page.getByRole('heading', { name: scenario.heading })).toBeFocused()
    const saving = page.getByRole('switch', { name: scenario.saving })
    await expect(saving).toBeChecked()
    await expect(page.getByText(scenario.hint)).toBeVisible()
    await expect(saving).toBeInViewport()
    await expect(page.locator('.onboarding-actions .primary-button')).toBeInViewport()
    expect(await page.locator('body').evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1)

    await saving.click()
    await expect(saving).not.toBeChecked()
    expect(await page.evaluate(() => localStorage.getItem('emot-id-save-sessions'))).toBe('false')
    await page.reload()
    await page.getByRole('button', { name: scenario.next }).click()
    await page.getByRole('button', { name: scenario.next }).click()
    await expect(saving).not.toBeChecked()
  })
}
