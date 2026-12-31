import { expect, test } from '@playwright/test'
import { openArrival } from '../e2e/helpers'
import { observeWaitingUpdate, waitForObservedActivation, waitForServiceWorkerControl } from './lifecycle'

test.beforeEach(async ({ request }) => {
  expect((await request.put('/__pwa-test/network?state=online')).ok()).toBe(true)
  const response = await request.put('/__pwa-test/version?version=v1')
  expect(response.ok()).toBe(true)
  expect(await response.text()).toBe('v1')
})

test('version control rejects invalid selections and unsupported methods without changing the active build', async ({ request }) => {
  await request.put('/__pwa-test/version?version=v2')
  for (const version of ['', 'v3', '../v1']) {
    const response = await request.put(`/__pwa-test/version?version=${encodeURIComponent(version)}`)
    expect(response.status()).toBe(400)
  }
  expect((await request.delete('/__pwa-test/version')).status()).toBe(405)
  expect(await (await request.get('/__pwa-test/version')).text()).toBe('v2')
})

test('offline reopen and deferred update preserve local check-ins', async ({ context, page, request }, testInfo) => {
  const externalRequests: string[] = []
  context.on('request', (browserRequest) => {
    const url = new URL(browserRequest.url())
    if (url.origin !== 'http://127.0.0.1:4174') externalRequests.push(browserRequest.url())
  })

  await page.addInitScript(() => {
    localStorage.setItem('emot-id-onboarded', 'true')
    localStorage.setItem('emot-id-language', 'en')
    localStorage.setItem('emot-id-save-sessions', 'true')
  })
  await page.goto('/emotid/')
  await expect(page.getByTestId('today-screen')).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-app-version', 'v1')

  const manifestUrl = await page.locator('link[rel="manifest"]').getAttribute('href')
  expect(manifestUrl).toBeTruthy()
  const manifest = await page.evaluate(async (url) => fetch(url!).then((response) => response.json()), manifestUrl)
  expect(manifest).toMatchObject({
    name: 'Emot-ID',
    short_name: 'Emot-ID',
    description: 'Explore emotions through words, body sensations, and affect mapping.',
    id: '/emotid/',
    display: 'standalone',
    scope: '/emotid/',
    start_url: '/emotid/',
  })
  expect(manifest.icons).toEqual(expect.arrayContaining([
    expect.objectContaining({ src: 'icon-192.png', sizes: '192x192' }),
    expect.objectContaining({ src: 'icon-512.png', sizes: '512x512', purpose: 'maskable' }),
  ]))
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    'content',
    'Emot-ID helps you explore emotions through words, body sensations, and affect mapping.',
  )
  await expect(page.locator('meta[name="mobile-web-app-capable"]')).toHaveAttribute('content', 'yes')
  await expect(page.locator('meta[name="apple-mobile-web-app-capable"]')).toHaveAttribute('content', 'yes')
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', '/emotid/icon-192.png')

  await waitForServiceWorkerControl(page)
  await page.getByTestId('quick-feeling-anxiety').click()
  await page.getByTestId('quick-continue').click()
  await page.getByRole('button', { name: 'Done for now' }).click()
  await expect(page.getByTestId('today-screen')).toBeVisible()

  const cachedPaths = await page.evaluate(async () => {
    const paths: string[] = []
    for (const cacheName of await caches.keys()) {
      const cache = await caches.open(cacheName)
      paths.push(...(await cache.keys()).map((entry) => new URL(entry.url).pathname))
    }
    return paths
  })
  expect(cachedPaths).toContain('/emotid/index.html')
  expect(cachedPaths.some((path) => path.includes('/assets/BodyCompassScreen-'))).toBe(true)
  expect(cachedPaths.some((path) => path.includes('/assets/BodyRegionMap-'))).toBe(true)
  expect(cachedPaths.some((path) => path.includes('/assets/CheckInFlowHost-'))).toBe(true)
  expect(cachedPaths.some((path) => path.includes('/assets/ModelCheckInScreen-'))).toBe(true)
  expect(cachedPaths.some((path) => path.includes('/assets/WordLadderScreen-'))).toBe(true)
  expect(cachedPaths.some((path) => path.includes('/assets/PlutchikWheel-'))).toBe(true)
  expect(cachedPaths.some((path) => path.includes('/assets/DimensionalField-'))).toBe(true)

  await page.close()
  const offlinePage = await context.newPage()
  await context.setOffline(true)
  await offlinePage.goto('http://127.0.0.1:4174/emotid/')
  await expect(offlinePage.getByTestId('today-screen')).toBeVisible()
  const networkIsOffline = await offlinePage.evaluate(async () => {
    try {
      await fetch('http://127.0.0.1:4174/__pwa-test/version', { cache: 'no-store' })
      return false
    } catch {
      return true
    }
  })
  expect(networkIsOffline).toBe(true)
  await offlinePage.evaluate(() => {
    // Chromium can emulate failed requests on a new target without updating navigator.onLine.
    if (navigator.onLine) window.dispatchEvent(new Event('offline'))
  })
  await expect(offlinePage.getByRole('status')).toContainText(/offline/i)

  await openArrival(offlinePage)
  await offlinePage.getByTestId('arrival-body').click()
  await expect(offlinePage.getByTestId('bodymap-root')).toBeVisible()
  await offlinePage.getByRole('button', { name: 'Chest', exact: true }).press('Enter')
  await expect(offlinePage.getByRole('button', { name: 'Tension' })).toBeVisible()
  await offlinePage.reload()
  await offlinePage.getByRole('button', { name: 'Journal', exact: true }).click()
  await expect(offlinePage.locator('.journal-list button')).toHaveCount(1)
  await offlinePage.getByRole('button', { name: 'Unpack a moment', exact: true }).click()
  await expect(offlinePage.locator('#chain-situation')).toBeEditable()
  await offlinePage.getByRole('button', { name: 'Back', exact: true }).click()
  await offlinePage.getByRole('button', { name: 'Explore', exact: true }).click()
  await offlinePage.getByTestId('explore-plutchik').click()
  await expect(offlinePage.getByTestId('plutchik-screen')).toBeVisible()

  await context.setOffline(false)
  const update = await request.put('/__pwa-test/version?version=v2')
  expect(update.ok()).toBe(true)
  expect(await update.text()).toBe('v2')
  await offlinePage.evaluate(async () => {
    const registration = await navigator.serviceWorker.getRegistration('/emotid/')
    if (!registration) throw new Error('Missing service worker registration')
    await registration.update()
  })
  await expect.poll(() => offlinePage.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.waiting?.state)).toBe('installed')
  const observer = await observeWaitingUpdate(context)
  await expect(offlinePage.locator('html')).toHaveAttribute('data-app-version', 'v1')
  await offlinePage.close()
  await waitForObservedActivation(observer)
  const updatedPage = await context.newPage()
  await updatedPage.goto('/emotid/')
  await waitForServiceWorkerControl(updatedPage)
  await expect(updatedPage.locator('html')).toHaveAttribute('data-app-version', 'v2')
  await updatedPage.getByRole('button', { name: 'Journal', exact: true }).click()
  await expect(updatedPage.locator('.journal-list button')).toHaveCount(1)
  expect(externalRequests).toEqual([])
  if (process.env.PWA_TEST_INJECT_FAILURE === 'true' && testInfo.retry === 0) {
    throw new Error('Synthetic failure after switching the test server to v2')
  }
})
