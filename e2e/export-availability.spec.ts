import { readFile } from 'node:fs/promises'
import { holdReads, releaseRead, waitForRead } from './held-reads'
import { completeQuick, openApp, pressTab, suppressNotifications } from './helpers'
import { expect, test, type Page } from '@playwright/test'
import { seedHistory } from '../e2e-performance/history-browser'
import { makeHistoryFixture } from '../e2e-performance/history-fixtures'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }

test.use({ serviceWorkers: 'block', viewport: { width: 320, height: 568 } })

async function historyRows(page: Page, rows?: ReturnType<typeof makeHistoryFixture>, wrongIdStore?: string) {
  return page.evaluate(async ({ rows, wrongIdStore }) => {
    const read = (name: string, store: string, records?: { id: string }[]) => new Promise<unknown[]>((resolve, reject) => {
      const request = indexedDB.open(name)
      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        const db = request.result
        const tx = db.transaction(store, records ? 'readwrite' : 'readonly')
        const data = tx.objectStore(store)
        records?.forEach((row, i) => {
          data.put(store === wrongIdStore && i === 1 ? { ...row, id: 'wrong' } : row, row.id)
        })
        const all = data.getAll()
        tx.oncomplete = () => { db.close(); resolve(all.result) }
        tx.onabort = () => { db.close(); reject(tx.error) }
      }
    })
    return {
      sessions: await read('emot-id-sessions', 'sessions', rows?.sessions),
      chainEntries: await read('emot-id-chain-analysis', 'entries', rows?.chainEntries),
    }
  }, { rows, wrongIdStore })
}

test('download excludes unknown fields without rewriting either history store', async ({ page, baseURL }) => {
  await seedHistory(page, baseURL!, 2, 'ro', 'dark')
  const rows = makeHistoryFixture(2)
  const marker = { privateDraft: 'not for export' }
  Object.assign(rows.sessions[0], marker)
  Object.assign(rows.sessions[0].results[0], marker)
  Object.assign(rows.sessions[0].selections[0].label, marker)
  Object.assign(rows.chainEntries[1], marker)
  await historyRows(page, rows)
  await page.reload()
  await page.getByRole('button', { name: ro.navigation.journal, exact: true }).click()
  await expect(page.locator('.journal-list button')).toHaveCount(2)
  await page.getByRole('button', { name: ro.navigation.settings, exact: true }).click()
  await page.getByRole('button', { name: ro.settingsScreen.privacy, exact: true }).click()
  const [file] = await Promise.all([page.waitForEvent('download'),
    page.getByRole('button', { name: ro.privacyData.export, exact: true }).click()])
  const { sessions, chainEntries, schemaVersion } = JSON.parse(await readFile(await file.path(), 'utf8'))
  expect(schemaVersion).toBe(3)
  expect({ sessions, chainEntries }).toEqual(makeHistoryFixture(2))
  expect(await historyRows(page)).toEqual(rows)
})

for (const [issue, wrongIdStore] of [
  ['invalid tier', undefined], ['sessions ID mismatch', 'sessions'], ['entries ID mismatch', 'entries'],
] as const) {
  test(`${issue} blocks partial export; retry recovers all rows after storage correction`, async ({ page, baseURL }) => {
    await seedHistory(page, baseURL!, 3, 'en', 'light')
    const rows = makeHistoryFixture(3)
    const exercises = wrongIdStore === 'entries'
    if (issue === 'invalid tier') Object.assign(rows.sessions[1], { crisisTier: ['tier3'] })
    const stored = await historyRows(page, rows, wrongIdStore)
    await page.reload()
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await button(en.navigation.journal).click()
    await expect(page.getByText(exercises ? en.journalScreen.exerciseErrorTitle : en.journalScreen.errorTitle)).toBeVisible()
    if (exercises) await expect(page.locator('.journal-list button')).toHaveCount(3)
    else await expect(page.getByRole('button', { name: en.journalScreen.openExercises })).toBeVisible()
    await button(en.navigation.settings).click()
    await button(en.settingsScreen.privacy).click()
    let downloads = 0
    page.on('download', () => downloads++)
    await button(en.privacyData.export).click()
    await expect(page.getByRole('alert')).toHaveText(en.privacyData.dataError)
    expect(downloads).toBe(0)
    expect(await historyRows(page)).toEqual(stored)

    await button(en.navigation.back).click()
    await button(en.navigation.back).click()
    const fixed = makeHistoryFixture(3)
    if (issue === 'invalid tier') fixed.sessions[1].crisisTier = 'tier3'
    await historyRows(page, exercises
      ? { sessions: [], chainEntries: [fixed.chainEntries[1]] }
      : { sessions: [fixed.sessions[1]], chainEntries: [] })
    await button(exercises ? en.journalScreen.retryExercises : en.journalScreen.retrySessions).click()
    await expect(page.getByRole('button', { name: en.journalScreen.openExercises })).toBeVisible()
    await expect(page.locator('.journal-list button')).toHaveCount(3)
    if (exercises) {
      await page.getByRole('button', { name: en.journalScreen.openExercises }).click()
      await expect(page.locator('.guided-recent-list button')).toHaveCount(3)
    }
    await button(en.navigation.settings).click()
    await button(en.settingsScreen.privacy).click()
    const [file] = await Promise.all([page.waitForEvent('download'), button(en.privacyData.export).click()])
    expect(JSON.parse(await readFile(await file.path(), 'utf8'))).toMatchObject(fixed)
    expect(downloads).toBe(1)
    expect(await historyRows(page)).toEqual(fixed)
  })
}

async function openPrivacy(page: Page, baseURL: string, language: 'en' | 'ro', theme: 'light' | 'dark') {
  const copy = language === 'en' ? en : ro
  await seedHistory(page, baseURL, 2, language, theme)
  await page.getByRole('button', { name: copy.navigation.settings, exact: true }).click()
  await page.getByRole('button', { name: copy.settingsScreen.privacy, exact: true }).click()
  await expect(page.getByTestId('privacy-screen')).toBeVisible()
  return copy.privacyData
}

for (const language of ['en', 'ro'] as const) for (const theme of ['light', 'dark'] as const) {
  test(`export retains keyboard focus without stealing it ${language}/${theme}`, async ({ page, baseURL }) => {
    if (theme === 'dark') await page.setViewportSize({ width: 360, height: 480 })
    const t = await openPrivacy(page, baseURL!, language, theme)
    const button = page.getByRole('button', { name: t.export, exact: true })
    const pending = page.getByRole('button', { name: t.exporting, exact: true })
    const external = page.getByRole('switch', { name: t.external })
    let downloads = 0
    page.on('download', () => downloads++)
    for (const move of [false, true]) {
      await holdReads(page, 'emot-id-sessions', 1)
      await button.press('Enter')
      await waitForRead(page)
      await expect(pending).toBeFocused()
      await expect(pending).toBeDisabled()
      await expect(pending).toHaveAccessibleDescription(t.exportPendingHint)
      await page.keyboard.press('Enter')
      await page.keyboard.press('Space')
      if (move) await external.focus()
      // The longer idle hint can push a focused control below the scrollport.
      if (!move && theme === 'dark') await pending.evaluate(el => el.scrollIntoView({ block: 'end' }))
      await Promise.all([page.waitForEvent('download'), releaseRead(page)])
      await expect(page.getByRole('status')).toHaveText(t.exportSuccess)
      await expect(move ? external : button).toBeFocused()
      await expect(move ? external : button).toBeInViewport({ ratio: 1 })
      if (!move) {
        await pressTab(page)
        await expect(page.getByRole('button', { name: t.clear, exact: true })).toBeFocused()
      }
    }
    expect(downloads).toBe(2)
  })

  for (const back of ['browser', 'button'] as const) for (const partial of [false, true]) {
    test(`cancel pending export via ${back} then export once partial=${partial} ${language}/${theme}`, async ({ page, baseURL }) => {
      const t = await openPrivacy(page, baseURL!, language, theme)
      const button = page.getByRole('button', { name: t.export, exact: true })
      await holdReads(page, 'emot-id-sessions', 2)
      let downloads = 0
      page.on('download', () => downloads++)
      const attempts = await page.evaluateHandle(() => {
        let count = 0
        const click = HTMLAnchorElement.prototype.click
        HTMLAnchorElement.prototype.click = function () {
          if (this.download) count++
          click.call(this)
        }
        return () => count
      })
      await button.click()
      await waitForRead(page)
      const warning = page.getByText(t.exportPendingHint)
      await expect(warning).toBeVisible()
      await expect(warning).toHaveAttribute('aria-live', 'polite')
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
      if (back === 'browser') await page.goBack()
      else await page.locator('.screen-back').click()
      await expect(page.getByTestId('settings-screen')).toBeVisible()
      if (back === 'browser') await releaseRead(page)
      const copy = language === 'en' ? en : ro
      await page.getByRole('button', { name: copy.settingsScreen.privacy, exact: true }).click()
      await button.click()
      await waitForRead(page, back === 'browser' ? 1 : 2)
      if (back === 'button') await releaseRead(page)
      expect(await attempts.evaluate(count => count())).toBe(0)
      await expect(page.getByRole('button', { name: t.exporting })).toBeDisabled()
      if (partial) await page.evaluate(() => {
        Storage.prototype.getItem = () => { throw new DOMException('Denied', 'SecurityError') }
      })
      const [file] = await Promise.all([page.waitForEvent('download'), releaseRead(page)])
      expect(JSON.parse(await readFile((await file.path())!, 'utf8'))).toMatchObject({
        ...makeHistoryFixture(2), preferences: partial ? null : { language, theme },
      })
      await expect(warning).toHaveCount(0)
      await expect(page.getByTestId('privacy-screen').getByRole('status')).toHaveText(partial ? t.exportPartial : t.exportSuccess)
      expect(await attempts.evaluate(count => count())).toBe(1)
      expect(downloads).toBe(1)
    })
  }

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

for (const notifications of [true, false]) {
  test(`stale export after peer preference change: notifications=${notifications}`, async ({ page, context }) => {
    if (!notifications) await suppressNotifications(page)
    await openApp(page)
    const peer = await context.newPage()
    await peer.goto('./')
    for (const tab of [peer, page]) {
      for (const name of [en.navigation.settings, en.settingsScreen.privacy]) {
        await tab.getByRole('button', { name, exact: true }).click()
      }
    }
    const button = page.getByRole('button', { name: en.privacyData.export, exact: true })
    await expect(button).toBeEnabled()
    await page.bringToFront()
    await holdReads(page, 'emot-id-sessions', 2)
    let downloads = 0
    page.on('download', () => downloads++)
    await button.click()
    await waitForRead(page)
    await releaseRead(page)
    await waitForRead(page) // Final verification, after serialization.
    const saving = peer.getByRole('switch', { name: en.privacyData.saving })
    await saving.click()
    await expect(saving).not.toBeChecked()
    await releaseRead(page)
    await expect(page.getByRole('alert')).toHaveText(en.privacyData.exportChanged)
    expect(downloads).toBe(0)
    const [file] = await Promise.all([page.waitForEvent('download'), button.click()])
    const data = JSON.parse(await readFile(await file.path(), 'utf8'))
    expect(data.preferences.saveSessions).toBe(false)
    expect(downloads).toBe(1)
  })
}

for (const notifications of [true, false]) for (const change of ['edit', 'reflection', 'exercise'] as const) {
  test(`stale export after peer write: ${change} notifications=${notifications}`, async ({ page, context }) => {
    const copy = notifications ? en : ro
    const writer = await context.newPage()
    await openApp(writer, notifications ? { language: 'en', theme: 'light' } : { language: 'ro', theme: 'dark' })
    const click = (name: string) => writer.getByRole('button', { name, exact: true }).click()
    const saved = () => expect(writer.getByTestId('session-save-status')).toHaveClass(/is-saved/)
    if (change === 'edit') {
      await completeQuick(writer)
      await click(copy.reflectionScreen.yes)
      await saved()
    } else if (change === 'exercise') {
      await click(copy.navigation.journal)
      await click(copy.journalScreen.unpack)
      await writer.locator('#chain-situation').fill('peer exercise')
    }

    if (!notifications) await suppressNotifications(page)
    await page.goto('./')
    await page.getByRole('button', { name: copy.navigation.settings, exact: true }).click()
    await page.getByRole('button', { name: copy.settingsScreen.privacy, exact: true }).click()
    const button = page.getByRole('button', { name: copy.privacyData.export, exact: true })
    await expect(button).toBeEnabled()
    await page.bringToFront()
    await holdReads(page, change === 'exercise' ? 'emot-id-chain-analysis' : 'emot-id-sessions', 1)
    let downloads = 0
    page.on('download', () => downloads++)
    await button.click()
    await waitForRead(page)
    if (change === 'exercise') {
      await click(copy.chainAnalysis.save)
      await expect(writer.getByRole('button', { name: copy.chainAnalysis.done, exact: true })).toBeVisible()
    } else {
      if (change === 'edit') await click(copy.reflectionScreen.no)
      else await completeQuick(writer)
      await saved()
    }
    await releaseRead(page)
    await expect(page.getByRole('alert')).toHaveText(copy.privacyData.exportChanged)
    expect(downloads).toBe(0)
    const [file] = await Promise.all([page.waitForEvent('download'), button.click()])
    const data = JSON.parse(await readFile(await file.path(), 'utf8'))
    expect(downloads).toBe(1)
    expect(data.chainEntries).toMatchObject(change === 'exercise' ? [{ situation: 'peer exercise' }] : [])
    expect(data.sessions).toHaveLength(change === 'exercise' ? 0 : 1)
    if (change === 'edit') expect(data.sessions[0].reflectionAnswer).toBe('no')
    await expect(page.getByRole('status')).toHaveText(copy.privacyData.exportSuccess)
  })
}

for (const notifications of [true, false]) for (const target of ['sessions', 'chainEntries', 'reset'] as const) {
  test(`stale export after peer deletion: ${target} notifications=${notifications}`, async ({ page, context, baseURL }) => {
    if (!notifications) await suppressNotifications(page)
    const copy = notifications ? en : ro
    const t = await openPrivacy(page, baseURL!, notifications ? 'en' : 'ro', notifications ? 'light' : 'dark')
    const peer = await context.newPage()
    await peer.goto('./')
    const click = (name: string) => peer.getByRole('button', { name, exact: true }).click()
    let confirm: string
    if (target === 'reset') {
      await click(copy.navigation.settings)
      await click(copy.settingsScreen.privacy)
      await click(t.clear)
      confirm = t.confirmAction
    } else {
      await click(copy.navigation.journal)
      if (target === 'sessions') {
        await peer.locator('.journal-list button').first().click()
        await click(copy.sessionDetail.delete)
        confirm = copy.sessionDetail.confirmAction
      } else {
        await peer.getByRole('button', { name: copy.journalScreen.openExercises }).click()
        await peer.locator('.guided-recent-list button').first().click()
        await click(copy.chainAnalysis.deleteOne)
        confirm = copy.chainAnalysis.deleteOne
      }
    }

    // Hold the deleted collection's completed snapshot, not its database lock.
    await page.bringToFront()
    await holdReads(page, target === 'chainEntries' ? 'emot-id-chain-analysis' : 'emot-id-sessions', 1)
    let downloads = 0
    page.on('download', () => downloads++)
    const button = page.getByRole('button', { name: t.export, exact: true })
    await button.click()
    await waitForRead(page)
    await peer.getByRole('dialog').getByRole('button', { name: confirm, exact: true }).click()
    if (target === 'reset') await expect(peer.getByText(en.privacyData.clearSuccess)).toBeVisible()
    else await expect(peer.locator(target === 'sessions' ? '.journal-list button' : '.guided-recent-list button')).toHaveCount(1)
    await releaseRead(page)
    if (target === 'reset') {
      await expect(page.getByRole('button', { name: copy.storageRecovery.reload })).toBeVisible()
      expect(downloads).toBe(0)
      return
    }
    await expect(page.getByRole('alert')).toBeVisible()
    await expect(page.getByRole('alert')).toHaveText(t.exportChanged)
    expect(downloads).toBe(0)
    const [file] = await Promise.all([page.waitForEvent('download'), button.click()])
    const expected = makeHistoryFixture(2)
    expected[target].shift()
    expect(JSON.parse(await readFile((await file.path())!, 'utf8'))).toMatchObject(expected)
    expect(downloads).toBe(1)
    await expect(page.getByRole('alert')).toHaveCount(0)
  })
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
    const exportButton = page.getByRole('button', { name: t.export, exact: true })
    await exportButton.press('Enter')
    await expect(page.getByRole('alert')).toHaveText(t.dataError)
    await expect(exportButton).toBeFocused()
    await expect(page.getByRole('status')).toHaveCount(0)
    expect(downloads).toBe(0)
  })
}
