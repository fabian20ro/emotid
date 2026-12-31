import { expect, test } from '@playwright/test'
import { openApp } from './helpers'
import en from '../src/i18n/en.json' with { type: 'json' }

test.use({ serviceWorkers: 'block' })

const exercise = /\/(assets\/ChainAnalysis-[^/]+\.js|src\/components\/ChainAnalysis\.tsx)(\?.*)?$/

for (const outcome of ['ready', 'back', 'error'] as const) {
  test(`deferred exercise import: ${outcome}`, async ({ page }) => {
    let release!: () => void
    const pending = new Promise<void>(resolve => { release = resolve })
    let requests = 0
    await page.route(exercise, async route => {
      requests++
      await pending
      if (outcome === 'error') await route.fulfill({ status: 503 })
      else await route.continue()
    })
    await openApp(page)
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await button(en.navigation.journal).click()
    const open = button(en.journalScreen.unpack)
    await open.focus()
    expect(requests).toBe(0)
    await open.press('Enter')
    try {
      await expect(page.getByTestId('route-loading')).toHaveAttribute('role', 'status')
      if (outcome === 'back') {
        await page.goBack()
        await expect(open).toBeVisible()
      }
    } finally { release() }
    if (outcome === 'error') {
      await expect(page.getByTestId('route-load-error').getByRole('heading')).toBeFocused()
      await button(en.routeLoading.back).click()
      await expect(open).toBeVisible()
    } else {
      if (outcome === 'back') await open.click()
      await expect(page.locator('#chain-situation')).toBeEditable()
      await expect(page.locator('#screen-title')).toBeFocused()
    }
    expect(requests).toBe(1)
  })
}
