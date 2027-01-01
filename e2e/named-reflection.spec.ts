import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { completeQuick, openApp, openArrival, pressTab, revealRecent } from './helpers'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }

for (const language of ['en', 'ro'] as const) for (const theme of ['light', 'dark'] as const) {
  const copy = language === 'en' ? en : ro
  test(`partial fit for one word survives exploration (${language}/${theme})`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await openApp(page, { language, theme })
    await completeQuick(page)
    const t = copy.reflectionScreen
    const hint = language === 'en' ? 'This word may capture only part of what you feel.' : 'Cuvântul poate surprinde doar o parte din ce simți.'
    const partly = page.getByRole('button', { name: t.partly, exact: true })
    await partly.tap()
    await expect(page.locator('.fit-response')).toHaveText(hint)
    await page.getByTestId('reflection-explore-more').tap()
    await page.getByRole('button', { name: copy.navigation.back, exact: true }).tap()
    await expect(partly).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.fit-response')).toHaveText(hint)
    await page.getByRole('button', { name: t.done, exact: true }).tap()
    await page.getByRole('button', { name: copy.navigation.journal, exact: true }).tap()
    await expect(page.locator('.journal-list button')).toContainText(copy.journalScreen.relationship.partial)
    await page.getByRole('button', { name: copy.navigation.settings, exact: true }).tap()
    await page.getByRole('button', { name: copy.settingsScreen.privacy, exact: true }).tap()
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: copy.privacyData.export, exact: true }).tap(),
    ])
    const json = await readFile(await download.path(), 'utf8')
    expect(JSON.parse(json).sessions).toMatchObject([{ reflectionAnswer: 'partly', results: [{ id: 'anxiety' }] }])
    expect(json).not.toContain(hint)
  })

  test(`two named words use a plural summary (${language}/${theme})`, async ({ page }) => {
    await openApp(page, { language, theme })
    await openArrival(page)
    await page.getByTestId('arrival-words').click()
    for (const word of language === 'en' ? ['Happy', 'Sad'] : ['Fericit', 'Trist']) {
      await page.getByRole('button', { name: copy.wordLadder.exploreWord.replace('{word}', word) }).click()
      await page.getByRole('button', { name: copy.wordLadder.useWord.replace('{word}', word) }).click()
    }
    await page.locator('.route-action button').click()
    await expect(page.locator('.emotion-heading span')).toHaveCount(2)
    const partly = page.getByRole('button', { name: copy.reflectionScreen.partly, exact: true })
    await partly.tap()
    await expect(page.locator('.fit-response')).toHaveText(copy.reflectionScreen.partlyHint)
    await partly.tap()
    await expect(page.locator('.fit-response')).toHaveCount(0)
    await page.getByRole('button', { name: copy.reflectionScreen.exploreMore }).click()
    await page.getByText(copy.reflectionScreen.needSources).click()
    const needs = page.getByRole('group', { name: copy.reflectionScreen.needPrompt })
    await expect(needs.locator('dt')).toHaveText(language === 'en' ? 'compassion' : 'compasiune')
    await expect(needs.locator('dd')).toHaveText(language === 'en' ? /^sad$/i : /^trist$/i)
    await expect(needs.getByRole('button', { pressed: true })).toHaveCount(0)
    await page.getByRole('button', { name: copy.navigation.back, exact: true }).click()
    await page.getByRole('button', { name: copy.reflectionScreen.done }).click()
    await revealRecent(page)
    await expect(page.locator('.recent-thread')).toContainText(copy.journalScreen.relationship.chosen)
    await page.getByRole('button', { name: copy.navigation.journal, exact: true }).click()
    await expect(page.locator('.journal-list button')).toHaveAccessibleName(new RegExp(copy.journalScreen.relationship.chosen))
  })

  for (const route of ['quick', 'words']) {
    test(`${route} can finish without re-confirming the word (${language}/${theme})`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 568 })
      await openApp(page, { language, theme })
      const word = language === 'en' ? 'Playful' : 'Jucăuș'
      if (route === 'quick') {
        await completeQuick(page)
      } else {
        await openArrival(page)
        await page.getByTestId('arrival-words').click()
        for (const label of [language === 'en' ? 'Happy' : 'Fericit', word]) {
          await page.getByRole('button', { name: copy.wordLadder.exploreWord.replace('{word}', label) }).click()
        }
        await page.getByRole('button', { name: copy.wordLadder.continueWith.replace('{word}', word) }).click()
      }
      const heading = page.getByRole('heading', { level: 1 })
      await expect(heading).toBeFocused()
      await expect(heading).toHaveText(language === 'en' ? 'Your choice' : 'Ce ai ales')
      await expect(page.getByTestId('session-save-status')).toContainText(copy.reflectionScreen.baseSaved)
      const label = route === 'words' ? word : language === 'en' ? 'anxiety' : 'anxietate'
      await expect(page.locator('.emotion-heading')).toContainText(label)
      expect((await page.getByRole('main').innerText()).split(label)).toHaveLength(2)
      const done = page.getByRole('button', { name: copy.reflectionScreen.done })
      await expect(done).toBeInViewport()
      await expect(page.getByTestId('reflection-explore-more')).toBeInViewport()
      await pressTab(page)
      await expect(done).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(page.getByTestId('today-screen')).toBeVisible()
      await page.reload()
      await page.getByRole('button', { name: copy.navigation.journal, exact: true }).click()
      const entry = page.locator('.journal-list button')
      await expect(entry).toHaveCount(1)
      await expect(entry).toContainText(label)
      await expect(entry).toContainText(language === 'en' ? 'Chosen word' : 'Cuvânt ales')
    })
  }
}
