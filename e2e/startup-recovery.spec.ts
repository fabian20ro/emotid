import { expect, test } from '@playwright/test'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }

test.use({ serviceWorkers: 'block' })

for (const language of ['en', 'ro'] as const) {
  test(`an empty entry script offers manual recovery in ${language}`, async ({ page }) => {
    const copy = language === 'en' ? en : ro
    await page.addInitScript(language => {
      localStorage.setItem('emot-id-language', language)
      localStorage.setItem('emot-id-onboarded', 'true')
    }, language)
    await page.route(/\/(assets\/index-[^/]+\.js|src\/main\.tsx)$/, route =>
      route.fulfill({ status: 200, contentType: 'application/javascript', body: '' }), { times: 1 })
    await page.goto('./')
    await expect(page.getByRole('alert')).toBeVisible()
    await expect(page.getByRole('alert')).toHaveAttribute('lang', language)
    await page.evaluate(() => localStorage.setItem('emot-id-save-sessions', 'false'))
    await page.getByRole('button', { name: copy.routeLoading.retry }).click()
    await expect(page.getByTestId('today-screen')).toBeVisible()
    await expect(page.getByRole('alert')).toHaveCount(0)
    expect(await page.evaluate(() => localStorage.getItem('emot-id-save-sessions'))).toBe('false')
  })
}
