import { expect, test } from '@playwright/test'
import { openApp, pressTab, tabTo } from './helpers'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }

test.use({ viewport: { width: 320, height: 568 }, serviceWorkers: 'block' })

for (const language of ['en', 'ro'] as const) for (const theme of ['light', 'dark'] as const) {
  const copy = language === 'en' ? en : ro

  test(`arrows move the map but not a focused marker: ${language} ${theme}`, async ({ page }) => {
    await openApp(page, { language, theme })
    await page.getByRole('button', { name: copy.today.placeFeeling, exact: true }).click()
    const plot = page.getByRole('group', { name: copy.dimensional.fieldLabel })
    await plot.press('ArrowRight')
    await page.keyboard.press('ArrowUp')
    const readout = page.getByTestId('affect-readout')
    const position = await readout.innerText()
    const chips = page.locator('.dimensional-suggestion-chip')
    const words = await chips.allTextContents()
    expect(words).toHaveLength(3)
    await pressTab(page)
    const marker = plot.getByRole('button').first()
    await expect(marker).toBeFocused()
    for (const key of ['ArrowLeft', 'ArrowDown', 'ArrowUp', 'ArrowRight']) {
      await page.keyboard.press(key)
      await expect(readout).toHaveText(position)
      await expect(chips).toHaveText(words)
      await expect(marker).toBeFocused()
    }
    await page.keyboard.press('Enter')
    await expect(marker).toHaveAttribute('aria-pressed', 'true')
    await page.keyboard.press('Space')
    await expect(marker).toHaveAttribute('aria-pressed', 'false')
    await plot.press('ArrowLeft')
    await expect(readout).not.toHaveText(position)
  })

  test(`Plutchik summary removal returns focus to the wheel: ${language} ${theme}`, async ({ page }) => {
    await openApp(page, { language, theme })
    await page.getByRole('button', { name: copy.navigation.explore, exact: true }).click()
    await page.getByTestId('explore-plutchik').click()
    const joy = page.getByTestId('plutchik-emotion-joy')
    const trust = page.getByTestId('plutchik-emotion-trust')
    await joy.press('Enter')
    await trust.press('Space')
    const summary = page.locator('.selection-summary button')
    const removeFirst = async (option: typeof joy) => {
      const remove = summary.first()
      await tabTo(remove)
      const label = (await option.innerText()).trim()
      await expect(remove).toHaveAccessibleName(copy.selectionBar.removeWord.replace('{word}', label))
      expect((await remove.boundingBox())!.height).toBeGreaterThanOrEqual(44)
      await page.keyboard.press('Enter')
      await expect(option).toBeFocused()
      await expect(option).toBeInViewport({ ratio: 1 })
      await expect(option).toHaveAttribute('aria-pressed', 'false')
      await expect(page.getByTestId('plutchik-combination')).toHaveCount(0)
    }
    await removeFirst(joy)
    await page.keyboard.press('Enter')
    await expect(joy).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByTestId('plutchik-combination')).toBeVisible()
    await removeFirst(trust)
    await removeFirst(joy)
    await expect(summary).toHaveCount(0)
  })
}

test('wheel summary removal by mouse and touch targets the matching option', async ({ page }) => {
  await page.setViewportSize({ width: 430, height: 740 })
  await openApp(page, { language: 'ro', theme: 'dark' })
  await page.getByRole('button', { name: ro.navigation.explore, exact: true }).click()
  await page.getByTestId('explore-plutchik').click()
  await expect(page.locator('.plutchik-ring')).toBeVisible()
  const joy = page.getByTestId('plutchik-emotion-joy')
  const trust = page.getByTestId('plutchik-emotion-trust')
  await joy.click()
  await trust.tap()
  const summary = page.locator('.selection-summary button')
  await summary.last().tap()
  await expect(trust).toBeFocused()
  await expect(trust).toHaveAttribute('aria-pressed', 'false')
  await expect(joy).toHaveAttribute('aria-pressed', 'true')
  await summary.click()
  await expect(joy).toBeFocused()
  await expect(joy).toBeInViewport({ ratio: 1 })
  await expect(summary).toHaveCount(0)
})
