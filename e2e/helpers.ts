import { expect, type Locator, type Page, type Request, type Response } from '@playwright/test'

export async function suppressNotifications(page: Page, allowManualPageShow = false) {
  await page.addInitScript((manualPageShow) => {
    Object.defineProperty(window, 'BroadcastChannel', { value: undefined })
    for (const event of ['focus', 'pageshow', 'storage', 'visibilitychange']) {
      window.addEventListener(event, (e) => {
        if (manualPageShow && event === 'pageshow' && !e.isTrusted) return
        e.stopImmediatePropagation()
      }, true)
    }
  }, allowManualPageShow)
}

export async function recordCounts(page: Page) {
  return page.evaluate(async () => Promise.all([
    ['emot-id-sessions', 'sessions'], ['emot-id-chain-analysis', 'entries'],
  ].map(([name, store]) => new Promise<number>((resolve, reject) => {
    const request = indexedDB.open(name)
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const count = db.transaction(store).objectStore(store).count()
      count.onsuccess = () => { db.close(); resolve(count.result) }
      count.onerror = () => { db.close(); reject(count.error) }
    }
  }))))
}

export async function revealRecent(page: Page) {
  await page.locator('.recent-thread').getByRole('button', { expanded: false }).click()
}

export async function pressTab(page: Page) {
  // macOS WebKit uses Option+Tab to include native buttons in keyboard traversal.
  const key = process.platform === 'darwin' && page.context().browser()?.browserType().name() === 'webkit'
    ? 'Alt+Tab' : 'Tab'
  await page.keyboard.press(key)
}

export async function tabTo(target: Locator) {
  await expect(target).toBeVisible()
  for (let step = 0; step < 60; step += 1) {
    if (await target.evaluate((element) => element === document.activeElement)) return
    await pressTab(target.page())
  }
  throw new Error(`Target not reachable after 60 sequential Tab presses: ${target}`)
}

type Appearance = { language?: 'en' | 'ro'; theme?: 'light' | 'dark' }
type AppPreferences = Appearance & { saveSessions?: boolean }

// Scope preferences to startup. Leave independent fault/observer scripts installed.
export async function startWithPreferences(page: Page, { language = 'en', theme = 'light', saveSessions = true, onboarding = false }: AppPreferences & { onboarding?: boolean }) {
  const seed = await page.addInitScript(({ language, theme, saveSessions, onboarding }) => {
    if (window !== window.top) return
    localStorage.setItem('emot-id-language', language)
    localStorage.setItem('emot-id-theme', theme)
    if (!onboarding) {
      localStorage.setItem('emot-id-onboarded', 'true')
      localStorage.setItem('emot-id-save-sessions', String(saveSessions))
    }
  }, { language, theme, saveSessions, onboarding })
  try {
    await page.goto('./', { waitUntil: 'domcontentloaded' })
  } finally {
    await seed.dispose()
  }
}

export async function openApp(page: Page, options: AppPreferences = {}) {
  await startWithPreferences(page, options)
  await expect(page.getByTestId('today-screen')).toBeVisible()
}

export async function openSettings(page: Page) {
  const failures = new Map<string, string>()
  const record = (request: Request, reason: string) => {
    if (!['script', 'stylesheet'].includes(request.resourceType())) return
    const path = new URL(request.url()).pathname
    if (!failures.has(path)) failures.set(path, reason)
  }
  const response = (res: Response) => {
    if (res.status() >= 400) record(res.request(), `HTTP ${res.status()}`)
  }
  const failed = (req: Request) => record(req, req.failure()?.errorText ?? 'Request failed')
  page.on('response', response)
  page.on('requestfailed', failed)
  try {
    await page.getByRole('button', { name: /^(Settings|Setări)$/ }).click()
    const error = page.getByTestId('route-load-error')
    await page.getByTestId('settings-screen').or(error).waitFor()
    if (await error.isVisible()) {
      const details = Array.from(failures, ([path, reason]) => `${reason} ${path}`).join(', ')
      throw new Error(`Settings failed to open: ${details || await error.innerText()}`)
    }
  } finally {
    page.off('response', response)
    page.off('requestfailed', failed)
  }
}

export async function openArrival(page: Page) {
  await page.getByRole('button', { name: /help me choose|ajută-mă să aleg/i }).click()
  await expect(page.getByTestId('arrival-screen')).toBeVisible()
  await page.locator('.guide-all-routes').click()
}

export async function chooseWordOption(
  page: Page,
  name: string | RegExp,
  language: 'en' | 'ro' = 'en',
) {
  const listName = language === 'ro' ? 'Alege o direcție' : 'Choose one direction'
  await page.getByRole('list', { name: listName }).getByRole('button').filter({ hasText: name }).first().click()
}

export async function openChestWarmthSuggestions(page: Page, language: 'en' | 'ro', theme: 'light' | 'dark', saveSessions = true) {
  await openApp(page, { language, theme, saveSessions })
  await openArrival(page)
  await page.getByTestId('arrival-body').click()
  await page.getByRole('button', { name: language === 'en' ? 'Chest' : 'Piept', exact: true }).click()
  await page.getByRole('button', { name: language === 'en' ? 'Warmth' : 'Căldură', exact: true }).click()
  await page.getByRole('button', { name: /moderate|moderată/i }).click()
  await page.locator('.route-action button').click()
  await expect(page.getByRole('checkbox')).toHaveCount(4)
}

export async function completeQuick(page: Page, emotionId = 'anxiety') {
  await page.getByTestId(`quick-feeling-${emotionId}`).click()
  await page.getByTestId('quick-continue').click()
  await expect(page.getByTestId('reflection-screen')).toBeVisible()
}

export async function finishReflection(page: Page) {
  await page.getByRole('button', { name: /done for now|gata pentru acum/i }).click()
  await expect(page.getByTestId('today-screen')).toBeVisible()
}
