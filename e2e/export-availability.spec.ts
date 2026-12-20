import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { seedHistory } from '../e2e-performance/history-browser'
import { makeHistoryFixture } from '../e2e-performance/history-fixtures'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }

test.use({ serviceWorkers: 'block', viewport: { width: 320, height: 568 } })

async function openPrivacy(page: Page, baseURL: string, language: 'en' | 'ro', theme: 'light' | 'dark') {
  const copy = language === 'en' ? en : ro
  await seedHistory(page, baseURL, 2, language, theme)
  await page.getByRole('button', { name: copy.navigation.settings, exact: true }).click()
  await page.getByRole('button', { name: copy.settingsScreen.privacy, exact: true }).click()
  await expect(page.getByTestId('privacy-screen')).toBeVisible()
  return copy.privacyData
}

for (const language of ['en', 'ro'] as const) for (const theme of ['light', 'dark'] as const) {
  for (const fault of ['getter', 'getItem'] as const) {
    test(`export without preferences: ${fault} ${language}/${theme}`, async ({ page, baseURL }) => {
      const t = await openPrivacy(page, baseURL!, language, theme)
      const button = page.getByRole('button', { name: t.export, exact: true })
      const restore = await page.evaluateHandle(fault => {
        const descriptor = Object.getOwnPropertyDescriptor(window, 'localStorage')!
        const read = Storage.prototype.getItem
        const deny = () => { throw new DOMException('Denied', 'SecurityError') }
        if (fault === 'getter') Object.defineProperty(window, 'localStorage', { configurable: true, get: deny })
        else Storage.prototype.getItem = deny
        return () => {
          Object.defineProperty(window, 'localStorage', descriptor)
          Storage.prototype.getItem = read
        }
      }, fault)
      const download = async () => {
        const [file] = await Promise.all([page.waitForEvent('download'), button.click()])
        return JSON.parse(await readFile((await file.path())!, 'utf8'))
      }
      const data = await download()
      const feedback = page.locator('.privacy-feedback')
      expect(data).toMatchObject({ ...makeHistoryFixture(2), preferences: null, preferencesUnavailable: true })
      await expect(feedback).toHaveText(t.exportPartial)
      await expect(feedback).toHaveAttribute('role', 'status')
      await expect(page.getByText(t.exportSuccess)).toHaveCount(0)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
      await restore.evaluate(reset => reset())
      const complete = await download()
      expect(complete).toMatchObject({ schemaVersion: 3, ...makeHistoryFixture(2), preferences: { language, theme } })
      expect(complete).not.toHaveProperty('preferencesUnavailable')
      await expect(feedback).toHaveText(t.exportSuccess)
    })
  }
}

for (const store of ['sessions', 'entries']) {
  test(`failed ${store} read prevents download`, async ({ page, baseURL }) => {
    const t = await openPrivacy(page, baseURL!, 'en', 'light')
    await page.evaluate(store => {
      const read = IDBObjectStore.prototype.getAll
      IDBObjectStore.prototype.getAll = function (...args: Parameters<typeof read>) {
        if (this.name === store) throw new DOMException('Unavailable', 'UnknownError')
        return read.apply(this, args)
      }
    }, store)
    let downloads = 0
    page.on('download', () => downloads++)
    await page.getByRole('button', { name: t.export, exact: true }).click()
    await expect(page.getByRole('alert')).toHaveText(t.dataError)
    await expect(page.getByRole('status')).toHaveCount(0)
    expect(downloads).toBe(0)
  })
}
