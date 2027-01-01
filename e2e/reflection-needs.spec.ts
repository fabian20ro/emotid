import { test, expect } from '@playwright/test'
import { chooseWordOption, completeQuick, finishReflection, openApp, openArrival, openChestWarmthSuggestions, recordCounts } from './helpers'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }

for (const language of ['en', 'ro'] as const) for (const theme of ['light', 'dark'] as const) {
  test(`single meaning names only the chosen suggestion: ${language} ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await openApp(page, { language, theme, saveSessions: false })
    await openArrival(page)
    await page.getByTestId('arrival-body').click()
    const copy = language === 'en' ? en : ro
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await button(language === 'en' ? 'Chest' : 'Piept').click()
    await button(language === 'en' ? 'Constriction' : 'Constricție').click()
    await page.getByRole('button', { name: /moderate|moderată/i }).click()
    await page.locator('.route-action button').click()
    for (const index of [1, 0]) {
      const words = page.getByRole('checkbox')
      if (index === 0) await words.nth(1).uncheck()
      await words.nth(index).check()
      const word = await page.locator('.result-choice strong').nth(index).innerText()
      await button(copy.reflectionScreen.exploreMore).click()
      const title = language === 'en' ? `A possible meaning of “${word}”` : `Un posibil sens pentru „${word}”`
      await expect(page.locator('.meaning-block h2')).toHaveText(title)
      await expect(page.locator('.meaning-block p')).toHaveCount(1)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
      await button(copy.navigation.back).click()
    }
  })

  for (const save of [true, false]) {
    test(`compatible word keeps a chosen need (save=${save}/${language}/${theme})`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 568 })
      await openChestWarmthSuggestions(page, language, theme, save)
      const copy = language === 'en' ? en : ro
      const t = copy.reflectionScreen
      const need = language === 'en' ? 'safe connection' : 'conexiune sigură'
      const button = (name: string) => page.getByRole('button', { name, exact: true })
      const words = page.getByRole('checkbox')
      await words.first().check()
      for (const name of [t.exploreMore, need, copy.navigation.back]) await button(name).click()
      await words.nth(1).check()
      await button(t.exploreMore).click()
      await expect(button(need)).toHaveAttribute('aria-pressed', 'true')
      await expect(button(t.done)).toHaveAccessibleDescription(save ? t.journalNeed.replace('{need}', need) : '')
      await button(t.done).click()
      await expect(page.getByTestId('today-screen')).toBeVisible()
      await page.reload()
      await expect(page.getByTestId('today-screen')).toBeVisible()
      if (!save) {
        expect(await recordCounts(page)).toEqual([0, 0])
        return
      }
      await button(copy.navigation.journal).click()
      await page.locator('.journal-list button').click()
      await expect(page.getByTestId('session-detail-screen')).toContainText(need)
    })
  }

  test(`need sources follow checked words without preselection (${language}/${theme})`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await openChestWarmthSuggestions(page, language, theme)
    const copy = language === 'en' ? en : ro
    const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
    const needs = page.getByRole('group', { name: copy.reflectionScreen.needPrompt })
    const toggle = needs.locator('summary')
    const sources = needs.locator('dd')
    const words = page.getByRole('checkbox')
    const explore = () => click(copy.reflectionScreen.exploreMore)
    const back = () => click(copy.navigation.back)
    await explore()
    await expect(sources).toBeHidden()
    await toggle.press('Enter')
    await expect(toggle).toBeFocused()
    await expect(sources).toBeVisible()
    await expect(needs.locator('dt')).toHaveText(language === 'en' ? 'safe connection' : 'conexiune sigură')
    await expect(sources).toHaveText(language === 'en' ? 'love, Tenderness' : 'iubire, tandrețe')
    await expect(needs.getByRole('button', { pressed: false })).toHaveCount(1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
    await needs.screenshot({ path: testInfo.outputPath('need-sources.png') })
    await toggle.press('Space')
    await expect(sources).toBeHidden()
    await back()
    await words.first().check()
    await explore()
    await expect(needs).toBeVisible()
    await expect(page.locator('.meaning-block')).toHaveCount(0)
    await expect(toggle).toHaveCount(0)
    await back()
    await words.nth(1).check()
    await explore()
    await toggle.click()
    await expect(sources).toHaveText(language === 'en' ? 'love' : 'iubire')
    await back()
    await words.first().uncheck()
    await words.last().check()
    await explore()
    await expect(page.getByTestId('reflection-exploration-screen')).toBeVisible()
    await expect(needs).toHaveCount(0)
  })
}

async function completeAffectAt(
  page: import('@playwright/test').Page,
  emotionId: string,
  position: { x: number; y: number },
) {
  await openArrival(page)
  await page.getByTestId('arrival-affect').click()
  const plot = page.getByTestId('dimensional-plot-container').locator('svg')
  const box = await plot.boundingBox()
  expect(box).not.toBeNull()
  await plot.click({
    position: { x: box!.width * position.x, y: box!.height * position.y },
    force: true,
  })
  const suggestion = page.getByTestId(`dimensional-suggestion-chip-${emotionId}`)
  await expect(suggestion).toBeVisible()
  await suggestion.click()
  await page.getByRole('button', { name: 'Reflect on these words' }).click()
  await expect(page.getByTestId('reflection-screen')).toBeVisible()
}

async function completePlutchikPair(
  page: import('@playwright/test').Page,
  firstId: string,
  secondId: string,
  resultId: string,
) {
  await page.getByRole('button', { name: 'Explore' }).click()
  await page.getByTestId('explore-plutchik').click()
  await page.getByTestId(`plutchik-emotion-${firstId}`).click()
  await page.getByTestId(`plutchik-emotion-${secondId}`).click()
  await expect(page.getByTestId('plutchik-combination')).toContainText(
    new RegExp(resultId, 'i'),
  )
  await page.locator('.route-action button').click()
  await expect(page.getByTestId('reflection-screen')).toBeVisible()
}

async function completeWordPath(
  page: import('@playwright/test').Page,
  path: string[],
  result: string,
) {
  await openArrival(page)
  await page.getByTestId('arrival-words').click()
  for (const word of path) await chooseWordOption(page, word)
  await page.getByRole('button', { name: `Continue with ${result}`, exact: true }).click()
  await expect(page.getByTestId('reflection-screen')).toBeVisible()
}

test('reveals a newly reviewed Quick need only after explicit exploration', async ({ page }) => {
  await openApp(page)
  await completeQuick(page, 'anger')

  const needs = page.getByRole('group', { name: 'What might help most right now?' })
  await expect(needs).toHaveCount(0)
  await page.getByRole('button', { name: 'Explore further' }).click()
  await expect(needs.getByRole('button', { name: 'boundaries', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'A possible meaning' })).toBeVisible()
  const description = page.getByText(/mobilized energy around a perceived obstacle/i)
  await expect(description).toHaveCount(1)
  await expect(page.getByText('More context')).toHaveCount(0)
  await expect(description).toHaveCount(1)
})

test('reveals reviewed Affect guidance only after explicit exploration', async ({ page }) => {
  await openApp(page)
  await completeAffectAt(page, 'afraid', { x: 0.24, y: 0.19 })

  const needs = page.getByRole('group', { name: 'What might help most right now?' })
  await expect(needs).toHaveCount(0)
  await page.getByRole('button', { name: 'Explore further' }).click()
  await expect(needs.getByRole('button', { name: 'a sense of safety', exact: true })).toBeVisible()
})

test('keeps reviewed no-suggestion Affect guidance absent during exploration', async ({ page }) => {
  await openApp(page)
  await completeAffectAt(page, 'happy', { x: 0.76, y: 0.32 })

  await page.getByRole('button', { name: 'Explore further' }).click()
  await expect(page.getByRole('group', { name: 'What might help most right now?' })).toHaveCount(0)
})

test('reveals reviewed Plutchik guidance only after explicit exploration', async ({ page }) => {
  await openApp(page)
  await completePlutchikPair(page, 'joy', 'trust', 'love')

  const needs = page.getByRole('group', { name: 'What might help most right now?' })
  await expect(needs).toHaveCount(0)
  await page.getByRole('button', { name: 'Explore further' }).click()
  await expect(needs.getByRole('button', { name: 'safe connection', exact: true })).toBeVisible()
})

test('keeps reviewed no-suggestion Plutchik guidance absent during exploration', async ({ page }) => {
  await openApp(page)
  await completePlutchikPair(page, 'joy', 'anticipation', 'optimism')

  await page.getByRole('button', { name: 'Explore further' }).click()
  await expect(page.getByRole('group', { name: 'What might help most right now?' })).toHaveCount(0)
})

test('reveals reviewed Word Ladder guidance only after explicit exploration', async ({ page }) => {
  await openApp(page)
  await completeWordPath(page, ['Fearful'], 'Fearful')

  const needs = page.getByRole('group', { name: 'What might help most right now?' })
  await expect(needs).toHaveCount(0)
  await page.getByRole('button', { name: 'Explore further' }).click()
  await expect(needs.getByRole('button', { name: 'a sense of safety', exact: true })).toBeVisible()
})

test('keeps reviewed no-suggestion Word Ladder guidance absent during exploration', async ({ page }) => {
  await openApp(page)
  await completeWordPath(page, ['Happy', 'Playful'], 'Playful')

  await page.getByRole('button', { name: 'Explore further' }).click()
  await expect(page.getByRole('group', { name: 'What might help most right now?' })).toHaveCount(0)
})

test('chooses one of several inferred needs and persists it to Journal', async ({ page }) => {
  await openApp(page)
  await openArrival(page)
  await page.getByTestId('arrival-words').click()

  const choose = async (name: string) => chooseWordOption(page, name)

  await choose('Sad')
  await choose('despair')
  await choose('grief')
  await choose('Bad')
  await choose('Stressed')
  await choose('Tense')
  await page.locator('.route-action button').click()

  await expect(page.getByRole('group', { name: 'What might help most right now?' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Explore further' }).click()
  const needs = page.getByRole('group', { name: 'What might help most right now?' })
  const support = needs.getByRole('button', { name: 'support', exact: true })
  const physicalEase = needs.getByRole('button', { name: 'physical ease', exact: true })
  await expect(support).toHaveAttribute('aria-pressed', 'false')
  await expect(physicalEase).toHaveAttribute('aria-pressed', 'false')

  await physicalEase.scrollIntoViewIfNeeded()
  const careBox = await physicalEase.boundingBox()
  const groupBox = await needs.boundingBox()
  expect(careBox!.height).toBeGreaterThanOrEqual(48)
  expect(careBox!.x).toBeGreaterThanOrEqual(groupBox!.x - 1)
  expect(careBox!.x + careBox!.width).toBeLessThanOrEqual(groupBox!.x + groupBox!.width + 1)

  await physicalEase.focus()
  await page.keyboard.press('Enter')
  await expect(physicalEase).toHaveAttribute('aria-pressed', 'true')
  await expect(support).toHaveAttribute('aria-pressed', 'false')
  await finishReflection(page)

  await page.getByRole('button', { name: 'Journal', exact: true }).click()
  await page.getByRole('button', { name: /open reflection:.*grief.*tense/i }).click()
  await expect(page.getByTestId('session-detail-screen')).toContainText('physical ease')
})
