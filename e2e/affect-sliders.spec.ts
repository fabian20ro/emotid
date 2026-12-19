import { expect, test } from '@playwright/test'
import { openApp } from './helpers'
import { expectAccessibleTextContrast } from './contrast'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }

test.use({ viewport: { width: 320, height: 568 }, serviceWorkers: 'block' })

for (const language of ['en', 'ro'] as const) for (const theme of ['light', 'dark'] as const) {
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
    await expect(next).toBeDisabled()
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
