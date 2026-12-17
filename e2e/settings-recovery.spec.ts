import { expect, test } from '@playwright/test'
import { completeQuick, openApp, openSettings, recordCounts } from './helpers'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }

test.use({ serviceWorkers: 'block' })

const settingsModule = /\/(assets\/SettingsScreen-[^/]+\.js|src\/screens\/SettingsScreen\.tsx)(\?.*)?$/

test('live Settings diagnostic identifies the failed script before waiting for a control', async ({ page }) => {
  await openApp(page)
  await page.route(settingsModule, route => route.fulfill({ status: 503 }))
  await expect(openSettings(page)).rejects.toThrow(/Settings.*503.*SettingsScreen/)
  await expect(page.getByText(en.routeLoading.reloadWarning)).toBeVisible()
  await page.getByRole('button', { name: en.routeLoading.back, exact: true }).click()
  await expect(page.getByTestId('today-screen')).toBeVisible()
})

test('a failed tab offers an honest reload or a return home without reloading', async ({ page }) => {
  await openApp(page)
  let reloads = 0
  page.on('request', request => { if (request.isNavigationRequest()) reloads++ })
  await page.route(/\/(assets\/JournalScreen-[^/]+\.js|src\/screens\/JournalScreen\.tsx)(\?.*)?$/, route =>
    route.fulfill({ status: 503 }))
  await page.getByRole('button', { name: en.navigation.journal, exact: true }).click()
  const error = page.getByTestId('route-load-error')
  await expect(error.getByRole('button', { name: en.storageRecovery.reload })).toBeVisible()
  await error.getByRole('button', { name: en.routeLoading.back }).click()
  await expect(page.getByTestId('today-screen')).toBeVisible()
  expect(reloads).toBe(0)
})

for (const language of ['en', 'ro'] as const) {
  const copy = language === 'ro' ? ro : en
  for (const theme of ['light', 'dark'] as const) {
    for (const persistent of [false, true]) {
      test(`Settings 503 recovery: ${language} ${theme} persistent=${persistent}`, async ({ page }) => {
        await page.setViewportSize({ width: 320, height: 568 })
        let requests = 0
        await page.route(settingsModule, route => {
          requests++
          return persistent || requests === 1 ? route.fulfill({ status: 503 }) : route.continue()
        })
        await openApp(page, { language, theme })
        await completeQuick(page, 'joy')
        const button = (name: string) => page.getByRole('button', { name, exact: true })
        await button(copy.reflectionScreen.done).click()
        await button(copy.navigation.journal).click()
        await expect(page.locator('.journal-list button')).toHaveCount(1)
        await button(copy.navigation.settings).click()
        const error = page.getByTestId('route-load-error')
        await expect(error.getByRole('heading')).toBeFocused()
        expect(requests).toBe(1)
        await Promise.all([page.waitForEvent('load'), button(copy.routeLoading.retry).click()])
        if (persistent) {
          await expect(error.getByRole('heading')).toBeFocused()
          await expect(button(copy.routeLoading.back)).toBeInViewport()
          await button(copy.routeLoading.back).press('Enter')
        } else {
          await expect(page.getByRole('heading', { name: copy.settingsScreen.title, exact: true })).toBeFocused()
          await button(copy.navigation.back).click()
        }
        await expect(page.locator('.journal-list button')).toHaveCount(1)
        expect(requests).toBe(2)
        await page.goForward()
        await expect(persistent ? error : page.getByTestId('settings-screen')).toBeVisible()
        await page.reload()
        await expect(page.getByTestId('today-screen')).toBeVisible()
        expect(await recordCounts(page)).toEqual([1, 0])
        expect(requests).toBe(2)
      })
    }
  }
}
