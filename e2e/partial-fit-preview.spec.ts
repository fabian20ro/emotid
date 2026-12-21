import { expect, test } from '@playwright/test'
import { completeQuick, openApp } from './helpers'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }

for (const language of ['en', 'ro'] as const) {
  for (const theme of ['light', 'dark'] as const) {
    const copy = language === 'en' ? en : ro
    const t = copy.reflectionScreen

    test(`partial fit explains the unchanged Google question: ${language} ${theme}`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width: 320, height: 568 })
      await openApp(page, { language, theme })
      await completeQuick(page)
      const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
      const link = page.getByTestId('external-ai-link')
      const query = language === 'ro'
        ? 'Simt anxietate. Ce înseamnă această emoție și cum o pot înțelege mai bine?'
        : 'I feel anxiety. What does this emotion mean and how can I understand it better?'
      const explanation = language === 'ro'
        ? 'Ai ales „Parțial”. „Simt” este formularea standard pentru această căutare.'
        : 'You chose “Partly”. “I feel” is the standard wording for this search.'
      const href = `https://www.google.com/search?udm=50&q=${encodeURIComponent(query)}`
      await click(t.partly)
      await click(t.exploreMore)
      await expect(link).toHaveAttribute('href', href)
      await expect(link).toHaveAccessibleDescription(`${explanation} ${copy.analyze.aiDisclosure} ${query}`)
      const preview = page.locator('.external-ai-action')
      await expect(preview.getByText(query, { exact: true })).toBeVisible()
      await expect(preview.getByText(copy.analyze.aiWarning, { exact: true })).toHaveCount(1)
      await preview.scrollIntoViewIfNeeded()
      await expect(preview).toBeInViewport({ ratio: 0.99 })
      expect(await preview.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0)
      await preview.screenshot({ path: testInfo.outputPath('partial-preview.png') })
      await click(copy.navigation.back)
      await click(t.yes)
      await click(t.exploreMore)
      await expect(link).toHaveAttribute('href', href)
      await expect(link).toHaveAccessibleDescription(`${copy.analyze.aiDisclosure} ${query}`)
      await expect(preview).not.toContainText(explanation)
    })
  }
}
