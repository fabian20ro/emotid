import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import type { Session } from '../src/data/types'
import { openApp, openArrival, pressTab, recordCounts, tabTo } from './helpers'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }

test.describe('Body observation choices', () => {
  test.use({ viewport: { width: 320, height: 568 }, serviceWorkers: 'block' })
  for (const language of ['en', 'ro'] as const) for (const theme of ['light', 'dark'] as const) {
    const copy = language === 'en' ? en : ro
    const t = copy.bodyCompass
    const chest = language === 'en' ? 'Chest' : 'Piept'
    const pressure = language === 'en' ? 'Pressure' : 'Presiune'
    const mild = language === 'en' ? /^Mild/ : /^Ușoară/
    const variant = language + '/' + theme
    for (const width of [320, 393]) {
      test(`body label targets: touch, mouse and keyboard (${variant}, ${width})`, async ({ page }) => {
        await page.setViewportSize({ width, height: width === 320 ? 568 : 742 })
        await openApp(page, { language, theme })
        await openBodyCompass(page)
        const side = page.locator('.body-side-switch')
        const map = page.getByTestId('bodymap-root')
        const label = (id: string) => map.locator(`[data-region-label="${id}"]`)
        for (const back of [false, true]) {
          if (back) await side.getByRole('button', { name: copy.somatic.back, exact: true }).click()
          await expect(label(back ? 'upper-back' : 'chest')).toBeVisible()
          await map.evaluate(el => el.scrollIntoView({ block: 'center' }))
          const limbHits = await map.locator('svg').evaluate(svg => {
            const matrix = (svg as SVGSVGElement).getScreenCTM()!
            return [[49, 216], [151, 216], [42, 278], [158, 278]].map(([x, y]) => {
              const point = new DOMPoint(x, y).matrixTransform(matrix)
              return document.elementFromPoint(point.x, point.y)?.getAttribute('data-region')
            })
          })
          expect.soft(limbHits).toEqual(['arms', 'arms', 'hands-hit', 'hands-hit'])
          const issues = await map.locator('[data-region-label]').evaluateAll(groups => {
            const errors: string[] = []
            for (const group of groups) {
              const target = group.querySelector('rect')!.getBoundingClientRect()
              const canvas = group.closest('svg')!.getBoundingClientRect()
              const text = group.querySelector('text')!.getBoundingClientRect()
              if (target.height < 44 || target.width < 44 || target.left < canvas.left - 0.1 ||
                target.right > canvas.right + 0.1 || target.top < canvas.top || target.bottom > canvas.bottom ||
                text.left < canvas.left || text.right > canvas.right) errors.push(group.getAttribute('data-region-label')!)
            }
            return errors
          })
          expect.soft(issues).toEqual([])
          for (const [region, offset] of back
            ? [['upper-back', 0.25], ['lower-back', 0.25]] as const
            : [['chest', 0.75]] as const) {
            const target = label(region).locator('rect').first()
            const name = (await label(region).locator('text').textContent())!
            const hint = t.sensationHint.replace('{region}', name.toLowerCase())
            for (const mode of ['touch', 'mouse', 'keyboard']) {
              if (mode === 'keyboard') {
                const button = map.getByRole('button', { name, exact: true })
                await side.getByRole('button', { name: t.list, exact: true }).focus()
                await tabTo(button)
                await expect(button).toBeFocused()
                await expect(button.locator('.body-region-shape')).toHaveCSS('stroke-width', '3px')
                await page.keyboard.press(back ? 'Space' : 'Enter')
              } else {
                await target.evaluate(el => el.scrollIntoView({ block: 'center' }))
                const box = (await target.boundingBox())!
                const x = box.x + box.width / 2
                const y = box.y + box.height * (mode === 'touch' ? offset : 0.5)
                if (mode === 'touch') await page.touchscreen.tap(x, y)
                else await page.mouse.click(x, y)
              }
              await expect(page.locator('.screen-lede')).toHaveText(hint)
              await page.goBack()
              await expect(target).toBeVisible()
            }
          }
        }
        await side.getByRole('button', { name: copy.somatic.front, exact: true }).click()
        await label('chest').locator('text').tap()
        await page.getByRole('button', { name: pressure, exact: true }).click()
        await page.getByRole('button', { name: mild }).click()
        await side.getByRole('button', { name: copy.somatic.back, exact: true }).click()
        await side.getByRole('button', { name: t.list, exact: true }).click()
        await expect(page.getByRole('button', { name: chest, exact: true })).toHaveAttribute('aria-pressed', 'true')
      })
    }
    const tension = language === 'en' ? 'Tension' : 'Tensiune'
    const only = language === 'en' ? 'Just the sensations' : 'Doar senzațiile'
    const moderate = language === 'en' ? /^Moderate/ : /^Moderată/

    test(`body ties survive reversed input without rescoring history (${variant})`, async ({ page }) => {
      await openApp(page, { language, theme })
      const hands = language === 'en' ? 'Hands' : 'Mâini'
      const warmth = language === 'en' ? 'Warmth' : 'Căldură'
      const button = (name: string | RegExp) => page.getByRole('button', { name, exact: true })
      const legacy: Session = {
        id: 'legacy-body', timestamp: 1700000000000, entryRoute: 'body', modelId: 'somatic', crisisTier: 'none',
        selections: [
          { emotionId: 'chest', label: { en: 'Chest', ro: 'Piept' }, extras: { sensationType: 'warmth', intensity: 2 } },
          { emotionId: 'hands', label: { en: 'Hands', ro: 'Mâini' }, extras: { sensationType: 'tension', intensity: 2 } },
        ],
        results: [
          ['love', 'Love', 'Iubire'], ['anger', 'Anger', 'Furie'],
          ['pride', 'Pride', 'Mândrie'], ['tenderness', 'Tenderness', 'Tandrețe'],
        ].map(([id, en, ro]) => ({ id, label: { en, ro }, color: '#176b60' })),
      }
      await page.evaluate(row => new Promise<void>((resolve, reject) => {
        const request = indexedDB.open('emot-id-sessions')
        request.onerror = () => reject(request.error)
        request.onsuccess = () => {
          const db = request.result
          const tx = db.transaction('sessions', 'readwrite')
          tx.oncomplete = () => resolve()
          tx.onabort = () => reject(tx.error)
          tx.objectStore('sessions').put(row, row.id)
          db.close()
        }
      }), legacy)
      await page.reload()
      const signals = [[hands, tension], [chest, warmth]]
      for (const order of [signals, [...signals].reverse()]) {
        await openBodyCompass(page)
        await button(t.list).click()
        for (const [region, sensation] of order) {
          await button(region).click()
          await button(sensation).click()
          await button(moderate).click()
        }
        await button(t.continue).click()
        await expect(page.getByRole('checkbox')).toHaveCount(4)
        await expect(page.getByTestId('session-save-status')).toHaveText(copy.reflectionScreen.baseSaved)
        await button(copy.reflectionScreen.done).click()
      }
      await page.reload()
      await button(copy.navigation.journal).click()
      await expect(page.locator('.journal-list button')).toHaveCount(3)
      await button(copy.navigation.settings).click()
      await button(copy.settingsScreen.privacy).click()
      const download = page.waitForEvent('download')
      await button(copy.privacyData.export).click()
      const { sessions }: { sessions: Session[] } = JSON.parse(await readFile(await (await download).path(), 'utf8'))
      expect(sessions.find(s => s.id === legacy.id)).toEqual(legacy)
      const fresh = sessions.filter(s => s.id !== legacy.id)
      expect(fresh.map(s => s.selections.map(x => x.emotionId))).toEqual(expect.arrayContaining([
        ['hands', 'chest'], ['chest', 'hands'],
      ]))
      for (const session of fresh) {
        expect(session.results.map(r => r.id)).toEqual(['love', 'anger', 'frustration', 'pride'])
      }
    })

    test(`body shortcut cannot bypass support after edits (${variant})`, async ({ page }) => {
      await openApp(page, { language, theme })
      await openBodyCompass(page)
      const button = (name: string | RegExp) => page.getByRole('button', { name, exact: true })
      await button(t.list).click()
      await button(chest).click()
      await button(tension).click()
      await button(moderate).click()
      await expect(button(only)).toBeVisible()
      await button(t.edit + ' ' + chest).click()
      await button(language === 'en' ? 'Heaviness' : 'Greutate').click()
      await button(moderate).click()
      await expect(button(t.continue)).toBeVisible()
      await expect(button(only)).toHaveCount(0)
      await button(t.continue).click()
      await expect(page.locator('.crisis-message')).toHaveText(copy.crisis.tier1)
      await button(copy.navigation.back).click()
      await button(language === 'en' ? 'Throat' : 'Gât').click()
      await button(tension).click()
      await button(moderate).click()
      await expect(button(t.continue)).toBeVisible()
      await expect(button(only)).toHaveCount(0)
      await button(t.continue).click()
      await expect(page.locator('.crisis-message')).toHaveText(copy.crisis.tier2)
      const summary = page.getByText(copy.crisis.groundingTitle, { exact: true })
      const instructions = page.getByText(copy.crisis.groundingBody, { exact: true })
      await expect(instructions).toBeHidden()
      await summary.press('Enter')
      await expect(summary).toBeFocused()
      await expect(instructions).toBeVisible()
      await expect(instructions).toHaveText(language === 'en'
        ? /^You can skip any step .*stop .*5 things/
        : /^Poți să sari peste orice pas .*oprești .*5 lucruri/)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
      await summary.tap()
      await expect(instructions).toBeHidden()
    })

    test(`body step history preserves an unconfirmed choice (${variant})`, async ({ page }) => {
      await openApp(page, { language, theme })
      await openBodyCompass(page)
      const url = page.url()
      const button = (name: string) => page.getByRole('button', { name, exact: true })
      const heading = (name: string) => page.getByRole('heading', { name, exact: true })
      await button(chest).press('Enter')
      await button(pressure).click()
      await expect(heading(copy.somatic.pickIntensity)).toBeFocused()
      await page.goBack()
      await expect(heading(copy.somatic.pickSensation)).toBeFocused()
      await expect(button(pressure)).toHaveAttribute('aria-pressed', 'true')
      await expect(page.getByTestId('body-screen')).toContainText(chest.toLowerCase())
      await page.goForward()
      await expect(heading(copy.somatic.pickIntensity)).toBeFocused()
      await expect(page.locator('.body-draft-label')).toContainText(pressure)
      expect(page.url()).toBe(url)
      const stack = await page.evaluate(() => history.state.emotIdNavigation.stack)
      expect(stack.slice(-3)).toEqual([
        { name: 'check-in', route: 'body' },
        { name: 'check-in', route: 'body', bodyStep: 'sensation' },
        { name: 'check-in', route: 'body', bodyStep: 'intensity' },
      ])
      await page.locator('.screen-back').click()
      await expect(heading(copy.somatic.pickSensation)).toBeFocused()
      await expect(button(pressure)).toHaveAttribute('aria-pressed', 'true')
      const correction = language === 'en' ? 'Tension' : 'Tensiune'
      await button(correction).click()
      await page.getByRole('button', { name: mild }).click()
      await expect(page.getByTestId('body-signal-chest')).toBeFocused()
      await expect(page.getByTestId('body-signal-chest')).toContainText(correction)
      await page.goBack()
      await expect(page.getByTestId('arrival-screen')).toBeVisible()
    })

    test(`body step history drops abandoned and completed branches (${variant})`, async ({ page }) => {
      await openApp(page, { language, theme })
      await openBodyCompass(page)
      const button = (name: string) => page.getByRole('button', { name, exact: true })
      await button(chest).press('Enter')
      await button(pressure).click()
      await expect(page.locator('.body-draft-label')).toContainText(pressure)
      await page.goBack()
      await expect(button(pressure)).toBeVisible()
      await page.goBack()
      await expect(page.locator('.body-side-switch')).toBeFocused()
      await page.goBack()
      await expect(page.getByTestId('arrival-screen')).toBeVisible()
      await page.goForward()
      await expect(button(chest)).toBeVisible()
      await page.goForward()
      await expect(button(pressure)).toHaveAttribute('aria-pressed', 'true')
      await page.goForward()
      await expect(page.locator('.body-draft-label')).toContainText(pressure)
      await button(t.chooseAnother).click()
      await expect(page.locator('.body-side-switch')).toBeFocused()
      await page.goForward()
      await expect(button(chest)).toBeVisible()
      await button(chest).press('Enter')
      await expect(button(pressure)).toHaveAttribute('aria-pressed', 'false')
      await button(pressure).click()
      await page.getByRole('button', { name: mild }).click()
      const signal = page.getByTestId('body-signal-chest')
      await expect(signal).toBeFocused()
      await page.goForward()
      await expect(signal).toContainText(pressure)
      await signal.getByRole('button').first().click()
      await button(language === 'en' ? 'Tension' : 'Tensiune').click()
      await button(t.chooseAnother).click()
      await expect(signal).toContainText(pressure)
      await page.goBack()
      await expect(page.getByTestId('arrival-screen')).toBeVisible()
      await page.getByTestId('arrival-body').click()
      await expect(button(chest)).toBeVisible()
      await expect(signal).toHaveCount(0)
    })

    test(`map 503 leaves a keyboard path to the journal (${variant})`, async ({ page }) => {
      let requests = 0
      await page.route('**/BodyRegionMap*', route => {
        requests++
        return route.fulfill({ status: 503 })
      })
      await openApp(page, { language, theme, saveSessions: true })
      await openBodyCompass(page)
      const notice = page.getByTestId('body-screen').getByRole('status')
      await expect(notice).toContainText(language === 'en' ? 'map' : 'Harta')
      await expect(page.getByRole('group', { name: copy.somatic.bodySide })).toHaveCount(0)
      const button = (name: string) => page.getByRole('button', { name, exact: true })
      await button(chest).press('Enter')
      await button(pressure).press('Enter')
      await page.getByRole('button', { name: mild }).press('Enter')
      await expect(page.getByTestId('body-signal-chest')).toBeFocused()
      await button(t.continue).press('Enter')
      await button(t.keepObservation).press('Enter')
      await button(copy.reflectionScreen.done).press('Enter')
      await button(copy.navigation.journal).click()
      await page.locator('.journal-list button').click()
      await expect(page.getByTestId('session-detail-screen')).toContainText(pressure)
      expect(requests).toBe(1)
    })

    test(`edited body observation keeps both complete signals (${variant})`, async ({ page }) => {
      await openApp(page, { language, theme })
      await openBodyCompass(page)
      const button = (name: string) => page.getByRole('button', { name, exact: true })
      const stomach = language === 'en' ? 'Stomach / Gut' : 'Stomac / Intestine'
      const tension = language === 'en' ? 'Tension' : 'Tensiune'
      await button(chest).click()
      await button(tension).click()
      await page.getByRole('button', { name: mild }).click()
      await button(t.edit + ' ' + chest).click()
      await button(pressure).click()
      await page.getByRole('button', { name: mild }).click()
      await button(stomach).click()
      await button(language === 'en' ? 'Warmth' : 'Căldură').click()
      await page.getByRole('button', { name: /moderate|moderată/i }).click()
      await button(t.continue).click()
      await button(t.keepObservation).click()
      const result = page.getByTestId('reflection-screen')
      const signals = result.getByRole('listitem')
      await expect(signals).toHaveCount(2)
      await expect(signals.filter({ hasText: chest })).toContainText(language === 'en' ? 'Pressure · Mild' : 'Presiune · Ușoară')
      await expect(signals.filter({ hasText: stomach })).toContainText(language === 'en' ? 'Warmth · Moderate' : 'Căldură · Moderată')
      await expect(result).not.toContainText(tension)
      expect(await result.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
      const observed = await signals.allTextContents()
      await button(copy.reflectionScreen.done).click()
      await expect(page.getByTestId('today-screen')).toBeVisible()
      await page.reload()
      await button(copy.navigation.journal).click()
      await page.locator('.journal-list button').click()
      await expect(page.locator('.detail-signals li')).toHaveText(observed)
    })

    test(`edited intensity survives history only for the same sensation (${variant})`, async ({ page }) => {
      await openApp(page, { language, theme })
      await openBodyCompass(page)
      const button = (name: string) => page.getByRole('button', { name, exact: true })
      const warmth = language === 'en' ? 'Warmth' : 'Căldură'
      const group = page.getByRole('group', { name: copy.somatic.pickIntensity })
      const selected = group.getByRole('button', { pressed: true })
      const moderate = group.getByRole('button', { name: language === 'en' ? /^Moderate/ : /^Moderată/ })
      await button(chest).press('Enter')
      await button(warmth).click()
      await moderate.click()
      await button(t.edit + ' ' + chest).click()
      await button(warmth).click()
      await expect(moderate).toHaveAttribute('aria-pressed', 'true')
      await expect(selected).toHaveCount(1)
      await expect(selected.locator('svg.lucide-check')).toBeVisible()
      await page.goBack()
      await expect(button(warmth)).toHaveAttribute('aria-pressed', 'true')
      await page.goForward()
      await expect(moderate).toHaveAttribute('aria-pressed', 'true')
      await page.locator('.screen-back').click()
      await button(pressure).click()
      await expect(moderate).toHaveAttribute('aria-pressed', 'false')
      await expect(selected).toHaveCount(0)
      await button(t.chooseAnother).click()
      await expect(page.getByTestId('body-signal-chest')).toContainText(warmth + ' - ' + (language === 'en' ? 'Moderate' : 'Moderată'))
    })

    test(`List survives revision but not a new check-in (${variant})`, async ({ page }) => {
      await openApp(page, { language, theme })
      await openBodyCompass(page)
      const button = (name: string) => page.getByRole('button', { name, exact: true })
      const r = copy.reflectionScreen
      await button(t.list).click()
      await button(chest).click()
      await button(language === 'en' ? 'Warmth' : 'Căldură').click()
      await page.getByRole('button', { name: /^Moderate|^Moderată/ }).click()
      await button(t.continue).click()
      await button(r.groupAnswers.no).click()
      await button(r.revise).click()
      await expect(button(t.list)).toHaveAttribute('aria-pressed', 'true')
      await expect(page.getByRole('group', { name: t.areasLabel })).toBeVisible()
      await expect(page.getByTestId('body-signal-chest')).toBeVisible()
      await button(t.continue).click()
      await expect(button(r.groupAnswers.no)).toHaveAttribute('aria-pressed', 'true')
      await button(r.finishWithoutLabel).click()
      await openBodyCompass(page)
      await expect(button(copy.somatic.front)).toHaveAttribute('aria-pressed', 'true')
      await expect(page.getByTestId('body-signal-chest')).toHaveCount(0)
    })

    for (const saveSessions of [false, true]) {
      test(`body shortcut omits inferred words saving=${saveSessions} (${variant})`, async ({ page }) => {
        await openApp(page, { language, theme, saveSessions })
        await openBodyCompass(page)
        const button = (name: string | RegExp) => page.getByRole('button', { name, exact: true })
        await button(chest).press('Enter')
        await button(tension).click()
        await button(moderate).click()
        const reflection = page.getByTestId('reflection-screen')
        if (theme === 'dark') {
          await button(t.continue).click()
          await expect(reflection).toContainText(/anxiety|anxietate/i)
          await button(copy.navigation.back).click()
        }
        await expect(button(only)).toBeVisible()
        if (theme === 'light') {
          expect(await recordCounts(page)).toEqual([0, 0])
          await button(only).tap()
        } else await button(only).press('Enter')
        const r = copy.reflectionScreen
        await expect(page.getByTestId('session-save-status')).toHaveText(saveSessions ? r.baseSaved : r.baseNotSaved)
        await expect(reflection.getByRole('listitem')).toContainText(tension)
        await expect(reflection).not.toContainText(/anxiety|anxietate/i)
        await expect(page.getByTestId('external-ai-link')).toHaveCount(0)
        await expect(button(r.exploreMore)).toHaveCount(0)
        await button(r.done).click()
        await expect(page.getByTestId('today-screen')).toBeVisible()
        await page.reload()
        await button(copy.navigation.journal).click()
        expect(await recordCounts(page)).toEqual([saveSessions ? 1 : 0, 0])
        const rows = page.locator('.journal-list button')
        await expect(rows).toHaveCount(saveSessions ? 1 : 0)
        if (!saveSessions) return
        await expect(rows.locator('strong')).toHaveText(chest)
        await button(copy.navigation.settings).click()
        await button(copy.settingsScreen.privacy).click()
        const download = page.waitForEvent('download')
        await button(copy.privacyData.export).click()
        const { sessions } = JSON.parse(await readFile(await (await download).path(), 'utf8'))
        expect(sessions).toMatchObject([{ outcome: 'body-observation', results: [], crisisTier: 'none',
          selections: [{ emotionId: 'chest', extras: { sensationType: 'tension', intensity: 2 } }] }])
        expect(JSON.stringify(sessions)).not.toMatch(/anxiety|anxietate/i)
      })

      test(`observation matches saving=${saveSessions} after reload (${variant})`, async ({ page }) => {
        await openApp(page, { language, theme, saveSessions })
        await openBodyCompass(page)
        const button = (name: string) => page.getByRole('button', { name, exact: true })
        await button(chest).press('Enter')
        await button(pressure).click()
        await page.getByRole('button', { name: mild }).click()
        await expect(button(only)).toHaveCount(0)
        await button(t.continue).press('Enter')
        const panel = page.getByTestId('body-no-suggestion')
        const heading = panel.getByRole('heading', { name: t.noSuggestionTitle })
        await expect(heading).toBeFocused()
        await expect(heading).toBeInViewport({ ratio: 1 })
        await button(t.reviseSignals).press('Enter')
        const edit = button(t.edit + ' ' + chest)
        await expect(edit).toBeFocused()
        await expect(edit).toBeInViewport({ ratio: 1 })
        if (!saveSessions) {
          await pressTab(page)
          await expect(button(t.remove + ' ' + chest)).toBeFocused()
          await edit.focus()
        }
        await page.keyboard.press('Enter')
        await expect(button(pressure)).toHaveAttribute('aria-pressed', 'true')
        await button(pressure).click()
        await page.getByRole('button', { name: mild }).click()
        await button(t.continue).press('Enter')
        await expect(heading).toBeFocused()
        await expect(panel.getByRole('button', { name: t.leaveWithoutSaving })).toBeVisible()
        if (!saveSessions) await expect(panel).not.toContainText(/keep|păstr/i)
        const r = copy.reflectionScreen
        await button(saveSessions ? t.keepObservation : r.continueWithoutSaving).click()
        await expect(page.locator('.session-save-status')).toContainText(saveSessions ? r.baseSaved : r.baseNotSaved)
        const signal = page.getByTestId('reflection-screen').getByRole('listitem')
        await expect(signal).toContainText(chest)
        await expect(signal).toContainText(language === 'en' ? 'Pressure · Mild' : 'Presiune · Ușoară')
        await button(r.done).click()
        await expect(page.getByTestId('today-screen')).toBeVisible()
        await page.reload()
        await button(copy.navigation.journal).click()
        const row = page.locator('.journal-list button')
        if (saveSessions) {
          await expect(row.locator('strong')).toHaveText(chest)
          await row.click()
          await expect(page.getByTestId('session-detail-screen')).toContainText(pressure)
        } else {
          await expect(page.getByText(copy.journalScreen.emptyTitle)).toBeVisible()
          await expect(row).toHaveCount(0)
        }
      })
    }

    test(`keyboard follows step headings and returns to the edited signal (${variant})`, async ({ page }) => {
      await openApp(page, { language, theme })
      await openBodyCompass(page)
      const step = async (name: string) => {
        const heading = page.getByRole('heading', { name, exact: true })
        await expect(heading).toBeFocused()
        await expect(heading).toBeInViewport({ ratio: 1 })
        await pressTab(page)
        await expect(page.getByRole('group', { name }).getByRole('button').first()).toBeFocused()
      }
      await page.getByRole('button', { name: t.list, exact: true }).click()
      await page.getByRole('button', { name: chest, exact: true }).press('Enter')
      await step(copy.somatic.pickSensation)
      await page.getByRole('button', { name: pressure }).press('Enter')
      await step(copy.somatic.pickIntensity)
      await page.locator('.screen-back').press('Enter')
      await step(copy.somatic.pickSensation)
      await page.getByRole('button', { name: pressure }).press('Enter')
      await page.getByRole('button', { name: mild }).press('Enter')
      const signal = page.getByTestId('body-signal-chest')
      await expect(signal).toBeFocused()
      await signal.getByRole('button', { name: t.edit + ' ' + chest }).press('Enter')
      await step(copy.somatic.pickSensation)
      await page.getByRole('button', { name: pressure }).press('Enter')
      await page.locator('.body-intensity-list button').nth(1).press('Enter')
      await expect(signal).toBeFocused()
    })
  }
})

test('keeps gratitude alone from four body suggestions and hands off only that word', async ({ page }) => {
  await openApp(page)
  await openBodyCompass(page)
  await page.locator('[data-region="chest"]').first().click({ force: true })
  await page.getByRole('button', { name: 'Warmth', exact: true }).click()
  await page.getByRole('button', { name: /^Moderate/ }).click()
  await page.getByRole('button', { name: 'See what might fit' }).click()
  await expect(page.getByRole('checkbox')).toHaveCount(4)
  await page.getByRole('checkbox', { name: 'Gratitude', exact: true }).check()
  await page.getByRole('button', { name: 'Explore further' }).click()
  const link = await page.getByRole('link', { name: 'Explore in Google AI Mode' }).getAttribute('href')
  const url = new URL(link!)
  expect(url.searchParams.get('udm')).toBe('50')
  expect(url.searchParams.get('q')).toMatch(/gratitude/i)
  expect(url.searchParams.get('q')).not.toMatch(/tenderness|pride|love/i)
  await page.getByRole('button', { name: 'Done for now' }).click()
  await page.getByRole('button', { name: 'Journal', exact: true }).click()
  await page.getByRole('button', { name: /^Open reflection: gratitude/i }).click()
  await expect(page.getByTestId('session-detail-screen')).toContainText('Original suggestions')
  await expect(page.getByTestId('session-detail-screen')).toContainText('Tenderness')
})

test('keeps a mild pressure observation without inventing an emotion', async ({ page }) => {
  await openApp(page)
  await openBodyCompass(page)
  await page.locator('[data-region="chest"]').first().click({ force: true })
  await page.getByRole('button', { name: 'Pressure', exact: true }).click()
  await page.getByRole('button', { name: /^Mild/ }).click()
  await page.getByRole('button', { name: 'See what might fit' }).click()
  await expect(page.getByTestId('body-no-suggestion')).toBeVisible()
  await expect(page.getByTestId('body-signal-chest')).toContainText('Pressure - Mild')
  await page.getByRole('button', { name: 'Keep this body observation' }).click()
  await expect(page.getByRole('heading', { name: 'Body observation' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Yes', exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Done for now' }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Journal', exact: true }).click()
  await expect(page.getByText('Body observation', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: /open reflection: chest/i }).click()
  await expect(page.getByTestId('session-detail-screen')).toContainText('Pressure')
  await expect(page.getByTestId('session-detail-screen')).toContainText('Mild')
})

async function openBodyCompass(page: Page) {
  await openArrival(page)
  await page.getByTestId('arrival-body').click()
  await expect(page.getByTestId('body-screen')).toBeVisible()
}

async function chooseChestSignal(page: Page) {
  await page.locator('[data-region="chest"]').first().click({ force: true })
  await page.getByRole('button', { name: 'Tension' }).click()
  await page.getByRole('button', { name: /moderate/i }).click()
  await expect(page.getByTestId('body-signal-chest')).toContainText('Tension - Moderate')
}

async function expectBodyLabelContrast(page: Page, state: string) {
  const ratios = await page.locator('[data-region-label]').evaluateAll((groups) => {
    const parse = (value: string) => {
      const channels = value.match(/\d+(?:\.\d+)?/g)?.slice(0, 3).map(Number)
      return channels?.length === 3 ? channels : null
    }
    const luminance = (color: number[]) => color
      .map((channel) => {
        const normalized = channel / 255
        return normalized <= 0.04045
          ? normalized / 12.92
          : ((normalized + 0.055) / 1.055) ** 2.4
      })
      .reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0)

    return groups.map((group) => {
      const foreground = parse(getComputedStyle(group.querySelector('text')!).fill)
      const background = parse(getComputedStyle(group.querySelector('rect:last-of-type')!).fill)
      if (!foreground || !background) return 0
      const first = luminance(foreground)
      const second = luminance(background)
      return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05)
    })
  })

  expect(Math.min(...ratios), `${state} body label contrast`).toBeGreaterThanOrEqual(4.5)
}

test.describe('Body Compass staged route', () => {
  test.use({ serviceWorkers: 'block' })
  test.beforeEach(async ({ page }) => openApp(page))

  test('late map 503 preserves a completed list selection and picker focus', async ({ page }) => {
    let fail!: () => void
    const pending = new Promise<void>(resolve => { fail = resolve })
    await page.route('**/BodyRegionMap*', async route => {
      await pending
      await route.fulfill({ status: 503 })
    })
    const request = page.waitForRequest('**/BodyRegionMap*')
    await openBodyCompass(page)
    await request
    await page.getByRole('button', { name: 'List' }).click()
    const chest = page.getByRole('button', { name: 'Chest', exact: true })
    await chest.click()
    await page.getByRole('button', { name: 'Tension' }).click()
    await page.getByRole('button', { name: /moderate/i }).click()
    await page.getByRole('button', { name: 'Front' }).press('Enter')
    fail()
    const notice = page.getByTestId('body-screen').getByRole('status')
    await expect(notice).toBeFocused()
    await expect(chest).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByTestId('body-signal-chest')).toContainText('Tension - Moderate')
    await chest.click()
    await page.getByRole('button', { name: 'Choose another area' }).click()
    await expect(notice).toBeFocused()
    await page.getByRole('button', { name: 'See what might fit' }).click()
    await expect(page.getByTestId('reflection-screen')).toContainText(/anxiety/i)
  })

  test('moves through area, sensation, and intensity into inline completion and Reflection', async ({ page }) => {
    await openBodyCompass(page)
    await expect(page.locator('.body-progress [aria-current="step"]')).toContainText('Area')

    await page.locator('[data-region="chest"]').first().click({ force: true })
    await expect(page.getByRole('heading', { name: 'What do you feel here?' })).toBeVisible()
    await expect(page.locator('.body-progress [aria-current="step"]')).toContainText('Sensation')

    await page.getByRole('button', { name: 'Tension' }).click()
    await expect(page.getByRole('heading', { name: 'How intense?' })).toBeVisible()
    await expect(page.locator('.body-progress [aria-current="step"]')).toContainText('Intensity')

    await page.getByRole('button', { name: /moderate/i }).click()
    await expect(page.getByRole('heading', { name: 'Where do you notice a body sensation?' })).toBeVisible()
    await expect(page.getByTestId('body-signal-chest')).toBeFocused()
    await expect(page.getByTestId('body-evidence-note')).toContainText(
      'Possible words come from broad group patterns and curated hypotheses.',
    )
    await expect(page.getByTestId('body-evidence-note')).toContainText(
      'They cannot identify a cause, diagnosis, or what you feel.',
    )
    expect(await page.getByTestId('body-evidence-note').evaluate(
      (element) => Number.parseFloat(getComputedStyle(element).fontSize),
    )).toBeGreaterThanOrEqual(14)
    await page.getByRole('button', { name: 'See what might fit' }).click()
    await expect(page.getByTestId('reflection-screen')).toBeVisible()
    await expect(page.getByTestId('reflection-screen')).toContainText(/anxiety/i)
  })

  test('supports keyboard region activation and semantic light/dark map contrast', async ({ page }) => {
    await openBodyCompass(page)
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expectBodyLabelContrast(page, 'light')

    await page.locator('html').evaluate((element) => {
      element.dataset.theme = 'dark'
    })
    await expectBodyLabelContrast(page, 'dark')

    const chest = page.getByRole('button', { name: 'Chest' })
    await chest.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('heading', { name: 'What do you feel here?' })).toBeVisible()
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })

  test('offers a semantic region list without duplicating the visual map', async ({ page }) => {
    await openBodyCompass(page)
    await page.getByRole('button', { name: 'List' }).click()

    await expect(page.getByTestId('bodymap-root')).toHaveCount(0)
    const list = page.getByRole('group', { name: 'Body areas' })
    const chest = list.getByRole('button', { name: 'Chest' })
    await expect(chest).toHaveAttribute('aria-pressed', 'false')
    await chest.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('heading', { name: 'What do you feel here?' })).toBeVisible()
  })

  test('keeps the inline signal, evidence, and action in document order on compact screens', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await openBodyCompass(page)
    await page.getByRole('button', { name: 'List' }).click()
    await page.getByRole('group', { name: 'Body areas' }).getByRole('button', { name: 'Chest' }).click()
    await page.getByRole('button', { name: 'Tension' }).click()
    await page.getByRole('button', { name: /moderate/i }).click()

    const signal = page.getByTestId('body-signal-chest')
    const evidence = page.getByTestId('body-evidence-note')
    const action = page.getByRole('button', { name: 'See what might fit' })
    await evidence.scrollIntoViewIfNeeded()
    expect(await action.locator('..').evaluate((element) => getComputedStyle(element).position)).toBe('static')

    const [signalBox, evidenceBox, actionBox] = await Promise.all([
      signal.boundingBox(),
      evidence.boundingBox(),
      action.boundingBox(),
    ])
    expect(signalBox).not.toBeNull()
    expect(evidenceBox).not.toBeNull()
    expect(actionBox).not.toBeNull()
    expect(signalBox!.y + signalBox!.height).toBeLessThanOrEqual(evidenceBox!.y)
    expect(evidenceBox!.y + evidenceBox!.height).toBeLessThanOrEqual(actionBox!.y)
  })

  test('supports body side, step back, draft skip, and a no-signal exit', async ({ page }) => {
    await openBodyCompass(page)
    await page.getByRole('button', { name: 'Back', exact: true }).nth(1).click()
    await expect(page.locator('[data-region="upper-back"]')).toHaveCount(1)
    await page.getByRole('button', { name: 'Front', exact: true }).click()

    await page.locator('[data-region="chest"]').first().click({ force: true })
    await page.getByRole('button', { name: 'Tension' }).click()
    await page.locator('.screen-back').click()
    await expect(page.getByRole('heading', { name: 'What do you feel here?' })).toBeVisible()

    await page.getByRole('button', { name: 'Choose another area' }).click()
    await expect(page.getByRole('heading', { name: 'Where do you notice a body sensation?' })).toBeVisible()
    await page.getByRole('button', { name: 'I do not notice anything right now' }).click()
    await expect(page.getByTestId('arrival-screen')).toBeVisible()
  })

  test('body step history cannot reopen a removed signal', async ({ page }) => {
    await openBodyCompass(page)
    await chooseChestSignal(page)
    await page.getByRole('button', { name: 'Edit Chest' }).click()
    await page.getByRole('button', { name: 'Warmth' }).click()
    await expect(page.locator('.body-draft-label')).toContainText('Warmth')
    await page.goBack()
    await expect(page.getByRole('button', { name: 'Warmth' })).toBeVisible()
    await page.goBack()
    await page.getByRole('button', { name: 'Remove Chest' }).click()
    await expect(page.locator('.body-side-switch')).toBeFocused()
    await page.goForward()
    await expect(page.getByRole('button', { name: 'Chest', exact: true })).toBeVisible()
    await expect(page.getByTestId('body-signal-chest')).toHaveCount(0)
    await page.goBack()
    await expect(page.getByTestId('arrival-screen')).toBeVisible()
  })

  test('body step history keeps an unrelated draft after removing a signal', async ({ page }) => {
    await openBodyCompass(page)
    await chooseChestSignal(page)
    await page.getByRole('button', { name: 'Stomach' }).click()
    await page.getByRole('button', { name: 'Tension' }).click()
    await expect(page.locator('.body-draft-label')).toContainText('Tension')
    await page.goBack()
    await expect(page.getByRole('button', { name: 'Tension' })).toBeVisible()
    await page.goBack()
    await page.getByRole('button', { name: 'Remove Chest' }).click()
    await expect(page.locator('.body-side-switch')).toBeFocused()
    await page.goForward()
    await expect(page.getByRole('button', { name: 'Tension' })).toHaveAttribute('aria-pressed', 'true')
    await page.goForward()
    await page.getByRole('button', { name: /strong/i }).click()
    await expect(page.getByTestId('body-signal-stomach')).toBeFocused()
    await expect(page.getByTestId('body-signal-chest')).toHaveCount(0)
  })

  test('edits and removes signals without duplicating a body region', async ({ page }) => {
    await openBodyCompass(page)
    await chooseChestSignal(page)

    await page.getByRole('button', { name: 'Edit Chest' }).click()
    await page.getByRole('button', { name: 'Warmth' }).click()
    await page.getByRole('button', { name: /strong/i }).click()
    await expect(page.getByTestId('body-signal-chest')).toContainText('Warmth - Strong')
    await expect(page.locator('[data-testid="body-signal-chest"]')).toHaveCount(1)

    await page.getByRole('button', { name: 'Stomach' }).click()
    await page.getByRole('button', { name: 'Tension' }).click()
    await page.getByRole('button', { name: /moderate/i }).click()
    await expect(page.getByTestId('body-signal-stomach')).toBeVisible()

    await page.getByRole('button', { name: 'Remove Stomach' }).click()
    await expect(page.getByTestId('body-signal-stomach')).toHaveCount(0)
    await expect(page.getByTestId('body-signal-chest')).toBeVisible()
  })
})
