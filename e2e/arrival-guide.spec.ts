import { expect, test, type Page } from '@playwright/test'
import { expectAccessibleTextContrast } from './contrast'
import { openApp, openArrival } from './helpers'

async function expectGuideInBounds(page: Page) {
  const overflow = await page.locator('body').evaluate((body) => body.scrollWidth - body.clientWidth)
  expect(overflow).toBeLessThanOrEqual(1)

  const options = page.locator('.guide-option')
  await expect(options).toHaveCount(2)
  for (let index = 0; index < await options.count(); index++) {
    const box = await options.nth(index).boundingBox()
    expect(box).not.toBeNull()
    expect(box!.height).toBeGreaterThanOrEqual(88)
    expect(box!.x).toBeGreaterThanOrEqual(0)
    expect(box!.x + box!.width).toBeLessThanOrEqual(page.viewportSize()!.width + 1)
  }
}

test.describe('Arrival guide', () => {
  for (const language of ['en', 'ro'] as const) for (const theme of ['light', 'dark'] as const) {
    test(`guide history restores questions and drops the abandoned branch (${language}/${theme})`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 568 })
      await openApp(page, { language, theme })
      const url = page.url()
      const expectStep = async (id: string) => {
        await expect(page.getByTestId(id)).toBeVisible()
        await expect(page.locator('#screen-title')).toBeFocused()
        await expect(page.locator('#screen-title')).toBeInViewport({ ratio: 1 })
        expect(page.url()).toBe(url)
      }
      const back = page.locator('.screen-back')
      const options = page.locator('.guide-option')
      await page.getByTestId('today-guided-entry').press('Enter')
      await expectStep('arrival-guide-body')
      await options.last().press('Enter')
      await expectStep('arrival-guide-placement')
      await page.goBack()
      await expectStep('arrival-guide-body')
      await page.goForward()
      await expectStep('arrival-guide-placement')
      await options.last().click()
      await expect(page.getByTestId('words-screen')).toBeVisible()
      await back.click()
      await expectStep('arrival-guide-placement')
      await back.press('Enter')
      await expectStep('arrival-guide-body')
      await options.first().click()
      await expect(page.getByTestId('body-screen')).toBeVisible()
      await page.goForward()
      await expect(page.getByTestId('body-screen')).toBeVisible()
      await page.goBack()
      await expectStep('arrival-guide-body')
      await back.click()
      await expectStep('today-screen')
    })

    test(`guide history returns to the method list without loops (${language}/${theme})`, async ({ page }) => {
      await openApp(page, { language, theme })
      await openArrival(page)
      const guide = page.getByTestId('arrival-unsure')
      await guide.click()
      await page.locator('.guide-option').last().click()
      await expect(page.getByTestId('arrival-guide-placement')).toBeVisible()
      await page.locator('.guide-all-routes').click()
      await expect(guide).toBeVisible()
      await guide.click()
      await expect(page.getByTestId('arrival-guide-body')).toBeVisible()
      await page.goBack()
      await expect(guide).toBeVisible()
      await page.goForward()
      await expect(page.getByTestId('arrival-guide-body')).toBeVisible()
      await page.locator('.screen-back').click()
      await expect(guide).toBeVisible()
      await page.getByTestId('arrival-affect').click()
      await expect(page.getByTestId('affect-screen')).toBeVisible()
      await page.goBack()
      await expect(guide).toBeVisible()
      await page.goBack()
      await expect(page.getByTestId('arrival-guide-body')).toBeVisible()
      await page.goBack()
      await expect(page.getByTestId('today-screen')).toBeVisible()
    })
  }

  test('keeps guided support and priority placement in the first viewport', async ({ page }) => {
    await openApp(page)
    await openArrival(page)

    const routeIds = await page.locator('.route-grid > [data-testid]').evaluateAll(
      (elements) => elements.map((element) => element.getAttribute('data-testid')),
    )
    expect(routeIds).toEqual([
      'arrival-unsure',
      'arrival-affect',
      'arrival-words',
      'arrival-body',
    ])
    await expect(page.getByTestId('arrival-unsure')).toBeInViewport()
    await expect(page.getByTestId('arrival-affect')).toBeInViewport()
  })

  test('supports keyboard navigation, exact Back, and direct handoff', async ({ page }) => {
    await openApp(page, { theme: 'dark' })
    await openArrival(page)

    await page.getByTestId('arrival-unsure').focus()
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('arrival-guide-body')).toBeVisible()
    await expectAccessibleTextContrast(page, 'Arrival guide body question')
    await expectGuideInBounds(page)

    await page.getByRole('button', { name: /Not clearly/i }).focus()
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('arrival-guide-placement')).toBeVisible()
    await expectGuideInBounds(page)

    await page.getByRole('button', { name: 'Back' }).click()
    await expect(page.getByTestId('arrival-guide-body')).toBeVisible()
    await page.getByRole('button', { name: 'Show all starting points' }).click()
    await expect(page.getByTestId('arrival-unsure')).toBeVisible()

    await page.getByTestId('arrival-unsure').click()
    await page.getByRole('button', { name: /Yes, I can point to an area/i }).click()
    await expect(page.getByTestId('body-screen')).toBeVisible()
  })

  test('uses Romanian questions and hands broad words to the Word Ladder', async ({ page }) => {
    await openApp(page, { language: 'ro' })
    await openArrival(page)

    await page.getByTestId('arrival-unsure').click()
    await expect(page.getByRole('heading', { name: 'Poți indica unde simți ceva în corp?' })).toBeVisible()
    await page.getByRole('button', { name: /Nu foarte clar/i }).click()
    await expect(page.getByRole('heading', { name: 'Poți plasa aproximativ starea?' })).toBeVisible()
    await page.getByRole('button', { name: /Am nevoie întâi de termeni generali/i }).click()

    await expect(page.getByTestId('words-screen')).toBeVisible()
  })

  test('hands a placeable feeling to the Affect Map', async ({ page }) => {
    await openApp(page)
    await openArrival(page)

    await page.getByTestId('arrival-unsure').click()
    await page.getByRole('button', { name: /Not clearly/i }).click()
    await page.getByRole('button', { name: /Yes, I can place it/i }).click()

    await expect(page.getByTestId('affect-screen')).toBeVisible()
    await expect(page.getByTestId('dimensional-plot-container')).toBeVisible()
  })
})
