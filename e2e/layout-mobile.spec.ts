import { test, expect, type Page } from '@playwright/test'
import { openApp, openArrival, pressTab } from './helpers'
import { expectAccessibleTextContrast } from './contrast'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }

const viewports = [
  { width: 320, height: 568 },
  { width: 360, height: 800 },
  { width: 393, height: 742 },
  { width: 430, height: 932 },
]

async function expectNoHorizontalOverflow(page: Page) {
  const metrics = await page.locator('.app-shell').evaluate((element) => ({
    clientWidth: element.clientWidth,
    scrollWidth: element.scrollWidth,
    height: element.getBoundingClientRect().height,
  }))
  expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 1)
  expect(metrics.height).toBe(page.viewportSize()!.height)
}

async function expectPlutchikTargets(page: Page) {
  const stage = page.locator('.model-stage-plutchik')
  await expect(stage.locator('.plutchik-emotion')).toHaveCount(8)
  // Capture the container and all targets in the same frame during resize.
  const { bounds, buttons } = await stage.evaluate(element => {
    const bounds = element.getBoundingClientRect().toJSON()
    const buttons = Array.from(element.querySelectorAll('.plutchik-emotion'), button => ({
      name: button.textContent, ...button.getBoundingClientRect().toJSON(),
    }))
    return { bounds, buttons }
  })
  for (const [index, a] of buttons.entries()) {
    expect(a.left).toBeGreaterThanOrEqual(bounds.left)
    expect(a.right).toBeLessThanOrEqual(bounds.right)
    expect(a.height).toBeGreaterThanOrEqual(44)
    for (const b of buttons.slice(index + 1)) {
      expect(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top,
        `${a.name} overlaps ${b.name}`).toBe(true)
    }
  }
}

test('Plutchik keeps both selections and distinct targets when resizing with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 320, height: 568 })
  await openApp(page)
  await page.getByRole('button', { name: 'Explore' }).click()
  await page.getByTestId('explore-plutchik').click()
  await page.getByTestId('plutchik-emotion-trust').press('Enter')
  await page.getByTestId('plutchik-emotion-sadness').press('Space')
  for (const width of [389, 390, 820, 320]) {
    await page.setViewportSize({ width, height: 800 })
    await expectPlutchikTargets(page)
    await expect(page.locator('.plutchik-emotion[aria-pressed=true]')).toHaveCount(2)
    await expect(page.getByTestId('plutchik-combination').getByRole('listitem')).toHaveCount(2)
  }
})

for (const viewport of viewports) {
  test.describe(`mobile ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport })

    test('Today and Arrival keep navigation and controls in bounds', async ({ page }) => {
      await openApp(page)
      await expectNoHorizontalOverflow(page)

      const primary = await page.getByRole('button', { name: 'Place the feeling' }).boundingBox()
      expect(primary!.height).toBeGreaterThanOrEqual(55)
      const guidance = page.getByRole('button', { name: 'Help me choose' })
      const guidanceBox = await guidance.boundingBox()
      expect(guidanceBox!.height).toBeGreaterThanOrEqual(55)
      await expect(guidance).toBeInViewport()

      let nav = await page.locator('.bottom-nav').boundingBox()
      expect(nav!.y + nav!.height).toBeLessThanOrEqual(viewport.height + 1)

      await openArrival(page)
      await expectNoHorizontalOverflow(page)
      nav = await page.locator('.bottom-nav').boundingBox()
      expect(nav!.y + nav!.height).toBeLessThanOrEqual(viewport.height + 1)

      const cards = page.locator('.route-card')
      for (let index = 0; index < await cards.count(); index++) {
        const box = await cards.nth(index).boundingBox()
        expect(box!.width).toBeLessThanOrEqual(viewport.width - 32)
        expect(box!.height).toBeGreaterThanOrEqual(80)
      }
    })

    test('Explore groups keep every route in bounds', async ({ page }) => {
      await openApp(page)
      await page.getByRole('button', { name: 'Explore', exact: true }).click()
      await expectNoHorizontalOverflow(page)

      await expect(page.getByRole('region', { name: 'Notice and name' })).toBeVisible()
      await expect(page.getByRole('region', { name: 'Compare and learn' })).toBeVisible()
      const cards = page.locator('.app-content .route-card')
      await expect(cards).toHaveCount(5)
      for (let index = 0; index < await cards.count(); index++) {
        const card = cards.nth(index)
        await expect(card).toBeInViewport({ ratio: 1 })
        const box = await card.boundingBox()
        expect(box!.width).toBeLessThanOrEqual(viewport.width - 32)
        expect(box!.height).toBeGreaterThanOrEqual(viewport.height < 660 ? 54 : 68)
      }
    })

    test('Affect suggestions remain below the plot without overlap', async ({ page }) => {
      await openApp(page)
      await openArrival(page)
      await page.getByTestId('arrival-affect').click()
      const plot = page.getByTestId('dimensional-plot-container').locator('svg')
      const plotBox = await plot.boundingBox()
      expect(plotBox).not.toBeNull()
      await plot.click({ position: { x: plotBox!.width * 0.5, y: plotBox!.height * 0.7 }, force: true })
      const tray = page.getByTestId('dimensional-suggestion-tray')
      await expect(tray).toBeVisible()
      await expect.poll(async () => {
        return page.evaluate(() => {
          const currentPlot = document.querySelector('[data-testid="dimensional-plot-container"] svg')
          const currentTray = document.querySelector('[data-testid="dimensional-suggestion-tray"]')
          const currentAction = document.querySelector('.route-action')
          if (!currentPlot || !currentTray || !currentAction) return Number.NEGATIVE_INFINITY

          const plotRect = currentPlot.getBoundingClientRect()
          const trayRect = currentTray.getBoundingClientRect()
          const actionRect = currentAction.getBoundingClientRect()
          return Math.min(trayRect.top - plotRect.bottom, actionRect.top - trayRect.bottom)
        })
      }).toBeGreaterThanOrEqual(-1)
      await expect(tray.locator('.dimensional-suggestion-chip').first()).toBeInViewport()
      await tray.locator('.dimensional-suggestion-chip').first().click()
      await expect(page.locator('.route-action button')).toBeEnabled()
      await expect(page.locator('.route-action button')).toBeInViewport()
      await expectAccessibleTextContrast(page, `Affect selected at ${viewport.width}px`)

      const focusedDot = page.locator('.dimensional-emotion-control').first()
      await plot.focus()
      await pressTab(page)
      await expect(focusedDot).toBeFocused()
      await expect(focusedDot.locator('.dimensional-emotion-dot')).toHaveCSS('stroke-width', '5px')
      await expectNoHorizontalOverflow(page)
    })

    for (const language of ['en', 'ro'] as const) {
      const theme = viewport.width === 320 || viewport.width === 430 ? 'dark' : 'light'
      test(`Plutchik separates touch targets and previews every meaning (${language}/${theme})`, async ({ page }, testInfo) => {
        const copy = language === 'en' ? en : ro
        await openApp(page, { language, theme })
        await page.getByRole('button', { name: copy.navigation.explore }).click()
        await page.getByTestId('explore-plutchik').click()

        await expectPlutchikTargets(page)

        const trust = page.getByTestId('plutchik-emotion-trust')
        await trust.tap({ position: { x: 8, y: 8 } })
        await expect(trust).toHaveAttribute('aria-pressed', 'true')
        await page.getByTestId('plutchik-emotion-sadness').tap()
        const preview = page.getByTestId('plutchik-combination')
        const meanings = language === 'en' ? ['compassion', 'sentimentality'] : ['compasiune', 'sentimentalism']
        await expect(preview.getByRole('listitem')).toHaveText(meanings)
        await expect(preview).toBeInViewport({ ratio: 1 })
        const proceed = page.locator('.route-action button')
        await expect(proceed).toBeInViewport({ ratio: 1 })
        await expectAccessibleTextContrast(page, 'Plutchik preview')
        await expectNoHorizontalOverflow(page)
        await page.screenshot({ path: testInfo.outputPath('plutchik.png') })
        await proceed.tap()
        await expect(page.locator('.result-choice strong')).toHaveText(meanings)
      })
    }

    test('Body Compass map and side controls stay within the staged surface', async ({ page }) => {
      await openApp(page)
      await openArrival(page)
      await page.getByTestId('arrival-body').click()

      const stage = page.locator('.model-stage-body')
      const svg = page.locator('.body-region-map-svg')
      const stageBox = await stage.boundingBox()
      const svgBox = await svg.boundingBox()
      expect(stageBox).not.toBeNull()
      expect(svgBox).not.toBeNull()
      expect(svgBox!.x).toBeGreaterThanOrEqual(stageBox!.x - 1)
      expect(svgBox!.x + svgBox!.width).toBeLessThanOrEqual(stageBox!.x + stageBox!.width + 1)
      expect(svgBox!.y).toBeGreaterThanOrEqual(stageBox!.y - 1)
      expect(svgBox!.y + svgBox!.height).toBeLessThanOrEqual(stageBox!.y + stageBox!.height + 1)

      const sideButtons = page.locator('.body-side-switch button')
      await expect(sideButtons).toHaveCount(3)
      for (let index = 0; index < await sideButtons.count(); index++) {
        expect((await sideButtons.nth(index).boundingBox())!.height).toBeGreaterThanOrEqual(44)
      }
      await expect(page.locator('[data-region]:not([data-region$="-hit"])')).toHaveCount(10)
      await page.getByRole('button', { name: 'Back', exact: true }).nth(1).click()
      await expect(page.locator('[data-region]:not([data-region$="-hit"])')).toHaveCount(8)
      await page.getByRole('button', { name: 'List' }).click()
      await expect(page.getByTestId('bodymap-root')).toHaveCount(0)
      await expect(page.getByRole('group', { name: 'Body areas' })).toBeInViewport()
      await expectNoHorizontalOverflow(page)
    })
  })
}

for (const viewport of [{ width: 320, height: 568 }, { width: 393, height: 742 }]) {
  for (const language of ['en', 'ro'] as const) {
    for (const theme of ['light', 'dark'] as const) {
      test(`Privacy switches stay aligned at ${viewport.width}px in ${language}/${theme}`, async ({ page }) => {
        await page.setViewportSize(viewport)
        await openApp(page, { language, theme })
        await page.getByRole('button', { name: language === 'ro' ? 'Setări' : 'Settings' }).click()
        await page.getByRole('button', { name: language === 'ro' ? 'Confidențialitate și date' : 'Privacy & data' }).click()

        const rows = page.locator('.privacy-setting-row')
        const switches = rows.getByRole('switch')
        await expect(rows).toHaveCount(2)
        await expect(switches).toHaveCount(2)
        const geometry = await rows.evaluateAll((elements) => elements.map((element) => {
          const row = element.getBoundingClientRect()
          const copy = element.querySelector('.privacy-setting-copy')!.getBoundingClientRect()
          const toggle = element.querySelector('[role="switch"]')!.getBoundingClientRect()
          return {
            rowLeft: row.left,
            rowRight: row.right,
            copyRight: copy.right,
            toggleLeft: toggle.left,
            toggleRight: toggle.right,
          }
        }))

        for (const bounds of geometry) {
          expect(bounds.toggleRight).toBeLessThanOrEqual(bounds.rowRight + 1)
          expect(bounds.toggleLeft).toBeGreaterThanOrEqual(bounds.copyRight + 8)
          expect(bounds.rowLeft).toBeGreaterThanOrEqual(0)
          expect(bounds.rowRight).toBeLessThanOrEqual(viewport.width)
        }
        expect(Math.abs(geometry[0].toggleRight - geometry[1].toggleRight)).toBeLessThanOrEqual(1)
        await expectNoHorizontalOverflow(page)
      })
    }
  }
}
