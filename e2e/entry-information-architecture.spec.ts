import { expect, test, type Page } from '@playwright/test'
import { openApp } from './helpers'

const variants = [
  { language: 'en' as const, theme: 'light' as const, place: 'Place the feeling', help: 'Help me choose', naming: 'Notice and name', learning: 'Compare and learn' },
  { language: 'en' as const, theme: 'dark' as const, place: 'Place the feeling', help: 'Help me choose', naming: 'Notice and name', learning: 'Compare and learn' },
  { language: 'ro' as const, theme: 'light' as const, place: 'Plasează starea', help: 'Ajută-mă să aleg', naming: 'Observă și numește', learning: 'Compară și explorează' },
  { language: 'ro' as const, theme: 'dark' as const, place: 'Plasează starea', help: 'Ajută-mă să aleg', naming: 'Observă și numește', learning: 'Compară și explorează' },
]

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.locator('.app-shell').evaluate((element) => element.scrollWidth - element.clientWidth)
  expect(overflow).toBeLessThanOrEqual(1)
}

for (const variant of variants) {
  test(`${variant.language} ${variant.theme}: entry choices fit before scrolling`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await openApp(page, variant)
    const check = async (selector: string, count: number) => {
      const buttons = page.locator(selector)
      await expect(buttons).toHaveCount(count)
      await expect.poll(() => buttons.evaluateAll(items => items.filter(item => {
        const r = item.getBoundingClientRect()
        return r.height >= 48 && r.width >= 48 && [r.top + 1, r.bottom - 1].every(y =>
          item.contains(document.elementFromPoint(r.left + r.width / 2, y)))
      }).length)).toBe(count)
      await expect(page.locator('.app-content')).toHaveJSProperty('scrollTop', 0)
      await expectNoHorizontalOverflow(page)
    }
    await check('.quick-strip button', 6)
    await page.getByTestId('quick-feeling-anxiety').tap()
    await expect(page.getByTestId('quick-continue')).toBeInViewport({ ratio: 1 })
    await page.getByRole('button', { name: variant.language === 'ro' ? 'Explorează' : 'Explore', exact: true }).tap()
    await check('.explore-route-grid button', 5)
    await page.getByTestId('explore-practice').tap()
    await expect(page.getByTestId('granularity-screen')).toBeVisible()
  })

  test(`${variant.language} ${variant.theme}: direct placement, guidance, and Explore groups`, async ({ page }) => {
    await openApp(page, variant)

    const place = page.getByRole('button', { name: variant.place, exact: true })
    const help = page.getByRole('button', { name: variant.help, exact: true })
    await expect(place).toBeInViewport()
    await expect(help).toBeInViewport()
    await expectNoHorizontalOverflow(page)

    await place.click()
    await expect(page.getByTestId('affect-screen')).toBeVisible()
    await expect(page.locator('#screen-title')).toBeFocused()

    await page.goBack()
    await expect(page.getByTestId('today-screen')).toBeVisible()
    await expect(page.locator('#screen-title')).toBeFocused()

    await help.click()
    await expect(page.getByTestId('arrival-screen')).toBeVisible()
    await expect(page.locator('#screen-title')).toBeFocused()

    await page.getByRole('button', { name: variant.language === 'ro' ? 'Explorează' : 'Explore', exact: true }).click()
    await expect(page.getByTestId('explore-screen')).toBeVisible()
    const naming = page.getByRole('region', { name: variant.naming })
    await expect(naming.getByTestId('explore-affect')).toBeVisible()
    await expect(naming.getByTestId('explore-words')).toBeVisible()
    await expect(naming.getByTestId('explore-body')).toBeVisible()
    await expect(naming.getByTestId('explore-plutchik')).toHaveCount(0)

    const learning = page.getByRole('region', { name: variant.learning })
    await expect(learning.getByTestId('explore-plutchik')).toBeVisible()
    await expect(learning.getByTestId('explore-practice')).toBeVisible()
    await expectNoHorizontalOverflow(page)
  })
}
