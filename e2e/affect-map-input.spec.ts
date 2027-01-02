import { expect, test } from '@playwright/test'
import { openApp, pressTab } from './helpers'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }

test.use({ viewport: { width: 320, height: 568 }, reducedMotion: 'reduce', serviceWorkers: 'block' })

for (const language of ['en', 'ro'] as const) for (const theme of ['light', 'dark'] as const) {
  const copy = language === 'en' ? en : ro
  test(`map shows the word-free action after placement: ${language}/${theme}`, async ({ page }) => {
    await openApp(page, { language, theme })
    await page.getByRole('button', { name: copy.today.placeFeeling, exact: true }).tap()
    const map = page.locator('#placement-map')
    await expect(map).toBeInViewport({ ratio: 1 })
    await map.tap({ position: { x: 65, y: 200 } })
    const observe = page.getByRole('button', { name: copy.affectMap.keepObservation })
    await expect(observe).toBeInViewport({ ratio: 1 })
    await expect(map).toBeInViewport({ ratio: 1 })
    await expect(page.getByTestId('dimensional-suggestion-tray')).toBeInViewport({ ratio: 1 })
    const readout = page.getByTestId('affect-readout')
    await expect(readout).toBeInViewport({ ratio: 1 })
    const summary = await readout.innerText()
    await observe.tap()
    await expect(page.getByTestId('reflection-screen')).toContainText(summary)
    await expect(page.locator('.fit-check')).toHaveCount(0)
  })

  test(`external mouse drag neither creates nor moves a placement: ${language}/${theme}`, async ({ page }) => {
    await openApp(page, { language, theme })
    await page.getByRole('button', { name: copy.today.placeFeeling, exact: true }).click()
    const map = page.locator('#placement-map')
    const readout = page.getByTestId('affect-readout')
    const dragIn = async () => {
      const { x, y } = await map.evaluate(el => {
        el.scrollIntoView({ block: 'center', behavior: 'instant' })
        const box = el.getBoundingClientRect()
        return { x: box.x, y: box.y + 80 }
      })
      expect(x).toBeGreaterThan(6)
      await page.mouse.move(x - 6, y)
      await page.mouse.down()
      await page.mouse.move(x + 80, y, { steps: 5 })
      await page.mouse.up()
    }
    await dragIn()
    await expect(readout).toHaveCount(0)
    await expect(page.getByTestId('dimensional-suggestion-tray')).toHaveCount(0)
    await map.press('ArrowDown')
    await expect(readout).toContainText(copy.dimensional.readoutLessEnergy)
    const before = await readout.innerText()
    await dragIn()
    await expect(readout).toHaveText(before)
    await expect(map.getByRole('button', { pressed: true })).toHaveCount(0)
  })

  for (const key of ['Enter', 'Space', 'click'] as const) {
    test(`marker focus follows visibility on ${key}: ${language}/${theme}`, async ({ page }) => {
      await openApp(page, { language, theme })
      await page.getByRole('button', { name: copy.today.placeFeeling, exact: true }).click()
      const map = page.locator('#placement-map')
      await map.press('ArrowRight')
      await pressTab(page)
      const marker = map.getByRole('button').first()
      const activate = () => key === 'click' ? marker.dispatchEvent('click') : page.keyboard.press(key)
      await expect(marker).toBeFocused()
      await activate()
      await expect(marker).toHaveAttribute('aria-pressed', 'true')
      await activate()
      await expect(marker).toHaveAttribute('aria-pressed', 'false')
      await expect(marker).toBeFocused()
      await activate()
      await page.getByRole('button', { name: copy.dimensional.clearPlacement }).click()
      await pressTab(page)
      await expect(marker).toBeFocused()
      await activate()
      await expect(marker).toHaveCount(0)
      await expect(map).toBeFocused()
      await expect(map).toBeInViewport()
      await page.keyboard.press('ArrowUp')
      await expect(page.getByTestId('affect-readout')).toContainText(copy.dimensional.readoutMoreEnergy)
    })
  }

  test(`touch cancel preserves placement, tap and mouse drag still work: ${language}/${theme}`, async ({ page }) => {
    await openApp(page, { language, theme })
    await page.getByRole('button', { name: copy.today.placeFeeling, exact: true }).click()
    const map = page.locator('#placement-map')
    const readout = page.getByTestId('affect-readout')
    const cancel = async () => {
      const point = { pointerType: 'touch', buttons: 1, clientX: 120, clientY: 100 }
      await map.dispatchEvent('pointerdown', point)
      await map.dispatchEvent('pointermove', { ...point, clientY: 95 })
      await map.dispatchEvent('pointercancel', { ...point, buttons: 0 })
    }
    await cancel()
    await expect(readout).toHaveCount(0)
    await map.tap({ position: { x: 65, y: 200 } })
    await expect(readout).toContainText(copy.dimensional.readoutLessEnergy)
    const before = await readout.innerText()
    await cancel()
    await expect(readout).toHaveText(before)
    await map.evaluate(el => el.scrollIntoView({ block: 'center' }))
    const box = (await map.boundingBox())!
    await page.mouse.move(box.x + 120, box.y + 150)
    await page.mouse.down()
    await page.mouse.move(box.x + 200, box.y + 65, { steps: 4 })
    await expect(readout).toContainText(copy.dimensional.readoutMoreEnergy)
    expect((await map.boundingBox())!.y).toBeCloseTo(box.y, 0)
    await page.mouse.up()
  })
}

test('native scroll starting inside the map does not place a point', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Native touch sequences require CDP')
  await openApp(page)
  await page.getByRole('button', { name: en.today.placeFeeling, exact: true }).click()
  const map = page.locator('#placement-map')
  const scrollTop = () => page.getByRole('main').evaluate(el => el.scrollTop)
  const before = await scrollTop()
  const box = (await map.boundingBox())!
  await map.evaluate(el => el.addEventListener('pointercancel', () => el.setAttribute('data-canceled', 'true'), { once: true }))
  const client = await page.context().newCDPSession(page)
  for (const dy of [0, 4, 8, 16, 30, 55, 80, 100]) {
    await client.send('Input.dispatchTouchEvent', {
      type: dy ? 'touchMove' : 'touchStart',
      touchPoints: [{ x: 160, y: box.y + box.height * 0.65 - dy }],
    })
  }
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect(map).toHaveAttribute('data-canceled', 'true')
  await expect.poll(scrollTop).toBeGreaterThan(before)
  await expect(page.getByTestId('affect-readout')).toHaveCount(0)
  await expect(page.getByTestId('dimensional-suggestion-tray')).toHaveCount(0)
  await map.tap({ position: { x: 65, y: 200 } })
  await expect(page.getByTestId('affect-readout')).toContainText(en.dimensional.readoutLessEnergy)
})
