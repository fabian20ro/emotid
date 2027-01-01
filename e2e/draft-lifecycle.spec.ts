import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { expectAccessibleTextContrast } from './contrast'
import { completeQuick, openApp, openArrival, pressTab, recordCounts, suppressNotifications, tabTo } from './helpers'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }

async function holdWriteAcknowledgment(page: Page, store = 'entries', outcome: 'complete' | 'abort' = 'complete') {
  await page.evaluate(({ store, outcome }) => {
    const original = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (value, key) {
      const request = original.call(this, value, key)
      if (this.name === store) {
        IDBObjectStore.prototype.put = original
        const tx = this.transaction
        const eventName = outcome === 'abort' ? 'onabort' : 'oncomplete'
        const handler = tx[eventName]
        tx[eventName] = (event) => {
          Object.assign(window, { releaseWrite: () => handler?.call(tx, event) })
        }
        if (outcome === 'abort') queueMicrotask(() => tx.abort())
      }
      return request
    }
  }, { store, outcome })
}

async function releaseWrite(page: Page) {
  await page.evaluate(() => {
    const pending = window as unknown as { releaseWrite?: () => void }
    pending.releaseWrite!()
    delete pending.releaseWrite
  })
}

for (const notifications of [true, false]) {
  test(`peer edit survives a failed local update: notifications=${notifications}`, async ({ page, context }) => {
    if (!notifications) await suppressNotifications(page)
    await openApp(page)
    await completeQuick(page)
    await expect(page.getByTestId('session-save-status')).toHaveClass(/is-saved/)
    const peer = await context.newPage()
    await peer.goto('./')
    await expect(peer.getByTestId('today-screen')).toBeVisible()
    await holdWriteAcknowledgment(page, 'sessions', 'abort')
    await page.getByRole('button', { name: en.reflectionScreen.yes, exact: true }).click()
    await page.waitForFunction(() => 'releaseWrite' in window)
    // Simulate another writer of the same ID; the journal has no edit button.
    await peer.evaluate(() => new Promise<void>((resolve, reject) => {
      const request = indexedDB.open('emot-id-sessions')
      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        const db = request.result
        const tx = db.transaction(['sessions', '_lifecycle'], 'readwrite')
        const meta = tx.objectStore('_lifecycle')
        const latest = meta.get('lastEdit')
        const cursor = tx.objectStore('sessions').openCursor()
        cursor.onsuccess = () => {
          const row = cursor.result!
          row.update({ ...row.value, reflectionAnswer: 'no', categoricalNo: true, explicitFit: true })
          meta.put({ revision: latest.result.revision + 1, key: row.key }, 'lastEdit')
        }
        tx.oncomplete = () => {
          db.close()
          const channel = new BroadcastChannel('emot-id-storage-lifecycle')
          channel.postMessage('edited')
          channel.close()
          resolve()
        }
        tx.onabort = () => reject(tx.error)
      }
    }))
    await page.goBack()
    await page.getByRole('button', { name: en.navigation.journal, exact: true }).click()
    const row = page.locator('.journal-list button')
    await expect(row).toContainText('anxiety')
    await releaseWrite(page)
    await expect(row).toContainText(en.journalScreen.relationship.rejected)
    expect(await recordCounts(peer)).toEqual([1, 0])
  })
}

async function openExercise(page: Page, language: 'en' | 'ro' = 'en', theme: 'light' | 'dark' = 'light') {
  const copy = language === 'en' ? en : ro
  await openApp(page, { language, theme })
  await page.getByRole('button', { name: copy.navigation.journal, exact: true }).click()
  await page.getByRole('button', { name: copy.journalScreen.unpack }).click()
}

for (const language of ['en', 'ro'] as const) for (const theme of ['light', 'dark'] as const) {
  for (const destination of ['list', 'journal'] as const) {
    test(`exercise failure after leaving for ${destination}: ${language} ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 568 })
      const copy = language === 'en' ? en : ro
      const t = copy.chainAnalysis
      const button = (name: string) => page.getByRole('button', { name, exact: true })
      const field = page.locator('#chain-situation')
      const resume = button(t.resumeEntry)
      await openExercise(page, language, theme)
      if (destination === 'list') {
        await field.fill('First')
        await button(t.save).click()
        await button(t.readEntries).click()
        await button(t.newEntry).click()
      }
      await field.fill('Private draft')
      await page.locator('#chain-noticed').fill('Private observation')
      await holdWriteAcknowledgment(page, 'entries', 'abort')
      await button(t.save).click()
      await page.waitForFunction(() => 'releaseWrite' in window)
      await button(destination === 'list' ? t.readEntries : copy.navigation.back).click()
      await resume.focus()
      await releaseWrite(page)
      const alert = page.getByRole('alert')
      await expect(alert).toHaveText(t.saveError)
      await expect(resume).toBeFocused()
      if (destination === 'list') await button(copy.navigation.back).click()
      await expect(page.getByTestId('journal-screen')).toBeVisible()
      await expect(alert).toHaveText(t.saveError)
      await expect(alert).toBeInViewport()
      await expect(page.locator('body')).not.toContainText(/Private draft|Private observation/)
      expect(await recordCounts(page)).toEqual([0, destination === 'list' ? 1 : 0])
      if (destination === 'list') {
        await button(copy.navigation.settings).click()
        await button(copy.settingsScreen.privacy).click()
        const download = page.waitForEvent('download')
        await button(copy.privacyData.export).click()
        const data = await readFile(await (await download).path(), 'utf8')
        expect(data).not.toMatch(/Private draft|Private observation/)
        expect(JSON.parse(data).chainEntries).toMatchObject([{ situation: 'First' }])
        await button(copy.navigation.back).click()
        await expect(page.getByTestId('settings-screen')).toBeVisible()
        await button(copy.navigation.back).click()
        await expect(alert).toHaveText(t.saveError)
      }
      await resume.press('Enter')
      await expect(alert).toHaveText(t.saveError)
      await expect(field).toHaveValue('Private draft')
      await expect(page.locator('#chain-noticed')).toHaveValue('Private observation')
      await button(t.save).click()
      await button(t.done).click()
      await expect(page.getByTestId('journal-screen')).toBeVisible()
      await expect(alert).toHaveCount(0)
      await expect(resume).toHaveCount(0)
      expect(await recordCounts(page)).toEqual([0, destination === 'list' ? 2 : 1])
    })
  }

  for (const mode of ['keyboard', 'touch'] as const) {
    test(`shared exercise error and recovery: ${mode} ${language} ${theme}`, async ({ page }) => {
      const copy = language === 'en' ? en : ro
      const t = copy.chainAnalysis
      await page.setViewportSize({ width: 320, height: 568 })
      await openExercise(page, language, theme)
      const field = (name: string) => page.getByRole('textbox', { name, exact: true })
      const save = page.getByRole('button', { name: t.save, exact: true })
      const optional = field(mode === 'touch' ? t.outcome : t.response)
      const target = field(mode === 'touch' ? t.noticed : t.situation)
      const alert = page.locator('.chain-form').getByRole('alert')
      if (mode === 'touch') await optional.tap()
      else await tabTo(optional)
      await optional.fill('Pause')
      await expect(alert).toHaveCount(0)
      if (mode === 'touch') await target.tap()
      else await pressTab(page)
      await expect(mode === 'touch' ? target : field(t.outcome)).toBeFocused()
      await expect(alert).toHaveText(t.emptyError)
      await expectAccessibleTextContrast(page, 'Exercise validation')
      for (const name of [t.situation, t.noticed]) {
        await expect(field(name)).toHaveAccessibleDescription(t.emptyError)
      }
      for (const name of [t.response, t.outcome]) {
        await expect(field(name)).toHaveAccessibleDescription(t.optional)
        await expect(field(name)).not.toHaveAttribute('aria-invalid', 'true')
      }
      await expect(save).toBeDisabled()
      expect(await recordCounts(page)).toEqual([0, 0])
      if (mode === 'keyboard') await tabTo(target)
      await target.fill('Warmth')
      await expect(alert).toHaveCount(0)
      await expect(target).toHaveAccessibleDescription(t.prompt)
      await expect(optional).toHaveValue('Pause')
      if (mode === 'touch') await save.tap()
      else {
        await tabTo(save)
        await page.keyboard.press('Enter')
      }
      await expect(page.getByRole('heading', { name: t.savedTitle, exact: true })).toBeVisible()
      expect(await recordCounts(page)).toEqual([0, 1])
      await page.reload()
      for (const name of [copy.navigation.journal, copy.journalScreen.openExercises]) {
        await page.getByRole('button', { name }).click()
      }
      await page.locator('.guided-recent-list button').click()
      const detail = page.getByTestId('chain-entry-detail')
      await expect(detail.locator('dt')).toHaveText(mode === 'touch' ? [t.noticed, t.outcome] : [t.situation, t.response])
      await expect(detail.locator('dd')).toHaveText(['Warmth', 'Pause'])
    })
  }

  test(`exercise optional descriptions: ${language} ${theme}`, async ({ page }) => {
    const t = (language === 'en' ? en : ro).chainAnalysis
    await openExercise(page, language, theme)
    for (const name of [t.situation, t.noticed, t.response, t.outcome]) {
      const field = page.getByRole('textbox', { name, exact: true })
      await expect(field).toHaveAccessibleDescription(name === t.situation || name === t.noticed ? t.prompt : t.optional)
      await expect(field).toHaveJSProperty('required', false)
    }
    const situation = page.locator('#chain-situation')
    await situation.fill('   ')
    const alert = page.locator('.chain-form').getByRole('alert')
    await expect(alert).toHaveCount(0)
    await pressTab(page)
    await expect(alert).toBeVisible()
    await expect(situation).toHaveAccessibleDescription(t.emptyError)
    await expect(page.getByRole('button', { name: t.save, exact: true })).toBeDisabled()
    await page.locator('#chain-noticed').fill('Warmth')
    await expect(alert).toHaveCount(0)
    await expect(situation).not.toHaveAttribute('aria-invalid', 'true')
  })

  test(`observation alone survives reload, private list and full export: ${language} ${theme}`, async ({ page }) => {
    const copy = language === 'en' ? en : ro
    const t = copy.chainAnalysis
    const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
    const note = 'Încă simt căldură și liniște în piept. ĂÂÎȘȚ'
    await page.setViewportSize({ width: 320, height: 568 })
    await openApp(page, { language, theme, saveSessions: false })
    await click(copy.navigation.journal)
    await click(copy.journalScreen.unpack)
    await page.locator('#chain-noticed').fill('  ' + note + '  ')
    await click(copy.navigation.settings)
    await click(copy.navigation.back)
    await expect(page.locator('#chain-noticed')).toHaveValue('  ' + note + '  ')
    await expect(page.getByRole('button', { name: t.save, exact: true })).toBeEnabled()
    expect(await recordCounts(page)).toEqual([0, 0])
    await click(t.save)
    await expect(page.getByRole('heading', { name: t.savedTitle, exact: true })).toBeVisible()
    expect(await recordCounts(page)).toEqual([0, 1])
    await page.reload()
    await click(copy.navigation.journal)
    const preview = page.getByRole('button', { name: copy.journalScreen.openExercises })
    await expect(preview).not.toContainText(note)
    await preview.click()
    const row = page.locator('.guided-recent-list button')
    await expect(row).toContainText(t.readEntry)
    await expect(row).not.toContainText(note)
    await row.tap()
    const detail = page.getByTestId('chain-entry-detail')
    await expect(page.locator('#screen-title')).toHaveText(t.detailTitle)
    await expect(detail.locator('dt')).toHaveText([t.noticed])
    await expect(detail.locator('dd')).toHaveText([note])
    await click(copy.navigation.back)
    await expect(row).toBeFocused()
    await click(copy.navigation.settings)
    await click(copy.settingsScreen.privacy)
    const [download] = await Promise.all([page.waitForEvent('download'), click(copy.privacyData.export)])
    const data = JSON.parse(await readFile(await download.path(), 'utf8'))
    expect(data.schemaVersion).toBe(3)
    expect(data.sessions).toEqual([])
    expect(data.chainEntries).toEqual([{ id: expect.any(String), timestamp: expect.any(Number),
      version: 2, situation: '', noticed: note, response: '', outcome: '' }])
  })

  test(`exercise delayed failure restores only lost focus: ${language} ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    const copy = language === 'en' ? en : ro
    const t = copy.chainAnalysis
    await openExercise(page, language, theme)
    const save = page.getByRole('button', { name: t.save, exact: true })
    const back = page.getByRole('button', { name: copy.navigation.back, exact: true })
    const field = page.locator('#chain-situation')
    await field.fill('Keep this draft')
    for (const moved of [true, false]) {
      await holdWriteAcknowledgment(page, 'entries', 'abort')
      await save.press('Enter')
      await page.waitForFunction(() => 'releaseWrite' in window)
      await expect(field).toBeDisabled()
      if (moved) await back.focus()
      await releaseWrite(page)
      await expect(page.locator('.chain-form').getByRole('alert')).toHaveText(t.saveError)
      await expect(field).toHaveValue('Keep this draft')
      await expect(moved ? back : save).toBeFocused()
    }
    await expect(save).toBeInViewport({ ratio: 1 })
    await page.keyboard.press('Enter')
    await expect(page.getByRole('heading', { name: t.savedTitle, exact: true })).toBeFocused()
    expect(await recordCounts(page)).toEqual([0, 1])
  })

  test(`exercise keyboard success and draft disclosure: ${language} ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    const t = (language === 'en' ? en : ro).chainAnalysis
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await openExercise(page, language, theme)
    const form = page.locator('#chain-situation')
    await form.fill('First')
    await tabTo(button(t.save))
    await page.keyboard.press('Enter')
    const saved = page.getByRole('heading', { name: t.savedTitle, exact: true })
    await expect(saved).toBeFocused()
    await expect(saved).toBeInViewport({ ratio: 1 })
    await expect(saved).toHaveAccessibleDescription(t.saved)
    await expect.poll(() => saved.evaluate(heading => {
      const { x, y, width, height } = heading.getBoundingClientRect()
      return document.elementFromPoint(x + width / 2, y + height / 2) === heading
    })).toBe(true)
    await pressTab(page)
    await expect(button(t.done)).toBeFocused()
    await button(t.readEntries).click()
    await button(t.newEntry).click()
    await form.fill('Unfinished')
    await button(t.readEntries).click()
    await button(t.clear).click()
    const dialog = page.getByRole('dialog')
    const notice = language === 'en' ? 'Your unsaved text will stay in the form.' : 'Textul nesalvat rămâne în formular.'
    await expect(dialog).toHaveAccessibleDescription(`${t.confirmBody} ${notice}`)
    await expect(dialog).not.toContainText('Unfinished')
    await button(t.cancel).click()
    await expect(button(t.clear)).toBeFocused()
    await button(t.clear).click()
    await button(t.confirmAction).click()
    await expect(dialog).toHaveCount(0)
    await button(t.resumeEntry).click()
    await expect(form).toHaveValue('Unfinished')
  })
}

for (const language of ['en', 'ro'] as const) for (const theme of ['light', 'dark'] as const) {
  for (const outcome of ['abort', 'complete'] as const) {
    test(`exercise collection deletion waits for ${outcome}: ${language} ${theme}`, async ({ page }) => {
      const t = (language === 'en' ? en : ro).chainAnalysis
      const button = (name: string) => page.getByRole('button', { name, exact: true })
      const field = page.locator('#chain-situation')
      const clear = button(t.clear)
      await openExercise(page, language, theme)
      await field.fill('First record')
      await button(t.save).click()
      await button(t.readEntries).click()
      await button(t.newEntry).click()
      await field.fill('Pending record')
      await page.locator('#chain-noticed').fill('Keep this observation')
      await holdWriteAcknowledgment(page, 'entries', outcome)
      await button(t.save).click()
      await page.waitForFunction(() => 'releaseWrite' in window)
      await expect(clear).toBeDisabled()
      await button(t.readEntries).click()
      await expect(clear).toBeDisabled()
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await releaseWrite(page)
      await expect(clear).toBeEnabled()
      const failed = outcome === 'abort'
      if (failed) await expect(page.getByRole('alert')).toHaveText(t.saveError)
      expect(await recordCounts(page)).toEqual([0, failed ? 1 : 2])
      await clear.click()
      const dialog = page.getByRole('dialog')
      await expect(dialog).toHaveAccessibleDescription(failed ? t.confirmBody + ' ' + t.draftStays : t.confirmBody)
      await expect(button(t.cancel)).toBeFocused()
      await button(t.cancel).click()
      await expect(clear).toBeFocused()
      await clear.click()
      await button(t.confirmAction).click()
      await expect(dialog).toHaveCount(0)
      expect(await recordCounts(page)).toEqual([0, 0])
      await button(failed ? t.resumeEntry : t.newEntry).click()
      await expect(field).toBeEnabled()
      if (failed) {
        await expect(page.getByRole('alert')).toHaveText(t.saveError)
        await expect(field).toHaveValue('Pending record')
        await expect(page.locator('#chain-noticed')).toHaveValue('Keep this observation')
        await button(t.save).click()
        await expect(page.locator('.guided-success h2')).toHaveText(t.savedTitle)
        expect(await recordCounts(page)).toEqual([0, 1])
      } else {
        await expect(field).toHaveValue('')
        await expect(page.getByRole('alert')).toHaveCount(0)
      }
    })
  }
}

test('exercise pending state survives Journal navigation and saves only once', async ({ page }) => {
  await openExercise(page)
  await page.locator('#chain-situation').fill('Pending across navigation')
  await holdWriteAcknowledgment(page)
  await page.getByRole('button', { name: 'Save reflection', exact: true }).click()
  await page.waitForFunction(() => 'releaseWrite' in window)
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await page.getByRole('button', { name: en.chainAnalysis.resumeEntry }).click()
  await expect(page.locator('#chain-situation')).toHaveValue('Pending across navigation')
  await expect(page.locator('#chain-situation')).toBeDisabled()
  await releaseWrite(page)
  await expect(page.getByRole('heading', { name: 'Saved', exact: true })).toBeVisible()
  await expect(page.locator('.guided-recent-list button')).toHaveCount(1)
})

test('failed exercise retains editable text across navigation and retry', async ({ page }) => {
  await openExercise(page)
  await page.locator('#chain-situation').fill('Retry this text')
  await page.evaluate(() => {
    const original = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (value, key) {
      if (this.name === 'entries') {
        IDBObjectStore.prototype.put = original
        throw new DOMException('Synthetic failure', 'QuotaExceededError')
      }
      return original.call(this, value, key)
    }
  })
  await page.getByRole('button', { name: 'Save reflection', exact: true }).click()
  await expect(page.getByRole('alert')).toBeVisible()
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await page.getByRole('button', { name: en.chainAnalysis.resumeEntry }).click()
  await expect(page.locator('#chain-situation')).toHaveValue('Retry this text')
  await expect(page.locator('#chain-situation')).toBeEnabled()
  await page.getByRole('button', { name: 'Save reflection', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Saved', exact: true })).toBeVisible()
})

test('exercise-only erasure invalidates an already saved confirmation', async ({ page }) => {
  await openExercise(page)
  await page.locator('#chain-situation').fill('Erase this record')
  await page.getByRole('button', { name: 'Save reflection', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Saved', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Delete journal exercises', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete exercises', exact: true }).click()
  await expect(page.locator('#chain-situation')).toHaveValue('')
  await expect(page.getByRole('heading', { name: 'Saved', exact: true })).toHaveCount(0)
})

test('rejected reflection cannot reenter hidden exploration through Forward', async ({ page }) => {
  await openApp(page)
  await completeQuick(page, 'anxiety')
  await page.getByRole('button', { name: 'Explore further' }).click()
  await page.getByRole('button', { name: 'Try one small step' }).click()
  await page.goBack()
  await expect(page.getByTestId('reflection-exploration-screen')).toBeVisible()
  await page.goBack()
  await page.getByRole('button', { name: en.reflectionScreen.no, exact: true }).click()
  await page.evaluate(() => new Promise<void>((resolve) => {
    window.addEventListener('popstate', () => resolve(), { once: true })
    window.history.forward()
  }))
  await expect.poll(() => page.evaluate(() => {
    const state = window.history.state.emotIdNavigation
    return state?.stack?.at(-1)?.view ?? 'result'
  })).toBe('result')
  await page.getByRole('button', { name: 'Yes', exact: true }).click()
  await expect(page.getByTestId('reflection-screen')).toBeVisible()
  await expect(page.getByTestId('reflection-exploration-screen')).toHaveCount(0)
})

for (const language of ['en', 'ro'] as const) for (const theme of ['light', 'dark'] as const) {
  test(`pending step matches the reopened journal: ${language} ${theme}`, async ({ page }) => {
    const copy = language === 'en' ? en : ro
    const t = copy.reflectionScreen
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await openApp(page, { language, theme })
    await completeQuick(page)
    await expect(page.getByTestId('session-save-status')).toHaveClass(/is-saved/)
    for (const name of [t.exploreMore, t.nextStep, t.stepPause]) await button(name).click()
    await holdWriteAcknowledgment(page, 'sessions')
    await button(t.keepStep).click()
    await page.waitForFunction(() => 'releaseWrite' in window)
    await button(t.stepWrite).press('Enter')
    await expect(button(t.stepPause)).toHaveAttribute('aria-pressed', 'true')
    await expect(button(t.stepWrite)).toBeDisabled()
    await releaseWrite(page)
    await expect(page.getByTestId('today-screen')).toBeVisible()
    await page.reload()
    await button(copy.navigation.journal).click()
    await page.locator('.journal-list button').click()
    const detail = page.getByTestId('session-detail-screen')
    await expect(detail).toContainText(t.stepPause)
    await expect(detail).not.toContainText(t.stepWrite)
  })
}

test('browser Back leaves a failed optional save without losing the choices', async ({ page }) => {
  await openApp(page)
  await completeQuick(page, 'anxiety')
  await expect(page.getByTestId('session-save-status')).toHaveClass(/is-saved/)
  await page.getByRole('button', { name: 'Explore further' }).click()
  await page.getByRole('button', { name: 'Try one small step' }).click()
  const choice = page.getByRole('button', { name: en.reflectionScreen.stepWrite, exact: true })
  await choice.click()
  await page.evaluate(() => {
    const original = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (value, key) {
      if (this.name === 'sessions') {
        IDBObjectStore.prototype.put = original
        throw new DOMException('Synthetic failure', 'QuotaExceededError')
      }
      return original.call(this, value, key)
    }
  })
  await page.getByRole('button', { name: 'Keep this step' }).click()
  await expect(page.getByTestId('reflection-save-error-screen')).toBeVisible()
  await page.goBack()
  await expect(page.getByTestId('reflection-exploration-screen')).toBeVisible()
  const need = page.getByRole('group', { name: en.reflectionScreen.needPrompt }).getByRole('button').first()
  const selectedNeed = await need.textContent()
  await need.click()
  await page.getByRole('button', { name: en.reflectionScreen.reviewStep }).click()
  await expect(choice).toHaveAttribute('aria-pressed', 'true')
  await expect(choice).toBeEnabled()
  await page.getByRole('button', { name: en.reflectionScreen.keepStep }).click()
  await expect(page.getByTestId('today-screen')).toBeVisible()
  await page.getByRole('button', { name: 'Journal', exact: true }).click()
  await page.locator('.journal-list button').click()
  await expect(page.getByTestId('session-detail-screen')).toContainText(selectedNeed!)
})

test('a delayed finalization cannot close a newer same-session revision', async ({ page }) => {
  await openApp(page)
  await openArrival(page)
  await page.getByTestId('arrival-body').click()
  await page.getByRole('button', { name: 'Chest', exact: true }).click()
  await page.getByRole('button', { name: 'Warmth', exact: true }).click()
  await page.getByRole('button', { name: /moderate/i }).click()
  await page.locator('.route-action button').click()
  await expect(page.getByTestId('session-save-status')).toHaveClass(/is-saved/)
  await holdWriteAcknowledgment(page, 'sessions')
  await page.getByRole('button', { name: en.reflectionScreen.done }).click()
  await page.waitForFunction(() => 'releaseWrite' in window)
  await page.goBack()
  await page.getByRole('button', { name: 'Edit Chest', exact: true }).click()
  await page.getByRole('button', { name: 'Heaviness', exact: true }).click()
  await page.getByRole('button', { name: /strong/i }).click()
  await page.locator('.route-action button').click()
  await expect(page.getByRole('checkbox')).toHaveCount(2)
  await releaseWrite(page)
  await expect(page.getByTestId('session-save-status')).toHaveClass(/is-saved/)
  await expect(page.getByTestId('reflection-screen')).toBeVisible()
  await expect(page.getByRole('checkbox')).toHaveCount(2)
})

test('privacy clear discards the exercise draft and ignores its delayed acknowledgment', async ({ page }) => {
  await openExercise(page)
  await page.locator('#chain-situation').fill('Private erased draft')
  await holdWriteAcknowledgment(page)
  await page.getByRole('button', { name: en.chainAnalysis.save, exact: true }).click()
  await page.waitForFunction(() => 'releaseWrite' in window)
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: 'Privacy & data', exact: true }).click()
  await page.getByRole('button', { name: 'Delete all local data', exact: true }).click()
  await page.getByRole('button', { name: 'Delete everything', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('Local data was deleted')
  await releaseWrite(page)
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await page.getByRole('button', { name: 'Journal', exact: true }).click()
  await expect(page.getByTestId('journal-screen')).not.toContainText('Private erased draft')
  await page.getByRole('button', { name: 'Unpack a moment' }).click()
  await expect(page.locator('#chain-situation')).toHaveValue('')
  await expect(page.locator('#chain-situation')).toBeEnabled()
  await page.reload()
  await page.getByRole('button', { name: 'Journal', exact: true }).click()
  await expect(page.getByTestId('journal-screen')).not.toContainText('Private erased draft')
})
