import { expect, test } from '@playwright/test'
import { openChestWarmthSuggestions, revealRecent } from './helpers'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }

test.use({ viewport: { width: 320, height: 568 }, serviceWorkers: 'block' })

for (const language of ['en', 'ro'] as const) for (const theme of ['light', 'dark'] as const) {
  const copy = language === 'en' ? en : ro
  const t = copy.reflectionScreen
  const summary = copy.journalScreen.relationship.groupPartial

  test(`partial fit stays with the checked word after reload (${language}/${theme})`, async ({ page }) => {
    await openChestWarmthSuggestions(page, language, theme)
    const words = await page.locator('.result-choice strong').allTextContents()
    await page.getByRole('checkbox').last().check()
    await page.getByRole('button', { name: t.partly, exact: true }).click()
    await page.getByRole('button', { name: t.done, exact: true }).click()
    await revealRecent(page)
    await expect(page.locator('.recent-thread strong')).toHaveText(words[3])
    await page.reload()
    await page.getByRole('button', { name: copy.navigation.journal, exact: true }).click()
    const row = page.locator('.journal-list button')
    await expect(row.locator('strong')).toHaveText(words[3])
    await expect(row.getByText(copy.journalScreen.relationship.partial, { exact: true })).toBeVisible()
    await row.click()
    const detail = page.getByTestId('session-detail-screen')
    await expect(detail.getByText(copy.sessionDetail.relationship.partial, { exact: true })).toBeVisible()
    await expect(detail.getByText(words[3], { exact: true })).toBeVisible()
    await expect(detail.getByText(words.join(', '), { exact: true })).toBeVisible()
    await expect(detail.getByText(copy.sessionDetail.groupFit)).toHaveCount(0)
  })

  test(`partial fit applies to the whole group after reload (${language}/${theme})`, async ({ page }) => {
    await openChestWarmthSuggestions(page, language, theme)
    const words = await page.locator('.result-choice strong').allTextContents()
    expect(words).toHaveLength(4)
    const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
    await click(t.partly)
    await click(t.exploreMore)
    await expect(page.getByTestId('external-ai-link')).toHaveCount(0)
    await click(t.done)
    await revealRecent(page)
    await expect(page.locator('.recent-thread')).toContainText(summary)
    await page.reload()
    await revealRecent(page)
    await expect(page.locator('.recent-thread')).toContainText(summary)
    const preview = words.slice(0, 3).join(', ') + ' +1'
    await expect(page.locator('.recent-thread strong')).toHaveText(preview)
    await click(copy.navigation.journal)
    const row = page.locator('.journal-list button')
    await expect(row).toContainText(summary)
    await expect(row.locator('strong')).toHaveText(preview)
    await expect(row).toHaveAccessibleName(new RegExp(`\\+1.*${summary}`))
    await row.click()
    const detail = page.getByTestId('session-detail-screen')
    await expect(detail.getByText(copy.sessionDetail.originalSuggestions, { exact: true })).toBeVisible()
    await expect(detail.getByText(copy.sessionDetail.groupFit, { exact: true })).toBeVisible()
    await expect(detail.getByText(words.join(', '), { exact: true })).toBeVisible()
    await expect(detail.getByText(t.partly, { exact: true })).toBeVisible()
    await expect(detail.getByText(copy.sessionDetail.relationship.partial)).toHaveCount(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  })
}
