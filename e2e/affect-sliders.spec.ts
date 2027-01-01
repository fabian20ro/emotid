import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { openApp, pressTab, recordCounts, revealRecent } from './helpers'
import { expectAccessibleTextContrast } from './contrast'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }

test.use({ viewport: { width: 320, height: 568 }, serviceWorkers: 'block' })

async function exportSessions(page: Page, copy: typeof en) {
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await click(copy.navigation.settings)
  await click(copy.settingsScreen.privacy)
  const downloaded = page.waitForEvent('download')
  await click(copy.privacyData.export)
  return JSON.parse(await readFile(await (await downloaded).path(), 'utf8')).sessions
}

for (const language of ['en', 'ro'] as const) for (const theme of ['light', 'dark'] as const) {
  test(`axis endpoints survive reflection, reload and export: ${language} ${theme}`, async ({ page }) => {
    const copy = language === 'en' ? en : ro
    const t = copy.dimensional
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const readout = page.getByTestId('affect-readout')
    const [low, high, unpleasant, pleasant] = language === 'en'
      ? ['lowest energy on the scale', 'highest energy on the scale', 'most unpleasant', 'most pleasant']
      : ['energie minimă pe scară', 'energie maximă pe scară', 'cel mai neplăcut', 'cel mai plăcut']
    await openApp(page, { language, theme })
    await button(copy.today.placeFeeling).click()
    const map = page.locator('#placement-map')
    for (let i = 0; i < 5; i++) {
      await map.press('ArrowDown')
      await map.press('ArrowRight')
      if (!i) await expect(readout).toHaveText(`${t.readoutLessEnergy}, ${t.readoutPleasant}`)
    }
    await expect(readout).toHaveText(`${low}, ${pleasant}`)
    await button(t.sliders).click()
    const energy = page.getByRole('slider', { name: t.energy })
    const valence = page.getByRole('slider', { name: t.pleasantness })
    await energy.press('End')
    await valence.press('Home')
    await expect(energy).toHaveAttribute('aria-valuetext', new RegExp(high))
    await expect(valence).toHaveAttribute('aria-valuetext', new RegExp(unpleasant))
    const summary = `${high}, ${unpleasant}`
    await expect(readout).toHaveText(summary)
    await button(copy.affectMap.keepObservation).click()
    await expect(page.getByTestId('reflection-screen')).toContainText(summary)
    await button(copy.reflectionScreen.done).click()
    await expect(page.getByTestId('today-screen')).toBeVisible()
    await page.reload()
    await revealRecent(page)
    await expect(page.locator('.recent-thread')).toContainText(summary)
    await button(copy.navigation.journal).click()
    const row = page.locator('.journal-list button')
    await expect(row).toContainText(summary)
    await row.click()
    await expect(page.getByTestId('session-detail-screen')).toContainText(summary)
    expect(await exportSessions(page, copy)).toMatchObject([{ placement: { valence: -1, arousal: 1 }, results: [], selections: [] }])
  })

  test(`summary removal returns visible focus: ${language} ${theme}`, async ({ page }) => {
    const copy = language === 'en' ? en : ro
    const t = copy.dimensional
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const chips = page.locator('.dimensional-suggestion-chip')
    const remove = page.locator('.selection-summary button')
    const energy = page.getByRole('slider', { name: t.energy })
    await openApp(page, { language, theme })
    await button(copy.today.placeFeeling).click()
    await button(t.sliders).click()
    await button(t.useCenter).press('Enter')
    await chips.nth(1).press('Enter')
    await remove.press('Enter')
    await expect(chips.nth(1)).toBeFocused()
    await expect(chips.nth(1)).toHaveAttribute('aria-pressed', 'false')
    await expect(chips.nth(1)).toBeInViewport({ ratio: 1 })
    await pressTab(page)
    await expect(chips.nth(2)).toBeFocused()

    await chips.first().press('Enter')
    await button(t.clearPlacement).click()
    await remove.press('Space')
    await expect(energy).toBeFocused()
    await expect(energy).toBeInViewport({ ratio: 1 })
    await pressTab(page)
    await expect(page.getByRole('slider', { name: t.pleasantness })).toBeFocused()

    await button(t.useCenter).click()
    await chips.first().press('Enter')
    await button(t.clearPlacement).click()
    await button(t.map).click()
    await remove.press('Enter')
    const plot = page.getByRole('group', { name: t.fieldLabel })
    await expect(plot).toBeFocused()
    await expect(plot).toBeInViewport({ ratio: 0.99 })
    await page.keyboard.press('ArrowUp')
    await expect(chips).toHaveCount(3)
  })

  for (const input of ['mouse', 'touch'] as const) {
    test(`map centers and overlapping targets by ${input} and keyboard: ${language} ${theme}`, async ({ page }) => {
      const copy = language === 'en' ? en : ro
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await openApp(page, { language, theme })
      await page.getByRole('button', { name: copy.today.placeFeeling, exact: true }).click()
      const plot = page.getByRole('group', { name: copy.dimensional.fieldLabel })
      const dots = plot.getByRole('button')
      const tray = page.getByTestId('dimensional-suggestion-tray')
      const hit = async (x: number, y: number) => {
        await plot.scrollIntoViewIfNeeded()
        const point = await plot.evaluate((svg, coords) => {
          const p = new DOMPoint(coords.x, coords.y).matrixTransform((svg as SVGSVGElement).getScreenCTM()!)
          return { x: p.x, y: p.y }
        }, { x, y })
        if (input === 'touch') await page.touchscreen.tap(point.x, point.y)
        else await page.mouse.click(point.x, point.y)
      }
      // Content and Relief share model coordinates; Excited overlaps a neighbor's hit area.
      for (const [x, y] of [[360, 338], [404, 74]]) {
        await hit(x, y)
        await expect(dots).toHaveCount(3)
        await expect(tray).toHaveCSS('opacity', '1')
        const centers = await dots.evaluateAll(nodes => nodes.map(node => {
          const c = node.querySelector('.dimensional-emotion-dot')!
          return { x: Number(c.getAttribute('cx')), y: Number(c.getAttribute('cy')) }
        }))
        expect(new Set(centers.map(p => p.x + ':' + p.y)).size).toBe(3)
        for (const [index, dot] of (await dots.all()).entries()) {
          const name = (await dot.getAttribute('aria-label'))!
          const chip = tray.getByRole('button', { name, exact: true })
          const center = centers[index]
          for (const pressed of [true, false]) {
            await hit(center.x, center.y)
            await expect(chip).toHaveAttribute('aria-pressed', String(pressed))
            await expect(plot.getByRole('button', { pressed: true })).toHaveCount(pressed ? 1 : 0)
          }
        }
      }
      // Both points are inside both expanded targets, on opposite sides of
      // the bisector between Excited (404,74) and elated (426,96).
      for (const [x, y, id] of [[413, 83, 'excited'], [417, 87, 'elated']] as const) {
        await hit(x, y)
        const chip = page.getByTestId(`dimensional-suggestion-chip-${id}`)
        await expect(chip).toHaveAttribute('aria-pressed', 'true')
        const dot = plot.getByRole('button', { name: (await chip.innerText()).trim(), exact: true })
        await expect(dot).toHaveAttribute('aria-pressed', 'true')
        await expect(plot.getByRole('button', { pressed: true })).toHaveCount(1)
        await plot.focus()
        await pressTab(page)
        if (id === 'elated') await pressTab(page)
        await expect(dot).toBeFocused()
        await page.keyboard.press('Space')
        await expect(chip).toHaveAttribute('aria-pressed', 'false')
        await expect(dot).toBeFocused()
        await page.keyboard.press('Enter')
        await expect(chip).toHaveAttribute('aria-pressed', 'true')
        await hit(x, y)
        await expect(plot.getByRole('button', { pressed: true })).toHaveCount(0)
      }
      // Outside the visible radius but within the expanded target above Excited.
      await hit(404, 51)
      const excited = page.getByTestId('dimensional-suggestion-chip-excited')
      await expect(excited).toHaveAttribute('aria-pressed', 'true')
      await excited.press('Enter')
      await hit(250, 250)
      await expect(page.getByTestId('affect-readout')).toContainText(copy.dimensional.readoutNeutralEnergy)
    })
  }

  for (const saveSessions of [true, false]) {
    test(`map word-only capture save=${saveSessions}: ${language} ${theme}`, async ({ page }) => {
      const copy = language === 'en' ? en : ro
      const hint = language === 'en' ? 'The journal keeps the words, not the point on the map.'
        : 'În jurnal rămân cuvintele, nu și punctul de pe hartă.'
      const button = (name: string) => page.getByRole('button', { name, exact: true })
      const action = button(copy.affectMap.continue)
      const note = page.getByText(hint, { exact: true })
      await openApp(page, { language, theme, saveSessions })
      await button(copy.today.placeFeeling).click()
      await button(copy.dimensional.sliders).click()
      await button(copy.dimensional.useCenter).click()
      await expect(note).toHaveCount(0)
      const chip = page.locator('.dimensional-suggestion-chip').first()
      const word = await chip.innerText()
      const position = await page.getByTestId('affect-readout').innerText()
      await chip.press('Enter')
      await expect(action).toHaveAccessibleDescription(saveSessions ? hint : '')
      if (saveSessions) {
        await expect(note).toBeInViewport({ ratio: 1 })
        await expect(action).toBeInViewport({ ratio: 1 })
      } else await expect(note).toHaveCount(0)
      await action.click()
      await expect(page.getByTestId('reflection-screen')).toContainText(word)
      await button(copy.navigation.back).click()
      await expect(chip).toHaveAttribute('aria-pressed', 'true')
      await expect(action).toHaveAccessibleDescription(saveSessions ? hint : '')
      await action.click()
      await button(copy.reflectionScreen.done).click()
      await expect(page.getByTestId('today-screen')).toBeVisible()
      await page.reload()
      await expect(page.getByTestId('today-screen')).toBeVisible()
      if (!saveSessions) {
        expect(await recordCounts(page)).toEqual([0, 0])
        return
      }
      await button(copy.navigation.journal).click()
      await page.locator('.journal-list button').click()
      const detail = page.getByTestId('session-detail-screen')
      await expect(detail).toContainText(word)
      await expect(detail).not.toContainText(position)
      const sessions = await exportSessions(page, copy)
      expect(sessions).toHaveLength(1)
      expect(sessions[0]).not.toHaveProperty('placement')
      expect(sessions[0].results[0].label[language]).toBe(word)
    })
  }

  test(`explicit observation without a word: ${language} ${theme}`, async ({ page }) => {
    const copy = language === 'en' ? en : ro
    const t = copy.dimensional
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const observe = button(copy.affectMap.keepObservation)
    await openApp(page, { language, theme })
    await button(copy.today.placeFeeling).click()
    await expect(observe).toHaveCount(0)
    await button(t.sliders).click()
    await button(t.useCenter).click()
    await expect(observe).toBeEnabled()
    await button(t.clearPlacement).click()
    await expect(observe).toHaveCount(0)
    await button(t.map).click()
    await page.getByRole('group', { name: t.fieldLabel }).press('ArrowUp')
    const clear = button(copy.affectMap.clearWords)
    await expect(clear).toHaveCount(0)
    const chips = page.locator('.dimensional-suggestion-chip')
    for (let i = 0; i < 3; i++) await chips.nth(i).press('Enter')
    await expect(page.locator('.selection-summary button')).toHaveCount(3)
    await clear.press('Enter')
    await expect(page.locator('.selection-summary')).toHaveCount(0)
    await expect(observe).toBeFocused()
    await expect(observe).toBeInViewport()
    expect(await recordCounts(page)).toEqual([0, 0])
    await observe.press('Enter')
    const summary = `${t.readoutMoreEnergy}, ${t.readoutNeutralPleasantness}`
    await expect(page.getByTestId('reflection-screen')).toContainText(summary)
    await expect(page.locator('.fit-check')).toHaveCount(0)
    await button(copy.reflectionScreen.done).click()
    await expect(page.getByTestId('reflection-screen')).toHaveCount(0)
    await page.reload()
    await expect(page.getByText(summary, { exact: true })).toHaveCount(0)
    await revealRecent(page)
    await expect(page.getByText(summary, { exact: true })).toBeVisible()
    await button(copy.navigation.journal).click()
    const entry = page.locator('.journal-list button')
    await expect(entry).toContainText(summary)
    await entry.click()
    const detail = page.getByTestId('session-detail-screen')
    await expect(detail).toContainText(copy.sessionDetail.relationship.affectObservation)
    await expect(detail).toContainText(summary)
    const sessions = await exportSessions(page, copy)
    expect(sessions[0].outcome).toBeUndefined()
    expect(sessions).toMatchObject([{ placement: { valence: 0, arousal: 0.2 },
      results: [], selections: [], crisisTier: 'none' }])
  })

  test(`private map observation: ${language} ${theme}`, async ({ page }) => {
    const copy = language === 'en' ? en : ro
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await openApp(page, { language, theme, saveSessions: false })
    await button(copy.today.placeFeeling).click()
    await page.getByRole('group', { name: copy.dimensional.fieldLabel }).click()
    const summary = await page.getByTestId('affect-readout').innerText()
    await page.locator('.dimensional-suggestion-chip').first().click()
    const clear = button(copy.affectMap.clearWords)
    await clear.evaluate(el => el.scrollIntoView({ block: 'end', behavior: 'instant' }))
    const bounds = await clear.boundingBox()
    await clear.tap()
    const observe = button(copy.affectMap.keepObservation)
    await expect(observe).toBeFocused()
    // A repeat tap at the same spot must not submit the observation.
    expect(await observe.evaluate((el, box) => el.contains(document.elementFromPoint(
      box.x + box.width / 2, box.y + box.height / 2,
    )), bounds!)).toBe(false)
    await expect(page.getByTestId('affect-readout')).toHaveText(summary)
    await observe.click()
    await expect(page.getByTestId('reflection-screen')).toContainText(summary)
    await button(copy.reflectionScreen.done).click()
    await expect(button(copy.today.placeFeeling)).toBeVisible()
    expect(await recordCounts(page)).toEqual([0, 0])
  })

  test(`sliders and map share placement without committing a word: ${language} ${theme}`, async ({ page }, testInfo) => {
    const copy = language === 'en' ? en : ro
    const t = copy.dimensional
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const energy = page.getByRole('slider', { name: t.energy })
    const pleasantness = page.getByRole('slider', { name: t.pleasantness })
    const chips = page.locator('.dimensional-suggestion-chip')
    const readout = page.getByTestId('affect-readout')
    const next = button(copy.affectMap.continue)
    await openApp(page, { language, theme })
    await button(copy.today.placeFeeling).click()
    await button(t.sliders).click()
    await expect(button(t.sliders)).toHaveAttribute('aria-pressed', 'true')
    await expect(chips).toHaveCount(0)
    await expect(next).toBeDisabled()
    await button(t.useCenter).press('Enter')
    await expect(energy).toBeFocused()
    await expect(readout).toHaveText(`${t.readoutNeutralEnergy}, ${t.readoutNeutralPleasantness}`)
    await energy.press('ArrowUp')
    await pleasantness.press('ArrowLeft')
    await expect(pleasantness).toBeFocused()
    await expect(pleasantness).toBeInViewport({ ratio: 1 })
    await expect(energy).toHaveAttribute('aria-valuetext', new RegExp(t.readoutMoreEnergy))
    await expect(pleasantness).toHaveAttribute('aria-valuetext', new RegExp(t.readoutUnpleasant))
    await expect(chips).toHaveCount(3)
    const words = await chips.allTextContents()
    await expect(next).toHaveCount(0)
    await expect(button(copy.affectMap.keepObservation)).toBeEnabled()
    await expectAccessibleTextContrast(page, 'sliders')
    await expect(page.getByTestId('dimensional-suggestion-tray')).toHaveCSS('opacity', '1')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
    await page.screenshot({ path: testInfo.outputPath('sliders.png') })

    await button(t.clearPlacement).click()
    await expect(energy).toBeFocused()
    await expect(energy).toHaveValue('0')
    await expect(pleasantness).toHaveValue('0')
    await expect(chips).toHaveCount(0)
    await button(t.map).click()
    const plot = page.getByRole('group', { name: t.fieldLabel })
    await plot.press('ArrowUp')
    await plot.press('ArrowLeft')
    await expect(chips).toHaveText(words)
    await button(t.clearPlacement).press('Enter')
    await expect(plot).toBeFocused()
    await expect(plot).toBeInViewport({ ratio: 0.99 })
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('ArrowLeft')
    await expect(chips).toHaveText(words)
    await button(t.sliders).click()
    await expect(energy).toHaveValue('0.2')
    await expect(pleasantness).toHaveValue('-0.2')
    await chips.first().click()
    await next.click()
    await expect(page.getByTestId('reflection-screen')).toContainText(words[0])
    await button(copy.navigation.back).click()
    await expect(energy).toHaveValue('0.2')
    await expect(chips.first()).toHaveAttribute('aria-pressed', 'true')
  })
}
