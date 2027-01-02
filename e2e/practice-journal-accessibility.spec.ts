import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { openApp, openSettings, pressTab, suppressNotifications, tabTo } from './helpers'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }
import contrasts from '../src/i18n/practice-contrasts.json' with { type: 'json' }

test.use({ serviceWorkers: 'block' })

for (const peer of [true, false]) {
  test(`practice draft cannot return after clear: peer=${peer}`, async ({ page, context }) => {
    if (peer) await suppressNotifications(page)
    await openApp(page)
    await page.getByRole('button', { name: en.navigation.explore, exact: true }).click()
    await page.getByTestId('explore-practice').click()
    await page.getByRole('button', { name: en.granularity.none, exact: true }).click()
    await openSettings(page)
    const target = peer ? await context.newPage() : page
    if (peer) {
      await target.goto('./')
      await openSettings(target)
    }
    for (const name of [en.settingsScreen.privacy, en.privacyData.clear, en.privacyData.confirmAction]) {
      await target.getByRole('button', { name, exact: true }).click()
    }
    await expect(target.getByRole('status')).toHaveText(en.privacyData.clearSuccess)
    if (peer) {
      await page.goBack()
      await expect(page.getByTestId('storage-invalidated')).toBeVisible()
    } else {
      await page.goBack()
      await page.goBack()
      await expect(page.getByRole('progressbar')).toHaveAttribute('value', '1')
      await expect(page.getByRole('button', { pressed: true })).toHaveCount(0)
    }
  })
}

for (const language of ['en', 'ro'] as const) for (const theme of ['light', 'dark'] as const) {
  const copy = language === 'en' ? en : ro
  test(`practice resumes through Settings without saving answers (${language}/${theme})`, async ({ page }) => {
    const other = language === 'en' ? ro : en
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const progress = page.getByRole('progressbar')
    const word = page.locator('.guided-options button').first()
    await page.setViewportSize({ width: 320, height: 568 })
    await openApp(page, { language, theme })
    await button(copy.navigation.explore).tap()
    await page.getByTestId('explore-practice').tap()
    await button(copy.granularity.notSure).tap()
    await button(copy.granularity.continue).tap()
    await word.tap()
    await button(copy.navigation.settings).tap()
    await button(copy.navigation.back).tap()
    await expect(progress).toHaveAttribute('value', '2')
    await expect(word).toHaveAttribute('aria-pressed', 'true')
    await button(copy.navigation.settings).tap()
    await button(language === 'en' ? 'RO' : 'EN').tap()
    await button(other.settingsScreen.privacy).tap()
    const [download] = await Promise.all([page.waitForEvent('download'), button(other.privacyData.export).tap()])
    const data = JSON.parse(await readFile(await download.path(), 'utf8'))
    expect(data).toMatchObject({ sessions: [], chainEntries: [] })
    expect(Object.keys(data).sort()).toEqual(['chainEntries', 'exportedAt', 'preferences', 'schemaVersion', 'sessions'])
    await button(other.navigation.back).tap()
    await page.goBack()
    await expect(progress).toHaveAttribute('value', '2')
    await expect(page.getByRole('heading', { name: other.granularity.prompt })).toBeFocused()
    await expect(word).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('status')).toHaveText(other.granularity.feedbackSelected.replace('{emotion}', await word.innerText()))
    await button(other.granularity.previous).press('Enter')
    await expect(button(other.granularity.notSure)).toHaveAttribute('aria-pressed', 'true')
    await button(other.granularity.continue).tap()
    await button(other.granularity.continue).tap()
    await expect(progress).toHaveAttribute('value', '3')
    await expect(button(other.granularity.continue)).toBeDisabled()
  })

  test(`revisiting practice preserves answers and progress (${language}/${theme})`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await openApp(page, { language, theme })
    const t = copy.granularity
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await button(copy.navigation.explore).tap()
    await page.getByTestId('explore-practice').tap()
    const previous = button(language === 'en' ? 'Previous step' : 'Pasul anterior')
    const next = button(t.continue)
    const prompt = page.getByRole('heading', { name: t.prompt })
    const word = page.locator('.guided-options button').first()
    const check = async (step: number, feedback: string) => {
      await expect(prompt).toBeFocused()
      await expect(prompt).toBeInViewport()
      await expect(page.getByRole('progressbar')).toHaveAttribute('value', String(step))
      await expect(page.getByRole('status')).toHaveText(feedback)
      await expect(page.getByRole('button', { pressed: true })).toHaveCount(feedback ? 1 : 0)
    }
    await check(1, '')
    await expect(previous).toHaveCount(0)
    await word.tap()
    const label = await word.innerText()
    await next.tap()
    await check(2, '')
    await button(t.notSure).tap()
    await next.tap()
    await check(3, '')
    await expect(next).toBeDisabled()
    await previous.tap()
    await check(2, t.feedbackNotSure)
    await button(t.none).tap()
    await tabTo(previous)
    await expect(previous).toBeInViewport({ ratio: 1 })
    await page.keyboard.press('Enter')
    await check(1, t.feedbackSelected.replace('{emotion}', label))
    await expect(word).toHaveAttribute('aria-pressed', 'true')
    await next.tap()
    await check(2, t.feedbackNone)
    await next.tap()
    await check(3, '')
    await expect(next).toBeDisabled()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
    await button(copy.navigation.back).click()
    await page.getByTestId('explore-practice').click()
    await check(1, '')
  })

  test(`vocabulary comparison allows changing words and continuing unsure (${language}/${theme})`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await openApp(page, { language, theme })
    await page.getByRole('button', { name: copy.navigation.explore, exact: true }).click()
    await page.getByTestId('explore-practice').click()
    const practice = page.getByTestId('granularity-screen')
    const t = copy.granularity
    const contrast = contrasts[language]['anxiety-scale']
    const next = practice.getByRole('button', { name: t.continue, exact: true })
    const feedback = practice.getByRole('status')
    const expectFeedbackAboveAction = async () => {
      await expect(feedback).toBeInViewport({ ratio: 1 })
      await expect(next).toBeInViewport({ ratio: 1 })
      await expect.poll(async () => {
        const message = (await feedback.boundingBox())!
        return (await next.boundingBox())!.y - (message.y + message.height)
      }).toBeGreaterThanOrEqual(0)
    }
    const options = practice.locator('.guided-options button')
    await expect(options).toHaveCount(5)
    await expect.poll(() => options.evaluateAll(nodes => nodes.filter(el => {
      const box = el.getBoundingClientRect()
      return box.height >= 48 && [box.top + 1, box.bottom - 1].every(y =>
        el.contains(document.elementFromPoint(box.x + box.width / 2, y)))
    }).length)).toBe(5)
    const summary = practice.locator('summary')
    await expect(summary).toHaveText(language === 'en' ? 'Differences and example' : 'Diferențe și exemplu')
    await expect(practice.getByText(contrast.meaning)).toBeHidden()
    await summary.tap()
    await expect(feedback).toBeEmpty()
    const none = practice.getByRole('button', { name: language === 'en' ? 'None of these' : 'Niciunul dintre acestea', exact: true })
    await expect(none).toBeEnabled()
    await expect(practice.getByText(contrast.meaning)).toBeVisible()
    await expect(practice.getByText(contrast.example)).toBeVisible()
    await expect(next).toBeDisabled()
    await summary.tap()
    for (const option of [options.nth(0), options.nth(1)]) {
      const word = (await option.innerText()).trim()
      await option.click()
      await expect(option).toHaveAttribute('aria-pressed', 'true')
      await expect(feedback).toHaveText(t.feedbackSelected.replace('{emotion}', word))
      await expectFeedbackAboveAction()
    }
    await expect(options.first()).toHaveAttribute('aria-pressed', 'false')
    await none.tap()
    await expect(feedback).toHaveText(t.feedbackNone)
    await expect(none).toHaveAttribute('aria-pressed', 'true')
    await expect(options.nth(1)).toHaveAttribute('aria-pressed', 'false')
    await expect(next).toBeEnabled()
    await practice.getByRole('button', { name: t.notSure }).click()
    await expect(none).toHaveAttribute('aria-pressed', 'false')
    await expect(feedback).toHaveText(t.feedbackNotSure)
    await expectFeedbackAboveAction()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
    await next.click()
    await expect(practice.getByRole('progressbar')).toHaveAttribute('value', '2')
    await expect(feedback).toBeEmpty()
    await expect(practice.getByRole('button', { pressed: true })).toHaveCount(0)
    await expect(next).toBeDisabled()
  })

  test(`vocabulary prompts, completion and restart retain keyboard focus (${language}/${theme})`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await openApp(page, { language, theme })
    await tabTo(page.getByRole('button', { name: copy.navigation.explore, exact: true }))
    await page.keyboard.press('Enter')
    await tabTo(page.getByTestId('explore-practice'))
    await page.keyboard.press('Enter')
    const prompt = page.getByRole('heading', { name: copy.granularity.prompt })
    const steps = Object.values(contrasts[language])
    const total = steps.length
    expect(total).toBe(5)
    const expectStep = async (step: number) => {
      const label = copy.granularity.progress.replace('{current}', String(step)).replace('{total}', String(total))
      await expect(prompt).toBeFocused()
      await expect(prompt).toBeInViewport()
      await expect(prompt).toHaveAccessibleDescription(label)
      const summary = page.locator('#granularity-body summary')
      await expect(page.getByText(steps[step - 1].meaning)).toBeHidden()
      await pressTab(page)
      await expect(summary).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(page.getByText(steps[step - 1].meaning)).toBeVisible()
      await expect(page.getByText(steps[step - 1].example)).toBeVisible()
      await page.keyboard.press('Space')
      await expect(page.getByText(steps[step - 1].example)).toBeHidden()
      const bar = page.getByRole('progressbar', { name: label })
      await expect(bar).toHaveAttribute('value', String(step))
      await expect(bar).toHaveAttribute('max', String(total))
    }
    for (let step = 1; step <= total; step += 1) {
      await expectStep(step)
      const none = page.getByRole('button', { name: copy.granularity.none, exact: true })
      await tabTo(none)
      const uncovered = () => page.evaluate(() => {
        const el = document.activeElement!
        const rect = el.getBoundingClientRect()
        return el.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2))
      })
      await expect.poll(uncovered).toBe(true)
      await page.keyboard.press('Space')
      await expect(page.getByRole('status')).toHaveText(copy.granularity.feedbackNone)
      await pressTab(page)
      await expect(page.getByRole('button', { name: copy.granularity.notSure })).toBeFocused()
      await expect.poll(uncovered).toBe(true)
      await pressTab(page)
      if (step > 1) {
        await expect(page.getByRole('button', { name: copy.granularity.previous })).toBeFocused()
        await expect.poll(uncovered).toBe(true)
        await pressTab(page)
      }
      const action = page.getByRole('button', { name: step === total ? copy.granularity.finish : copy.granularity.continue, exact: true })
      await expect(action).toBeFocused()
      await expect(action).toBeInViewport()
      await page.keyboard.press('Enter')
    }
    await expect(page.getByRole('heading', { name: copy.granularity.completedTitle })).toBeFocused()
    await openSettings(page)
    await page.getByRole('button', { name: copy.navigation.back, exact: true }).click()
    await expect(page.getByRole('heading', { name: copy.granularity.completedTitle })).toBeFocused()
    await pressTab(page)
    await expect(page.getByRole('button', { name: copy.granularity.restart })).toBeFocused()
    await page.keyboard.press('Enter')
    await expectStep(1)
    await expect(page.getByRole('status')).toBeEmpty()
    await expect(page.getByRole('button', { pressed: true })).toHaveCount(0)
    await pressTab(page)
    await expect(page.locator('.guided-options button').first()).toBeFocused()
  })

  test(`similar Journal entries expose their visible dates and open the selected record (${language}/${theme})`, async ({ page }) => {
    await openApp(page, { language, theme })
    // Stop the app before seeding two otherwise indistinguishable records.
    await page.goto('manifest.webmanifest')
    await page.evaluate(() => new Promise<void>((resolve, reject) => {
      const request = indexedDB.open('emot-id-sessions')
      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        const db = request.result
        const tx = db.transaction('sessions', 'readwrite')
        for (const [id, timestamp] of [['older', Date.parse('2026-07-23T10:00:00Z')], ['newer', Date.parse('2026-07-24T10:00:00Z')]] as const) {
          tx.objectStore('sessions').put({ id, timestamp, modelId: 'quick-check-in', entryRoute: 'quick', selections: [],
            results: [{ id: 'anxiety', label: { en: 'anxiety', ro: 'anxietate' }, color: '#176b60' }], crisisTier: 'none' }, id)
        }
        tx.oncomplete = () => { db.close(); resolve() }
        tx.onabort = () => { db.close(); reject(tx.error) }
      }
    }))
    await page.goto('./')
    await tabTo(page.getByRole('button', { name: copy.navigation.journal, exact: true }))
    await page.keyboard.press('Enter')
    const entries = page.locator('.journal-list button')
    await expect(entries).toHaveCount(2)
    for (let index = 0; index < 2; index += 1) {
      const entry = entries.nth(index)
      const date = await entry.locator('small').first().innerText()
      await expect(entry).toHaveAccessibleName(new RegExp(date.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
    }
    const older = entries.nth(1)
    await tabTo(older)
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('session-detail-screen')).toBeVisible()
    await expect(page.locator('.screen-lede')).toContainText('23')
  })
}
