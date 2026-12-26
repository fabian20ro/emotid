import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { finishReflection, openChestWarmthSuggestions, recordCounts, revealRecent } from './helpers'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }

test.use({ viewport: { width: 320, height: 568 }, serviceWorkers: 'block' })

for (const language of ['en', 'ro'] as const) for (const theme of ['light', 'dark'] as const) {
  const copy = language === 'en' ? en : ro
  const t = copy.reflectionScreen
  const again = language === 'en' ? 'Choose again (optional)' : 'Alege din nou (opțional)'

  test(`All to rejected subset preserves only the explicit decision (${language}/${theme})`, async ({ page }) => {
    await openChestWarmthSuggestions(page, language, theme)
    const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
    const words = await page.locator('.result-choice strong').allTextContents()
    const choices = page.getByRole('checkbox')
    const options = page.locator('.result-options')
    await click(t.groupAnswers.yes)
    await expect(options).toHaveAccessibleDescription(language === 'en'
      ? 'All words fit. If you check any, only those words count.'
      : 'Toate cuvintele ți se potrivesc. Dacă bifezi, rămân doar cele bifate.')
    const hint = page.locator('#choice-hint')
    await expect(hint).toBeInViewport({ ratio: 1 })
    expect((await hint.boundingBox())!.y).toBeGreaterThanOrEqual(
      (await page.getByRole('banner').boundingBox())!.height)
    await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(0)
    await choices.first().press('Space')
    await expect(options).toHaveAccessibleDescription('')
    await expect(page.getByRole('button', { pressed: true })).toHaveCount(0)
    await choices.nth(1).check()
    await click(t.no)
    await expect(options).toHaveAccessibleName(again)
    await expect(options).toHaveAccessibleDescription(t.previousSelection + ': ' + words.slice(0, 2).join(', '))
    await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(0)
    await expect(page.getByRole('button', { name: t.exploreMore })).toHaveCount(0)
    await expect(page.getByTestId('external-ai-link')).toHaveCount(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
    await click(t.finishWithoutLabel)
    await expect(page.getByTestId('today-screen')).toBeVisible()
    await page.reload()
    await click(copy.navigation.journal)
    await expect(page.locator('.journal-list button')).toContainText(copy.journalScreen.relationship.rejected)
    await click(copy.navigation.settings)
    await click(copy.settingsScreen.privacy)
    const download = page.waitForEvent('download')
    await click(copy.privacyData.export)
    const { sessions } = JSON.parse(await readFile(await (await download).path(), 'utf8'))
    expect(sessions).toHaveLength(1)
    expect(sessions[0]).toMatchObject({ reflectionAnswer: 'no', explicitFit: true,
      selectedResultIds: [sessions[0].results[0].id, sessions[0].results[1].id] })
    expect(sessions[0].results).toHaveLength(4)
  })
  for (const reject of [true, false]) {
    test(`correct checked suggestions after rejection=${reject} (${language}/${theme})`, async ({ page }) => {
      await openChestWarmthSuggestions(page, language, theme)
      const choices = page.getByRole('checkbox')
      const words = await page.locator('.result-choice strong').allTextContents()
      const button = (name: string) => page.getByRole('button', { name, exact: true })
      await choices.first().check()
      if (reject) {
        await button(t.no).click()
        await expect(page.locator('.result-options')).toHaveAccessibleName(again)
        await expect(choices.first()).not.toBeChecked()
      }
      await choices.nth(1).check()
      await expect(page.locator('.result-options')).toHaveAccessibleName(t.chooseWords)
      await expect(choices.first()).toBeChecked({ checked: !reject })
      await expect(choices.nth(1)).toBeChecked()
      await expect(page.getByRole('button', { pressed: true })).toHaveCount(0)
      if (reject) {
        await button(t.exploreMore).click()
        const link = page.getByTestId('external-ai-link')
        await expect(link).toBeVisible()
        const url = new URL((await link.getAttribute('href'))!)
        expect(url.searchParams.get('udm')).toBe('50')
        expect(url.searchParams.get('q')).toBe(copy.analyze.aiPrompt.replace('{emotions}', words[1]))
      }
      await button(t.done).click()
      await expect(page.getByTestId('today-screen')).toBeVisible()
      await page.reload()
      await button(copy.navigation.journal).click()
      const row = page.locator('.journal-list button')
      const selected = reject ? words[1] : words.slice(0, 2).join(', ')
      await expect(row.locator('strong')).toHaveText(selected)
      await row.click()
      const detail = page.getByTestId('session-detail-screen')
      await expect(detail.getByText(copy.sessionDetail.relationship.chosen, { exact: true })).toBeVisible()
      await expect(detail.getByText(selected, { exact: true })).toBeVisible()
      await expect(detail.getByText(words.join(', '), { exact: true })).toBeVisible()
    })
  }

  for (const answer of ['yes', 'partly', 'no'] as const) {
    test(`withdraw ${answer} without changing words (${language}/${theme})`, async ({ page }) => {
      await openChestWarmthSuggestions(page, language, theme)
      const choices = page.getByRole('checkbox')
      const words = await page.locator('.result-choice strong').allTextContents()
      expect(words).toHaveLength(4)
      const count = answer === 'yes' ? 0 : answer === 'partly' ? 1 : 4
      for (let i = 0; i < count; i++) await choices.nth(i).check()
      const button = (name: string) => page.getByRole('button', { name, exact: true })
      const fit = button(count ? t[answer] : t.groupAnswers[answer])
      await fit.click()
      await expect(fit).toHaveAttribute('aria-pressed', 'true')
      await expect(page.locator('.result-options')).toHaveAccessibleName(answer === 'no' ? again : t.chooseWords)
      if (theme === 'dark') await fit.press('Space')
      else await fit.tap()
      await expect(page.getByRole('button', { pressed: true })).toHaveCount(0)
      await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(count)
      await expect(page.locator('.result-options')).toHaveAccessibleName(t.chooseWords)
      await expect(page.getByText(t.mismatchTitle)).toHaveCount(0)
      await button(t.exploreMore).click()
      await expect(page.getByTestId('external-ai-link')).toHaveCount(count ? 1 : 0)
      await button(t.done).click()
      await revealRecent(page)
      const relationship = count ? 'chosen' : 'suggested'
      const label = copy.journalScreen.relationship[relationship]
      await expect(page.locator('.recent-thread')).toContainText(label)
      await page.reload()
      await button(copy.navigation.journal).click()
      const row = page.locator('.journal-list button')
      await expect(row).toHaveCount(1)
      await expect(row).toContainText(label)
      await row.click()
      const detail = page.getByTestId('session-detail-screen')
      await expect(detail.getByText(copy.sessionDetail.relationship[relationship], { exact: true })).toBeVisible()
      await expect(detail.getByText(copy.sessionDetail.fit, { exact: true })).toHaveCount(0)
      await expect(detail.getByText(copy.sessionDetail.groupFit, { exact: true })).toHaveCount(0)
      await expect(detail).toContainText(count === 1 ? words[0] : words.join(', '))
    })
  }
}

test('only the replacement word contributes to journal patterns', async ({ page }) => {
  for (let i = 0; i < 3; i++) {
    await openChestWarmthSuggestions(page, 'ro', 'dark')
    const choices = page.getByRole('checkbox')
    await choices.first().check()
    await page.getByRole('button', { name: ro.reflectionScreen.no, exact: true }).click()
    await choices.nth(1).check()
    await finishReflection(page)
  }
  await page.reload()
  await page.getByRole('button', { name: ro.navigation.journal, exact: true }).click()
  await expect(page.locator('.journal-stats strong')).toHaveText(['3', '1'])
  await expect(page.locator('.pattern-words b')).toHaveText(['3'])
})

test('withdrawing while saving is off creates no records', async ({ page }) => {
  await openChestWarmthSuggestions(page, 'ro', 'dark', false)
  const fit = page.getByRole('button', { name: ro.reflectionScreen.groupAnswers.yes, exact: true })
  await fit.click()
  await fit.click()
  await expect(fit).toHaveAttribute('aria-pressed', 'false')
  await page.getByRole('button', { name: ro.reflectionScreen.done }).click()
  await expect(page.getByTestId('today-screen')).toBeVisible()
  expect(await recordCounts(page)).toEqual([0, 0])
})
