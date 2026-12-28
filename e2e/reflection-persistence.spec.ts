import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import {
  SESSION_WRITE_TIMEOUT_MS,
  type SessionWriteDiagnostic,
} from '../src/features/check-in/workflow/session-write-coordinator'
import { completeQuick, finishReflection, openApp, openArrival, openChestWarmthSuggestions, pressTab, tabTo, recordCounts, revealRecent, suppressNotifications } from './helpers'
import { expectAccessibleTextContrast } from './contrast'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }

type InstrumentedWindow = typeof window & {
  __pendingSessionTransactions: number
  __releaseSessionTransactions: () => void
  __sessionPutAttempts: number
  __sessionWriteDiagnostics: SessionWriteDiagnostic[]
}

async function instrumentSessionWrites(page: Page, failures: number) {
  await page.addInitScript(({ failureCount }) => {
    const target = window as InstrumentedWindow
    const originalPut = IDBObjectStore.prototype.put
    let remainingFailures = failureCount
    target.__sessionPutAttempts = 0

    IDBObjectStore.prototype.put = function put(value: unknown, key?: IDBValidKey) {
      if (this.name !== 'sessions') return originalPut.call(this, value, key)
      target.__sessionPutAttempts += 1
      if (remainingFailures < 0 || remainingFailures > 0) {
        if (remainingFailures > 0) remainingFailures -= 1
        throw new DOMException('Simulated local save failure', 'QuotaExceededError')
      }
      return originalPut.call(this, value, key)
    }
  }, { failureCount: failures })
}

async function failSessionWriteAttempts(page: Page, failedAttempts: number[]) {
  await page.addInitScript(({ attempts }) => {
    const target = window as InstrumentedWindow
    const originalPut = IDBObjectStore.prototype.put
    target.__sessionPutAttempts = 0

    IDBObjectStore.prototype.put = function put(value: unknown, key?: IDBValidKey) {
      if (this.name !== 'sessions') return originalPut.call(this, value, key)
      target.__sessionPutAttempts += 1
      if (attempts.includes(target.__sessionPutAttempts)) {
        throw new DOMException('Simulated local save failure', 'QuotaExceededError')
      }
      return originalPut.call(this, value, key)
    }
  }, { attempts: failedAttempts })
}

async function holdTransactionCompletions(page: Page, skipWrites = 0) {
  // Delay acknowledgment after physical commit; this is not a rollback simulation.
  await page.addInitScript((skip) => {
    const target = window as InstrumentedWindow
    const originalTransaction = IDBDatabase.prototype.transaction
    const handlers = new WeakMap<IDBTransaction, ((this: IDBTransaction, event: Event) => unknown) | null>()
    const pending: Array<() => void> = []
    target.__pendingSessionTransactions = 0

    target.__releaseSessionTransactions = () => {
      target.__pendingSessionTransactions = 0
      pending.splice(0).forEach((complete) => complete())
    }

    IDBDatabase.prototype.transaction = function transaction(
      this: IDBDatabase,
      ...args: Parameters<IDBDatabase['transaction']>
    ) {
      const current = Reflect.apply(originalTransaction, this, args) as IDBTransaction
      // Hold write acknowledgments only, not initial epoch/history reads.
      if (this.name !== 'emot-id-sessions' || current.mode !== 'readwrite' || !current.objectStoreNames.contains('sessions')) return current
      if (skip > 0) {
        skip--
        return current
      }
      Object.defineProperty(current, 'oncomplete', {
        configurable: true,
        get() {
          return handlers.get(current) ?? null
        },
        set(handler: ((this: IDBTransaction, event: Event) => unknown) | null) {
          handlers.set(current, handler)
          if (handler) {
            current.addEventListener('complete', function controlledCompletion(event) {
              const complete = () => handler.call(current, event)
              pending.push(complete)
              target.__pendingSessionTransactions = pending.length
            }, { once: true })
          }
        },
      })
      return current
    } as IDBDatabase['transaction']
  }, skipWrites)
}

async function putAttempts(page: Page) {
  return page.evaluate(() => (window as InstrumentedWindow).__sessionPutAttempts)
}

async function captureSessionWriteDiagnostics(page: Page) {
  await page.evaluate(() => {
    const target = window as InstrumentedWindow
    target.__sessionWriteDiagnostics = []
    window.addEventListener('emot-id:session-write', (event) => {
      target.__sessionWriteDiagnostics.push((event as CustomEvent<SessionWriteDiagnostic>).detail)
    })
  })
}

test.describe('Reflection persistence trust', () => {
  for (const language of ['en', 'ro'] as const) {
    const copy = language === 'en' ? en : ro
    test(`late deletion acknowledgment keeps a different reflection open (${language})`, async ({ page }) => {
      await openApp(page, { language, theme: language === 'en' ? 'light' : 'dark' })
      for (const emotion of ['anxiety', 'joy']) {
        await completeQuick(page, emotion)
        await finishReflection(page)
      }

      // Install the gate only after saving both entries, so only deletion is held.
      await holdTransactionCompletions(page)
      await page.reload()
      const journal = page.getByRole('button', { name: copy.navigation.journal, exact: true })
      const rows = page.locator('.journal-list button')
      const detail = page.getByTestId('session-detail-screen')
      const kept = language === 'en' ? 'anxiety' : 'anxietate'
      await journal.click()
      await expect(rows).toHaveCount(2)
      await rows.first().click()
      await page.getByRole('button', { name: copy.sessionDetail.delete, exact: true }).click()
      await page.getByRole('dialog').getByRole('button', { name: copy.sessionDetail.confirmAction }).click()
      await page.waitForFunction(() => (window as InstrumentedWindow).__pendingSessionTransactions === 1)
      await page.goBack()
      await rows.filter({ hasText: kept }).click()
      await expect(detail).toContainText(kept)
      const before = await page.evaluate(() => history.state)
      await page.evaluate(async () => {
        (window as InstrumentedWindow).__releaseSessionTransactions()
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      })
      expect(await page.evaluate(() => history.state)).toEqual(before)
      await expect(detail).toContainText(kept)
      await page.goBack()
      await expect(rows).toHaveCount(1)
      await expect(rows).toBeFocused()
      await page.reload()
      await journal.click()
      await expect(rows).toHaveText([new RegExp(kept)])
    })
  }

  test('a journal check cannot publish a local creation before acknowledgment', async ({ page }) => {
    await holdTransactionCompletions(page)
    await openApp(page)
    await completeQuick(page)
    await expect.poll(() => page.evaluate(() => (window as InstrumentedWindow).__pendingSessionTransactions)).toBe(1)
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await page.getByRole('button', { name: 'Journal', exact: true }).click()
    await expect(page.getByText(en.journalScreen.emptyTitle)).toBeVisible()
    await page.evaluate(() => (window as InstrumentedWindow).__releaseSessionTransactions())
    await expect(page.locator('.journal-list button')).toHaveCount(1)
  })

  for (const scenario of ['delayed', 'retry'] as const) {
    test(`withdrawn fit survives reload after a ${scenario} write`, async ({ page }) => {
      if (scenario === 'delayed') await holdTransactionCompletions(page)
      else await failSessionWriteAttempts(page, [3])
      await openApp(page)
      await completeQuick(page)
      const saved = () => expect(page.locator('.session-save-status')).toContainText('Reflection saved')
      const release = async () => {
        await expect.poll(() => page.evaluate(() => (window as InstrumentedWindow).__pendingSessionTransactions)).toBe(1)
        await page.evaluate(() => (window as InstrumentedWindow).__releaseSessionTransactions())
      }
      if (scenario === 'delayed') await release()
      await saved()
      const yes = page.getByRole('button', { name: 'Yes', exact: true })
      await yes.click()
      await expect(yes).toHaveAttribute('aria-pressed', 'true')
      if (scenario === 'retry') await saved()
      await yes.click()
      await expect(yes).toHaveAttribute('aria-pressed', 'false')
      if (scenario === 'delayed') {
        await release()
        await release()
      } else {
        await page.getByRole('button', { name: 'Try saving again' }).click()
      }
      await saved()
      await page.reload()
      await page.getByRole('button', { name: 'Journal', exact: true }).click()
      const row = page.locator('.journal-list button')
      await expect(row).toHaveCount(1)
      await expect(row).toContainText('Chosen word')
      await row.click()
      const detail = page.getByTestId('session-detail-screen')
      await expect(detail).toContainText('What you named')
      await expect(detail).not.toContainText('How it fit')
    })
  }

  for (const language of ['en', 'ro'] as const) for (const theme of ['light', 'dark'] as const) {
    test(`keyboard save retry keeps a stable status (${language}/${theme})`, async ({ page }) => {
      const copy = language === 'en' ? en : ro
      await page.setViewportSize({ width: 320, height: 568 })
      await instrumentSessionWrites(page, 2)
      await holdTransactionCompletions(page)
      await openApp(page, { language, theme })
      await completeQuick(page)
      const status = page.getByTestId('session-save-status')
      const retry = status.getByRole('button', { name: copy.reflectionScreen.retrySave })
      await expect(retry).toBeVisible()
      await expect(status).not.toBeFocused()
      await tabTo(retry)
      await page.keyboard.press('Enter')
      await expect.poll(() => putAttempts(page)).toBe(2)
      await expect(retry).toBeVisible()
      await expect(status).toBeFocused()
      await expect(status).toBeInViewport()
      await pressTab(page)
      await expect(retry).toBeFocused()
      await page.keyboard.press('Enter')
      await expect.poll(() => page.evaluate(() => (window as InstrumentedWindow).__pendingSessionTransactions)).toBe(1)
      await expect(status).toBeFocused()
      const back = page.getByRole('button', { name: copy.navigation.back, exact: true })
      if (theme === 'dark') await back.focus()
      await page.evaluate(() => (window as InstrumentedWindow).__releaseSessionTransactions())
      await expect(status).toHaveText(copy.reflectionScreen.baseSaved)
      await expect(theme === 'dark' ? back : status).toBeFocused()
      await back.click()
      await expect(page.getByTestId('reflection-screen')).toHaveCount(0)
    })

    for (const muted of [false, true]) {
      for (const view of muted ? ['exploration', 'step'] : ['exploration', 'step', 'focused keep action']) {
        test(`peer saving opt-out in ${view} (${language}/${theme}, muted=${muted})`, async ({ page, context }) => {
          const copy = language === 'en' ? en : ro
          const t = copy.reflectionScreen
          const button = (name: string) => page.getByRole('button', { name, exact: true })
          if (muted) await suppressNotifications(page)
          await instrumentSessionWrites(page, 0)
          await openApp(page, { language, theme })
          await completeQuick(page)
          const status = page.getByTestId('session-save-status')
          await expect(status).toHaveText(t.baseSaved)
          await button(t.exploreMore).click()
          const need = page.locator('.need-choice button').first()
          const inStep = view !== 'exploration'
          if (inStep) {
            await need.click()
            await button(t.nextStep).click()
          }
          const choice = inStep ? button(t.stepWrite) : need
          const losesAction = view === 'focused keep action'
          if (losesAction) {
            await choice.click()
            await button(t.keepStep).focus()
          } else await choice.focus()
          const peer = await context.newPage()
          const exportSessions = async () => {
            await peer.goto('./')
            for (const name of [copy.navigation.settings, copy.settingsScreen.privacy]) {
              await peer.getByRole('button', { name, exact: true }).click()
            }
            const download = peer.waitForEvent('download')
            await peer.getByRole('button', { name: copy.privacyData.export, exact: true }).click()
            return JSON.parse(await readFile(await (await download).path(), 'utf8')).sessions
          }
          const before = await exportSessions()
          expect(before).toMatchObject([{ results: [{ id: 'anxiety' }] }])
          const saving = peer.getByRole('switch', { name: copy.privacyData.saving })
          await saving.click()
          await expect(saving).not.toBeChecked()
          if (!muted) await expect(status).toHaveText(t.changesNotSaved)
          await page.bringToFront()
          if (!losesAction) {
            await expect(choice).toBeFocused()
            await page.keyboard.press('Enter')
          }
          await expect(choice).toHaveAttribute('aria-pressed', 'true')
          await expect(status).toHaveText(t.changesNotSaved)
          await expect(losesAction ? status : choice).toBeFocused()
          if (losesAction) await expect(status).toBeInViewport()
          await expect(page.locator('.journal-need')).toHaveCount(0)
          await expect(button(t.keepStep)).toHaveCount(0)
          await button(inStep ? t.finishWithoutSaving : t.done).click()
          await expect(page.getByTestId('today-screen')).toBeVisible()
          expect(await putAttempts(page)).toBe(1)
          expect(await exportSessions()).toEqual(before)
        })
      }

      test(`private quick revision (${language}/${theme}, muted=${muted})`, async ({ page, context }) => {
        const copy = language === 'en' ? en : ro
        const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
        if (muted) await suppressNotifications(page)
        await instrumentSessionWrites(page, 0)
        await openApp(page, { language, theme })
        const other = await context.newPage()
        await other.goto('./')
        await other.getByRole('button', { name: copy.navigation.settings, exact: true }).click()
        await other.getByRole('button', { name: copy.settingsScreen.privacy, exact: true }).click()
        const saving = other.getByRole('switch', { name: copy.privacyData.saving })
        await expect(saving).toBeChecked()
        await page.bringToFront()
        await page.getByTestId('quick-feeling-anxiety').click()
        await click(copy.today.quickWithoutSaving)
        for (const emotion of ['joy', 'anxiety']) {
          await click(copy.reflectionScreen.no)
          await click(copy.reflectionScreen.revise)
          const choice = page.getByTestId('quick-feeling-' + emotion)
          await expect(choice).toBeVisible()
          await expect(page.getByText(copy.reflectionScreen.baseNotSaved)).toBeVisible()
          await expect(page.getByRole('button', { name: copy.today.quickWithoutSaving })).toHaveCount(0)
          await saving.click()
          await expect(saving).not.toBeChecked()
          await saving.click()
          await expect(saving).toBeChecked()
          await page.bringToFront()
          await choice.click()
          await choice.click()
          await completeQuick(page, emotion)
          await expect(page.getByRole('button', { name: copy.reflectionScreen.no, exact: true })).toHaveAttribute('aria-pressed', 'false')
          expect(await putAttempts(page)).toBe(0)
          await expect(page.getByTestId('session-save-status')).toHaveText(copy.reflectionScreen.baseNotSaved)
        }
        await click(copy.navigation.back)
        await expect(page.getByTestId('today-screen')).toBeVisible()
        await page.goForward()
        await expect(page.getByTestId('session-save-status')).toHaveText(copy.reflectionScreen.baseNotSaved)
        await finishReflection(page)
        expect(await putAttempts(page)).toBe(0)
        expect(await recordCounts(other)).toEqual([0, 0])
        await completeQuick(page, 'sadness')
        await expect(page.getByTestId('session-save-status')).toHaveText(copy.reflectionScreen.baseSaved)
        await finishReflection(page)
        expect(await recordCounts(other)).toEqual([1, 0])
        await other.bringToFront()
        const download = other.waitForEvent('download')
        await other.getByRole('button', { name: copy.privacyData.export, exact: true }).click()
        const { sessions } = JSON.parse(await readFile(await (await download).path(), 'utf8'))
        expect(sessions).toMatchObject([{ results: [{ id: 'sadness' }] }])
      })
    }

    for (const retry of [false, true]) test(`finalization preserves the checked word until acknowledged (retry=${retry}, ${language}/${theme})`, async ({ page }) => {
      const copy = language === 'en' ? en : ro
      const t = copy.reflectionScreen
      await failSessionWriteAttempts(page, retry ? [3] : [])
      await holdTransactionCompletions(page, retry ? 3 : 2)
      await openChestWarmthSuggestions(page, language, theme)
      const saved = () => expect(page.locator('.session-save-status')).toContainText(t.baseSaved)
      const button = (name: string) => page.getByRole('button', { name, exact: true })
      await saved()
      const words = page.getByRole('checkbox')
      await words.last().check()
      await saved()
      await button(t.done).click()
      if (retry) await button(t.retrySave).click()
      await expect.poll(() => page.evaluate(() => (window as InstrumentedWindow).__pendingSessionTransactions)).toBe(1)
      await expect(words.first()).toBeDisabled()
      await expect(words.last()).toBeDisabled()
      await expect(button(t.no)).toBeDisabled()
      await page.locator('.result-choice').first().click({ force: true })
      await button(t.no).evaluate(el => (el as HTMLButtonElement).click())
      await expect(words.first()).not.toBeChecked()
      await expect(words.last()).toBeChecked()
      await page.evaluate(() => (window as InstrumentedWindow).__releaseSessionTransactions())
      await expect(page.getByTestId('today-screen')).toBeVisible()
      expect(await putAttempts(page)).toBe(retry ? 4 : 3)
      await page.reload()
      await button(copy.navigation.journal).click()
      const entry = page.locator('.journal-list button')
      await expect(entry).toHaveCount(1)
      await expect(entry.locator('strong')).toHaveText(language === 'en' ? /^gratitude$/i : /^recunoștință$/i)
    })

    test(`quick revision history and exit (${language}/${theme})`, async ({ page }) => {
      const copy = language === 'en' ? en : ro
      const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
      await openApp(page, { language, theme })
      await page.getByTestId('quick-feeling-anxiety').click()
      await click(copy.today.quickWithoutSaving)
      await click(copy.reflectionScreen.no)
      await click(copy.reflectionScreen.revise)
      const cancel = page.getByRole('button', { name: copy.reflectionScreen.cancelRevision })
      await expect(cancel).toBeVisible()
      await page.goBack()
      await expect(page.getByTestId('session-save-status')).toHaveText(copy.reflectionScreen.baseNotSaved)
      await page.goForward()
      await cancel.click()
      await expect(page.getByTestId('today-screen')).toBeVisible()
      expect(await recordCounts(page)).toEqual([0, 0])
      await completeQuick(page, 'joy')
      await expect(page.getByTestId('session-save-status')).toHaveText(copy.reflectionScreen.baseSaved)
      await click(copy.reflectionScreen.no)
      await click(copy.reflectionScreen.revise)
      await expect(page.getByTestId('today-screen')).toBeVisible()
      await completeQuick(page, 'sadness')
      await finishReflection(page)
      expect(await recordCounts(page)).toEqual([2, 0])
    })

    test(`one private quick reflection leaves saving on (${language}/${theme})`, async ({ page, context }, testInfo) => {
      const copy = language === 'en' ? en : ro
      const name = language === 'en' ? 'Just this time, without saving' : 'Doar acum, fără salvare'
      await page.setViewportSize({ width: 320, height: 568 })
      await instrumentSessionWrites(page, 0)
      await openApp(page, { language, theme })
      const other = await context.newPage()
      await other.goto('./')
      await other.getByRole('button', { name: copy.navigation.settings, exact: true }).click()
      await other.getByRole('button', { name: copy.settingsScreen.privacy, exact: true }).click()
      const saving = other.getByRole('switch', { name: copy.privacyData.saving })
      await expect(saving).toBeChecked()
      await page.bringToFront()

      const once = page.getByRole('button', { name, exact: true })
      await page.getByTestId('quick-feeling-anxiety').tap()
      await expect(once).toBeInViewport({ ratio: 1 })
      await expect(page.getByTestId('quick-continue')).toBeInViewport({ ratio: 1 })
      await expectAccessibleTextContrast(page, 'Quick privacy choice')
      await page.screenshot({ path: testInfo.outputPath('quick-choice.png') })
      if (theme === 'light') {
        await once.tap()
      } else {
        await page.getByTestId('quick-continue').focus()
        await pressTab(page)
        await expect(once).toBeFocused()
        await page.keyboard.press('Enter')
      }
      await expect(page.getByTestId('session-save-status')).toHaveText(copy.reflectionScreen.baseNotSaved)
      await page.getByRole('button', { name: copy.reflectionScreen.yes, exact: true }).click()
      await page.getByRole('button', { name: copy.reflectionScreen.exploreMore }).click()
      await page.locator('.need-choice button').first().click()
      await finishReflection(page)
      expect(await putAttempts(page)).toBe(0)
      expect(await recordCounts(other)).toEqual([0, 0])
      await expect(saving).toBeChecked()
      expect(await page.evaluate(() => localStorage.getItem('emot-id-save-sessions'))).toBe('true')

      await completeQuick(page, 'joy')
      await expect(page.getByTestId('session-save-status')).toHaveText(copy.reflectionScreen.baseSaved)
      expect(await putAttempts(page)).toBe(1)
      expect(await recordCounts(other)).toEqual([1, 0])
    })
  }

  test('a private quick reflection leaves the previous journal entry intact after reload', async ({ page }) => {
    await openApp(page)
    await completeQuick(page, 'joy')
    await expect(page.getByTestId('session-save-status')).toHaveText(en.reflectionScreen.baseSaved)
    await finishReflection(page)
    await page.getByTestId('quick-feeling-anxiety').click()
    await page.getByRole('button', { name: en.today.quickWithoutSaving }).click()
    await expect(page.getByTestId('session-save-status')).toHaveText(en.reflectionScreen.baseNotSaved)
    await finishReflection(page)
    await page.reload()
    await revealRecent(page)
    await expect(page.locator('.recent-thread strong')).toContainText(/joy/i)
    await page.getByRole('button', { name: 'Journal', exact: true }).click()
    await expect(page.locator('.journal-list button')).toHaveText([/joy/i])
  })

  test('keeps the one-tap exit visible on a compact mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await openApp(page)
    await completeQuick(page, 'anxiety')

    const done = page.getByRole('button', { name: 'Done for now' })
    await expect(done).toBeVisible()
    await expect(done).toBeInViewport()
    await expect(page.locator('.need-choice button[aria-pressed="true"]')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Try one small step' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Explore further' })).toBeInViewport()
  })

  test('captures the check-in before optional reflection and ignores rapid duplicate submissions', async ({ page }) => {
    await instrumentSessionWrites(page, 0)
    await holdTransactionCompletions(page)
    await openApp(page)
    await completeQuick(page, 'anxiety')

    await expect(page.locator('.session-save-status')).toContainText('Saving your reflection')
    await expect(page.getByRole('button', { name: 'Yes', exact: true })).toBeEnabled()
    await expect.poll(() => putAttempts(page)).toBe(1)
    await expect.poll(() => page.evaluate(
      () => (window as InstrumentedWindow).__pendingSessionTransactions,
    )).toBe(1)
    await page.evaluate(() => (window as InstrumentedWindow).__releaseSessionTransactions())
    await expect(page.locator('.session-save-status')).toContainText('Reflection saved')

    await page.getByRole('button', { name: 'Done for now' }).evaluate((button) => {
      for (let index = 0; index < 4; index += 1) {
        button.dispatchEvent(new MouseEvent('click', { bubbles: true }))
      }
    })

    await expect(page.getByTestId('reflection-screen')).toHaveAttribute('aria-busy', 'true')
    await expect(page.getByRole('button', { name: 'Yes', exact: true })).toBeDisabled()
    await expect.poll(() => putAttempts(page)).toBe(2)
    await expect.poll(() => page.evaluate(
      () => (window as InstrumentedWindow).__pendingSessionTransactions,
    )).toBe(1)
    await page.evaluate(() => (window as InstrumentedWindow).__releaseSessionTransactions())
    await expect(page.getByTestId('today-screen')).toBeVisible()
    await page.getByRole('button', { name: 'Journal', exact: true }).click()
    await expect(page.locator('.journal-list button')).toHaveCount(1)
  })

  test('offers an inline retry when the early capture fails', async ({ page }) => {
    await instrumentSessionWrites(page, 1)
    await openApp(page)
    await completeQuick(page, 'anxiety')

    await expect(page.locator('.session-save-status')).toContainText('latest changes have not been saved yet')
    await page.getByRole('button', { name: 'Try saving again' }).click()
    await expect(page.locator('.session-save-status')).toContainText('Reflection saved')
    await expect.poll(() => putAttempts(page)).toBe(2)

    await page.getByRole('button', { name: 'Done for now' }).click()
    await expect(page.getByTestId('today-screen')).toBeVisible()
    await expect.poll(() => putAttempts(page)).toBe(3)
    await page.getByRole('button', { name: 'Journal', exact: true }).click()
    await expect(page.locator('.journal-list button')).toHaveCount(1)
  })

  test('bounds a stuck save and recovers only after the underlying transaction settles', async ({ page }) => {
    await instrumentSessionWrites(page, 0)
    await holdTransactionCompletions(page)
    await openApp(page)
    await captureSessionWriteDiagnostics(page)
    await page.clock.install()
    await completeQuick(page, 'anxiety')

    await expect(page.locator('.session-save-status')).toContainText('Saving your reflection')
    await expect.poll(() => putAttempts(page)).toBe(1)
    await page.clock.fastForward(SESSION_WRITE_TIMEOUT_MS)
    await expect(page.locator('.session-save-status')).toContainText('latest changes have not been saved yet')

    await page.getByRole('button', { name: 'Try saving again' }).click()
    await expect(page.locator('.session-save-status')).toContainText('latest changes have not been saved yet')
    await expect.poll(() => putAttempts(page)).toBe(1)

    await page.evaluate(() => (window as InstrumentedWindow).__releaseSessionTransactions())
    await expect.poll(() => page.evaluate(() => (
      window as InstrumentedWindow
    ).__sessionWriteDiagnostics.map(({ outcome }) => outcome))).toEqual([
      'timed-out',
      'rejected-degraded',
      'settled-late',
    ])

    await page.getByRole('button', { name: 'Try saving again' }).click()
    await expect.poll(() => putAttempts(page)).toBe(2)
    await expect.poll(() => page.evaluate(
      () => (window as InstrumentedWindow).__pendingSessionTransactions,
    )).toBe(1)
    await page.evaluate(() => (window as InstrumentedWindow).__releaseSessionTransactions())
    await expect(page.locator('.session-save-status')).toContainText('Reflection saved')
  })

  test('continues without false success after a Romanian save failure', async ({ page }) => {
    await instrumentSessionWrites(page, -1)
    await openApp(page, { language: 'ro' })
    await completeQuick(page, 'anxiety')

    await expect(page.locator('.session-save-status')).toContainText('nu au fost încă salvate')
    await page.getByRole('button', { name: 'Gata pentru acum' }).click()
    await expect(page.getByRole('heading', { name: 'Această reflecție nu a fost salvată' })).toBeVisible()
    await expect(page.getByTestId('reflection-save-error-screen')).toContainText('Nu s-a trimis nimic online')
    await page.getByRole('button', { name: 'Continuă fără salvare' }).click()

    await expect(page.getByTestId('today-screen')).toBeVisible()
    await page.getByRole('button', { name: 'Jurnal', exact: true }).click()
    await expect(page.locator('.journal-list button')).toHaveCount(0)
  })

  test('completes immediately without writing IndexedDB when saving is disabled', async ({ page }) => {
    await instrumentSessionWrites(page, -1)
    await openApp(page, { saveSessions: false })
    await completeQuick(page, 'joy')

    await expect(page.locator('.session-save-status')).toHaveText('This reflection will not be kept.')
    expect(await putAttempts(page)).toBe(0)
    await page.getByRole('button', { name: 'Done for now' }).click()

    await expect(page.getByTestId('today-screen')).toBeVisible()
    await expect(page.getByTestId('reflection-save-error-screen')).toHaveCount(0)
    expect(await putAttempts(page)).toBe(0)
  })

  async function reviseHappyToSad(page: Page) {
    await openApp(page)
    await openArrival(page)
    await page.getByTestId('arrival-words').click()
    await page.getByRole('button', { name: 'Explore more specific words under Happy' }).click()
    await page.getByRole('button', { name: 'Continue with Happy' }).click()
    await expect(page.locator('.session-save-status')).toContainText('Reflection saved')

    await page.getByRole('button', { name: 'Back' }).click()
    await page.getByRole('button', { name: 'Back one level' }).click()
    await page.getByRole('button', { name: 'Explore more specific words under Sad' }).click()
    await page.getByRole('button', { name: 'Continue with Sad' }).click()
  }

  async function leaveRevision(page: Page) {
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await page.getByRole('button', { name: 'Back', exact: true }).click()
  }

  async function expectHistory(page: Page, word: string) {
    await page.getByRole('button', { name: 'Journal', exact: true }).click()
    const row = page.locator('.journal-list button')
    await expect(row).toHaveCount(1)
    await expect(row.locator('strong')).toHaveText(word)
    await row.click()
    await expect(page.getByTestId('session-detail-screen').getByText(word, { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await page.getByRole('button', { name: 'Today', exact: true }).click()
    await revealRecent(page)
    await expect(page.locator('.recent-thread')).toContainText(word)
  }

  test('failed revision leaves only confirmed history before and after reload', async ({ page }) => {
    await failSessionWriteAttempts(page, [2])
    await reviseHappyToSad(page)
    await expect(page.locator('.session-save-status')).toContainText('latest changes have not been saved yet')
    await leaveRevision(page)
    await expectHistory(page, 'Happy')
    await page.reload()
    await expectHistory(page, 'Happy')
  })

  test('the open journal switches to the revision only after acknowledgment', async ({ page }) => {
    await holdTransactionCompletions(page, 1)
    await reviseHappyToSad(page)
    await expect.poll(() => page.evaluate(() => (window as InstrumentedWindow).__pendingSessionTransactions)).toBe(1)
    await leaveRevision(page)
    await page.getByRole('button', { name: 'Journal', exact: true }).click()
    const words = page.locator('.journal-list button strong')
    await expect(words).toHaveText(['Happy'])
    await page.evaluate(() => (window as InstrumentedWindow).__releaseSessionTransactions())
    await expect(words).toHaveText(['Sad'])
  })

  test('retrying a failed revision updates one confirmed entry', async ({ page }) => {
    await failSessionWriteAttempts(page, [2])
    await reviseHappyToSad(page)
    await page.getByRole('button', { name: 'Try saving again' }).click()
    await expect(page.locator('.session-save-status')).toContainText('Reflection saved')
    await expect.poll(() => putAttempts(page)).toBe(3)
    await leaveRevision(page)
    await expectHistory(page, 'Sad')
    await page.reload()
    await expectHistory(page, 'Sad')
  })

  test('revising a check-in updates one stable journal entry', async ({ page }) => {
    await reviseHappyToSad(page)
    await expect(page.locator('.session-save-status')).toContainText('Reflection saved')
    await page.getByRole('button', { name: 'Done for now' }).click()

    await page.getByRole('button', { name: 'Journal', exact: true }).click()
    await expect(page.locator('.journal-list button')).toHaveCount(1)
    await expect(page.locator('.journal-list button')).toContainText('Sad')
    await expect(page.locator('.journal-list button')).not.toContainText('Happy')
  })

  test('does not treat an older saved choice as capture of a failed revision', async ({ page }) => {
    await failSessionWriteAttempts(page, [2, 3])
    await holdTransactionCompletions(page)
    await openApp(page)
    await openArrival(page)
    await page.getByTestId('arrival-words').click()
    await page.getByRole('button', { name: 'Explore more specific words under Happy' }).click()
    await page.getByRole('button', { name: 'Continue with Happy' }).click()
    await expect(page.locator('.session-save-status')).toContainText('Saving your reflection')
    await expect.poll(() => putAttempts(page)).toBe(1)
    await expect.poll(() => page.evaluate(
      () => (window as InstrumentedWindow).__pendingSessionTransactions,
    )).toBe(1)

    await page.getByRole('button', { name: 'Back' }).click()
    await page.getByRole('button', { name: 'Back one level' }).click()
    await page.getByRole('button', { name: 'Explore more specific words under Sad' }).click()
    await page.getByRole('button', { name: 'Continue with Sad' }).click()
    await expect(page.locator('.session-save-status')).toContainText('Saving your reflection')
    await page.evaluate(() => (window as InstrumentedWindow).__releaseSessionTransactions())
    await expect.poll(() => putAttempts(page)).toBe(2)
    await expect(page.locator('.session-save-status')).toContainText('latest changes have not been saved yet')

    await page.getByRole('button', { name: 'Done for now' }).click()
    const errorScreen = page.getByTestId('reflection-save-error-screen')
    await expect(page.getByRole('heading', { name: 'This reflection was not saved' })).toBeVisible()
    await expect(errorScreen).toContainText('The local save did not finish')
    await expect(page.getByRole('button', { name: 'Continue without saving' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Finish without these details' })).toHaveCount(0)
  })
})
