import { expect, test } from '@playwright/test'
import { openChestWarmthSuggestions, revealRecent } from './helpers'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }

for (const language of ['en', 'ro'] as const) {
  for (const theme of ['light', 'dark'] as const) {
    const copy = language === 'en' ? en : ro
    const t = copy.reflectionScreen

    test(`Google preview follows explicit words, not partial agreement: ${language} ${theme}`, async ({ page }, testInfo) => {
      const external: string[] = []
      await page.context().route('https://www.google.com/**', route => {
        external.push(route.request().url())
        return route.abort()
      })
      await page.setViewportSize({ width: 320, height: 568 })
      await openChestWarmthSuggestions(page, language, theme)
      const words = language === 'ro'
        ? ['iubire', 'mândrie', 'Tandrețe', 'Recunoștință']
        : ['love', 'pride', 'Tenderness', 'Gratitude']
      const labels = language === 'ro' ? words.map(word => word.toLocaleLowerCase('ro-RO')) : words
      await expect(page.locator('.result-choice strong')).toHaveText(labels)
      for (const label of labels) await expect(page.getByRole('checkbox', { name: label, exact: true })).toBeVisible()
      const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
      const link = page.getByTestId('external-ai-link')
      await click(t.exploreMore)
      await expect(page.locator('.external-ai-disabled')).toContainText(language === 'ro'
        ? /Când bifezi.*reflecția ta.*Google.*toate/i
        : /Checking a word.*your reflection.*Google.*all/i)
      await expect(page.getByText(copy.analyze.aiChooseWords)).toBeVisible()
      await expect(link).toHaveCount(0)
      await click(copy.navigation.back)
      await click(t.groupAnswers.partly)
      await click(t.exploreMore)
      await expect(page.getByText(copy.analyze.aiChooseWords)).toBeVisible()
      await expect(link).toHaveCount(0)
      await click(copy.navigation.back)
      await click(t.groupAnswers.yes)
      await click(t.exploreMore)
      const checkPreview = async (names: string[]) => {
        await expect(link).toBeVisible()
        const url = new URL((await link.getAttribute('href'))!)
        expect(url.origin + url.pathname).toBe('https://www.google.com/search')
        expect(url.searchParams.get('udm')).toBe('50')
        const joined = names.length === 1 ? names[0] :
          names.slice(0, -1).join(', ') + (language === 'ro' ? ' si ' : ' and ') + names.at(-1)
        const template = names.length === 1 ? copy.analyze.aiPrompt : copy.analyze.aiPromptMultiple
        const query = url.searchParams.get('q')!
        expect(query).toBe(template.replace('{emotions}', joined))
        await expect(link).toHaveAccessibleDescription(`${copy.analyze.aiDisclosure} ${query}`)
        await expect(page.getByText(query, { exact: true })).toBeVisible()
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
      }
      await checkPreview(words)
      await page.locator('.external-ai-action').screenshot({ path: testInfo.outputPath('google-preview.png') })
      await click(copy.navigation.back)
      await page.getByRole('checkbox').last().check()
      await expect(page.getByRole('button', { pressed: true })).toHaveCount(0)
      await click(t.exploreMore)
      await checkPreview(words.slice(-1))
      await click(copy.navigation.back)
      await page.getByRole('checkbox').first().check()
      await click(t.exploreMore)
      await checkPreview([words[0], words[3]])
      await click(t.done)
      const selected = [labels[0], labels[3]].join(', ')
      await revealRecent(page)
      await expect(page.locator('.recent-thread strong')).toContainText(selected)
      await page.reload()
      await click(copy.navigation.journal)
      const entry = page.locator('.journal-list button')
      await expect(entry).toContainText(selected)
      const chosen = language === 'ro' ? 'Cuvinte alese' : 'Chosen words'
      await expect(entry).toContainText(chosen)
      await entry.click()
      const detail = page.getByTestId('session-detail-screen')
      await expect(detail.getByText(selected, { exact: true })).toBeVisible()
      await expect(detail.getByText(chosen, { exact: true })).toBeVisible()
      await expect(detail.getByText(copy.sessionDetail.fit, { exact: true })).toHaveCount(0)
      await expect(detail.getByText(labels.join(', '), { exact: true })).toBeVisible()
      expect(external).toEqual([])
    })
  }
}
