import { readFile } from 'node:fs/promises'
import { test, expect } from '@playwright/test'
import { expectAccessibleTextContrast } from './contrast'
import { openApp, openArrival } from './helpers'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }
import positive from '../src/models/catalog/positive.json' with { type: 'json' }
import negative from '../src/models/catalog/negative-low.json' with { type: 'json' }

test.describe('Word Ladder confirmation', () => {
  test.use({ serviceWorkers: 'block' })
  for (const language of ['en', 'ro'] as const) for (const theme of ['light', 'dark'] as const) {
    const copy = language === 'en' ? en : ro
    const t = copy.wordLadder
    const chosen = language === 'en' ? ['Happy', 'Surprised', 'Disgusted'] : ['Fericit', 'Surprins', 'Dezgustat']
    const branch = language === 'en' ? ['Sad', 'Vulnerable'] : ['Trist', 'Vulnerabil']
    test(`replace an earlier word without duplicates (${language}/${theme})`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 568 })
      await openApp(page, { language, theme })
      await openArrival(page)
      await page.getByTestId('arrival-words').click()
      const button = (label: string, word = '') =>
        page.getByRole('button', { name: label.replace('{word}', word), exact: true })
      const [first, second] = chosen
      const replacement = branch[0]
      for (const word of [first, second]) {
        await button(t.exploreWord, word).click()
        await button(t.useWord, word).click()
      }
      await button(t.compare).click()
      await button(language === 'en' ? 'Start from Happy' : 'Pornește de la Fericit').click()
      await button(t.compareWith, second).click()
      await expect(page.getByText(language === 'en' ? 'Surprised is already selected.' : 'Surprins este deja selectat.')).toBeVisible()
      await button(t.compareWith, replacement).click()
      await expect(button(t.continueWith, [first, second].join(', '))).toBeEnabled()
      await expectAccessibleTextContrast(page, 'Word replacement')
      expect(await page.locator('.app-shell').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
      await button(language === 'en' ? 'Replace Happy with Sad' : 'Înlocuiește Fericit cu Trist').press('Enter')
      const next = button(t.continueWith, [replacement, second].join(', '))
      await expect(next).toBeFocused()
      await expect(next).toBeInViewport()
      await next.click()
      await expect(page.locator('.emotion-heading span')).toHaveText([replacement, second])
    })

    test(`localized self-worth context (${language}/${theme})`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 568 })
      await openApp(page, { language, theme })
      await openArrival(page)
      await page.getByTestId('arrival-words').press('Enter')
      const explore = (word: string) => page.getByRole('button', {
        name: t.exploreWord.replace('{word}', word), exact: true,
      })
      await expect(explore(language === 'en' ? 'Bad' : 'Rău')).toHaveAccessibleDescription(t.stateNotPerson)
      await expect(explore(chosen[0])).toHaveAccessibleDescription('')
      const option = (id: string) => page.locator('#word-option-' + id)
      const hint = language === 'en' ? 'How you feel does not define your worth.' : 'Ce simți nu îți definește valoarea.'
      await option('fearful').tap()
      await option('weak').press('Enter')
      await expect(option('worthless')).toHaveAccessibleDescription(hint)
      await expect(option('insignificant')).toHaveAccessibleDescription(hint)
      await expect(option('small')).toHaveAccessibleDescription('')
      await expect(page.getByText(hint, { exact: true })).toBeVisible()
      await expectAccessibleTextContrast(page, 'Self-worth context')
      await page.getByRole('button', { name: t.backLevel, exact: true }).tap()
      await option('insecure').tap()
      await expect(option('inferior')).toHaveAccessibleDescription(hint)
      expect(await page.locator('.app-shell').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
    })

    test(`keyboard removal keeps the next action in view (${language}/${theme})`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 568 })
      await openApp(page, { language, theme })
      await openArrival(page)
      await page.getByTestId('arrival-words').press('Enter')
      const button = (label: string, word: string) =>
        page.getByRole('button', { name: label.replace('{word}', word), exact: true })
      const remove = (word: string) => button(copy.selectionBar.removeWord, word)
      for (const word of chosen) {
        await button(t.exploreWord, word).press('Enter')
        await button(t.useWord, word).press('Enter')
      }
      await remove(chosen[1]).press('Enter')
      await expect(remove(chosen[2])).toBeFocused()
      await expect(remove(chosen[2])).toBeInViewport({ ratio: 1 })
      await remove(chosen[0]).press('Enter')
      await expect(remove(chosen[2])).toBeFocused()
      await page.keyboard.press('Enter')
      const origin = button(t.exploreWord, chosen[2])
      await expect(origin).toBeFocused()
      await expect(origin).toBeInViewport({ ratio: 1 })
    })

    test(`removed branch stays out of the journal and export (${language}/${theme})`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 568 })
      await openApp(page, { language, theme })
      await openArrival(page)
      await page.getByTestId('arrival-words').press('Enter')
      const button = (label: string, word = '') =>
        page.getByRole('button', { name: label.replace('{word}', word), exact: true })
      const happy = chosen[0]
      const [sad, vulnerable] = branch
      await button(t.exploreWord, happy).press('Enter')
      await button(t.useWord, happy).press('Enter')
      await button(t.exploreWord, happy).press('Enter')
      await button(copy.selectionBar.removeWord, happy).press('Enter')
      await expect(page.locator('.word-ladder .primary-button')).toHaveCount(0)
      await expect(page.locator('.word-options button:focus')).toBeInViewport()
      await button(t.useWord, happy).click()
      await button(t.exploreWord, sad).click()
      await button(t.exploreWord, vulnerable).click()
      await button(t.useWord, vulnerable).click()
      await button(t.exploreWord, happy).click()
      await button(copy.selectionBar.removeWord, happy).press('Enter')
      await expect(button(copy.selectionBar.removeWord, vulnerable)).toBeFocused()
      await button(t.continueWith, vulnerable).click()
      await button(copy.reflectionScreen.done).click()
      await expect(page.getByTestId('today-screen')).toBeVisible()
      await page.reload()
      await button(copy.navigation.journal).click()
      await expect(page.locator('.journal-list button strong')).toHaveText([vulnerable])
      await button(copy.navigation.settings).click()
      await button(copy.settingsScreen.privacy).click()
      const downloaded = page.waitForEvent('download')
      await button(copy.privacyData.export).click()
      const { sessions } = JSON.parse(await readFile(await (await downloaded).path(), 'utf8'))
      expect(sessions).toMatchObject([{
        selections: [{ emotionId: 'vulnerable' }],
        results: [{ id: 'vulnerable', hierarchyPath: [{ en: 'Sad' }, { en: 'Vulnerable' }] }],
      }])
    })

    for (const action of ['remove', 'repeat'] as const) {
      test(`word choices survive navigation: ${action} (${language}/${theme})`, async ({ page }) => {
        await page.setViewportSize({ width: 320, height: 568 })
        await openApp(page, { language, theme })
        await openArrival(page)
        await page.getByTestId('arrival-words').click()
        const button = (label: string, word = '') =>
          page.getByRole('button', { name: label.replace('{word}', word), exact: true })
        const playful = language === 'en' ? 'Playful' : 'Jucăuș'
        const leaf = language === 'en' ? 'Energized' : 'Entuziasmat'
        const pickLeaf = async () => {
          await button(t.exploreWord, chosen[0]).click()
          await button(t.exploreWord, playful).click()
          await button(t.selectWord, leaf).click()
        }
        await pickLeaf()
        if (action === 'remove') {
          await button(t.exploreWord, chosen[1]).click()
          await button(t.useWord, chosen[1]).click()
          for (const word of branch) await button(t.exploreWord, word).click()
          await button(copy.selectionBar.removeWord, chosen[1]).click()
          await expect(button(t.selectWord, language === 'en' ? 'Helpless' : 'Neajutorat')).toBeVisible()
          for (const word of [...branch].reverse()) {
            await button(t.backLevel).press('Enter')
            await expect(button(t.exploreWord, word)).toBeFocused()
            await expect(button(copy.selectionBar.removeWord, chosen[1])).toHaveCount(0)
          }
        } else {
          await pickLeaf()
        }
        await expect(button(copy.selectionBar.removeWord, leaf)).toHaveCount(1)
        await expect(page.locator('.checkin-step span').last()).toHaveText('1')
        await button(t.continueWith, leaf).click()
        await button(copy.reflectionScreen.done).click()
        await expect(page.getByTestId('today-screen')).toBeVisible()
        await page.reload()
        await button(copy.navigation.journal).click()
        await page.locator('.journal-list button').click()
        const detail = page.getByTestId('session-detail-screen')
        await expect(detail.getByText(leaf, { exact: true })).toBeVisible()
        await expect(detail).not.toContainText(chosen[1])
      })
    }

    test(`back restores category focus at each level (${language}/${theme})`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 568 })
      await openApp(page, { language, theme })
      await openArrival(page)
      await page.getByTestId('arrival-words').press('Enter')
      const explore = (word: string) => page.getByRole('button', {
        name: t.exploreWord.replace('{word}', word), exact: true,
      })
      const back = page.getByRole('button', { name: t.backLevel, exact: true })
      await expect(page.getByTestId('words-screen')).toBeVisible()
      await expect(page.getByRole('list', { name: t.level }).locator(':focus')).toHaveCount(0)
      for (const word of branch) {
        await explore(word).press('Enter')
        await back.press('Enter')
        await expect(explore(word)).toBeFocused()
        await expect(explore(word)).toBeInViewport({ ratio: 1 })
        await page.keyboard.press('Enter')
        await expect(page.getByRole('button', { name: t.continueWith.replace('{word}', word), exact: true })).toBeFocused()
      }
    })

    test(`focus follows explicit word choices without submitting (${language}/${theme})`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 568 })
      await openApp(page, { language, theme })
      await openArrival(page)
      await page.getByTestId('arrival-words').click()
      const button = (label: string, word: string) =>
        page.getByRole('button', { name: label.replace('{word}', word), exact: true })
      const leaf = language === 'en' ? 'Helpless' : 'Neajutorat'
      await button(t.exploreWord, chosen[0]).click()
      await button(t.useWord, chosen[0]).press('Enter')
      const first = button(t.continueWith, chosen[0])
      await expect(first).toBeFocused()
      await expect(first).toBeInViewport({ ratio: 1 })
      for (const word of branch) await button(t.exploreWord, word).click()
      const select = button(t.selectWord, leaf)
      if (theme === 'dark') await select.tap()
      else await select.press('Space')
      const both = button(t.continueWith, [chosen[0], leaf].join(', '))
      await expect(both).toBeFocused()
      await expect(both).toBeInViewport({ ratio: 1 })
      await page.keyboard.press('Enter')
      await expect(page.getByTestId('reflection-screen')).toBeVisible()
    })

    for (const [first, second] of [[positive.happy, negative.sad], [negative.sad, positive.happy]]) {
      test(`equal meanings with ${first.id} first (${language}/${theme})`, async ({ page }, testInfo) => {
        await page.setViewportSize({ width: 320, height: 568 })
        await openApp(page, { language, theme })
        await openArrival(page)
        await page.getByTestId('arrival-words').click()
        const button = (name: string) => page.getByRole('button', { name, exact: true })
        const names = [first.label[language], second.label[language]]
        await button(t.exploreWord.replace('{word}', names[0])).click()
        await button(t.useWord.replace('{word}', names[0])).click()
        await button(t.exploreWord.replace('{word}', names[1])).click()
        await button(t.continueWith.replace('{word}', names.join(', '))).click()
        const reflection = copy.reflectionScreen
        await button(reflection.partly).click()
        await expect(page.locator('.meaning-block')).toHaveCount(0)
        await button(reflection.exploreMore).click()
        await expect(page.getByRole('heading', { name: reflection.possibleMeanings })).toBeVisible()
        const labels = page.locator('.meaning-block summary')
        await expect(labels).toHaveText(names)
        const descriptions = [first, second].map(entry => page.getByText(entry.description[language], { exact: true }))
        for (const description of descriptions) await expect(description).toBeHidden()
        await labels.last().press('Enter')
        await expect(labels.last()).toBeFocused()
        await expect(descriptions[1]).toBeVisible()
        await expect(descriptions[0]).toBeHidden()
        await labels.first().click()
        for (const description of descriptions) await expect(description).toBeVisible()
        await expectAccessibleTextContrast(page, 'multiple meanings')
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
        await page.locator('.meaning-block').screenshot({ path: testInfo.outputPath('meanings.png') })
        await labels.last().click()
        await expect(descriptions[1]).toBeHidden()
        await expect(descriptions[0]).toBeVisible()
        await button(reflection.done).click()
        await expect(page.getByTestId('today-screen')).toBeVisible()
      })
    }

    test(`previews exactly what reaches the journal (${language}/${theme})`, async ({ page }) => {
      await openApp(page, { language, theme })
      await openArrival(page)
      await page.getByTestId('arrival-words').click()
      const button = (name: string) => page.getByRole('button', { name, exact: true })
      const explore = (word: string) => button(t.exploreWord.replace('{word}', word)).click()
      for (const word of chosen) {
        await explore(word)
        await button(t.useWord.replace('{word}', word)).click()
      }
      for (const word of branch) await explore(word)
      const expected = [...chosen, branch[1]].join(', ')
      const action = page.locator('.word-stop-choice button')
      const label = t.continueWith.replace('{word}', expected)
      await expect(action).toHaveAccessibleName(label)
      await expect(action).toHaveText(label)
      for (const width of theme === 'dark' ? [393, 320] : [320, 393]) {
        await page.setViewportSize({ width, height: 640 })
        expect(await action.evaluate(el => {
          const box = el.getBoundingClientRect()
          return box.left >= 0 && box.right <= innerWidth && el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight
        })).toBe(true)
      }
      await action.click()
      await expect(page.locator('.session-save-status')).toContainText(copy.reflectionScreen.baseSaved)
      await page.reload()
      await button(copy.navigation.journal).click()
      const row = page.locator('.journal-list button')
      await expect(row.locator('strong')).toHaveText(chosen.join(', ') + ' +1')
      await row.click()
      await expect(page.getByTestId('session-detail-screen').getByText(expected, { exact: true })).toBeVisible()
    })
  }
})

test.describe('Word Ladder route', () => {
  test('protects the draft and returns one hierarchy level at a time', async ({ page }) => {
    await openApp(page)
    await openArrival(page)
    await page.getByTestId('arrival-words').click()

    await expect(page.getByRole('button', { name: 'Settings' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Back' })).toBeVisible()
    await page.getByRole('button', { name: 'Explore more specific words under Happy' }).click()
    await page.getByRole('button', { name: 'Explore more specific words under Playful' }).click()
    await expect(page.getByText('This word can be your answer')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Continue with Playful' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Choose Happy as the answer' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Choose Playful as the answer' })).toBeVisible()

    await page.getByRole('button', { name: 'Back one level' }).click()
    await expect(page.getByRole('button', { name: 'Choose Happy as the answer' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Choose Playful as the answer' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Explore more specific words under Playful' })).toBeVisible()

    await page.getByRole('button', { name: 'Back one level' }).click()
    await expect(page.getByRole('button', { name: 'Explore more specific words under Happy' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Back one level' })).toHaveCount(0)
  })

  test('finishes from an intermediary word with one explicit action', async ({ page }) => {
    await openApp(page)
    await openArrival(page)
    await page.getByTestId('arrival-words').click()
    await page.getByRole('button', { name: 'Explore more specific words under Happy' }).click()
    await page.getByRole('button', { name: 'Explore more specific words under Playful' }).click()
    await page.getByRole('button', { name: 'Continue with Playful' }).click()

    await expect(page.getByTestId('reflection-screen')).toBeVisible()
    await expect(page.locator('.emotion-heading')).toContainText('Playful')
    await expect(page.locator('.session-save-status')).toContainText('Reflection saved')
  })

  test('selects a broad path level and keeps Reflection interruption-free', async ({ page }) => {
    await openApp(page)
    await openArrival(page)
    await page.getByTestId('arrival-words').click()
    await page.getByRole('button', { name: 'Explore more specific words under Happy' }).click()
    await page.getByRole('button', { name: 'Explore more specific words under Playful' }).click()
    await page.getByRole('button', { name: 'Choose Happy as the answer' }).click()

    const selected = page.getByRole('region', { name: 'Selected words' })
    await expect(selected).toContainText('Happy')
    await page.getByRole('button', { name: 'Compare nearby words' }).click()
    await page.getByRole('button', { name: 'Compare with Sad' }).click()
    const comparison = page.getByRole('group', { name: 'Happy and Sad' })
    await expect(comparison).toContainText('Happy')
    await expect(comparison).toContainText('Sad')
    await expect(page.getByText('Notice which description, if either, feels closer.')).toBeVisible()
    const action = page.getByRole('button', { name: 'Continue with Happy' })
    const comparisonBox = await page.getByRole('region', { name: 'Compare nearby words' }).boundingBox()
    const actionBox = await action.boundingBox()
    expect(actionBox!.y).toBeGreaterThanOrEqual(comparisonBox!.y + comparisonBox!.height - 1)
    await expect(action).toBeEnabled()
    await action.click()

    await expect(page.getByTestId('reflection-screen')).toBeVisible()
    await expect(page.locator('.emotion-heading')).toContainText('Happy')
    await expect(page.getByRole('button', { name: 'Settings' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Back' })).toBeVisible()
  })

  test('compares a selected intermediary only within its complete sibling group', async ({ page }) => {
    await openApp(page)
    await openArrival(page)
    await page.getByTestId('arrival-words').click()
    await page.getByRole('button', { name: 'Explore more specific words under Happy' }).click()
    await page.getByRole('button', { name: 'Explore more specific words under Playful' }).click()
    await page.getByRole('button', { name: 'Choose Playful as the answer' }).click()

    await page.getByRole('button', { name: 'Compare nearby words' }).click()
    await expect(page.getByRole('button', { name: 'Compare with Sad' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Compare with Content' }).click()

    const comparison = page.getByRole('group', { name: 'Playful and Content' })
    await expect(comparison).toContainText('Playful')
    await expect(comparison).toContainText('Content')
    await expect(page.getByRole('button', { name: 'Continue with Playful' })).toBeEnabled()
    const overflow = await page.locator('.app-shell').evaluate((element) => element.scrollWidth - element.clientWidth)
    expect(overflow).toBeLessThanOrEqual(1)
  })

  test('does not offer comparison for a leaf group without complete reviewed descriptions', async ({ page }) => {
    await openApp(page)
    await openArrival(page)
    await page.getByTestId('arrival-words').click()
    await page.getByRole('button', { name: 'Explore more specific words under Happy' }).click()
    await page.getByRole('button', { name: 'Explore more specific words under Playful' }).click()
    await page.getByRole('button', { name: 'Select Energized' }).click()

    await expect(page.getByRole('button', { name: 'Compare nearby words' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Continue with Energized' })).toBeEnabled()
  })

  test('localizes hierarchy controls and stays within the mobile viewport', async ({ page }) => {
    await openApp(page, { language: 'ro', theme: 'dark' })
    await openArrival(page)
    await page.getByTestId('arrival-words').click()
    await page.getByRole('button', { name: 'Explorează cuvinte mai precise sub Fericit' }).click()

    await expect(page.getByRole('button', { name: 'Alege Fericit ca răspuns' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Înapoi cu un nivel' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Explorează cuvinte mai precise sub Jucăuș' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Mulțumit' })).toBeVisible()
    await page.getByRole('button', { name: 'Alege Fericit ca răspuns' }).click()
    await page.getByRole('button', { name: 'Compară cuvinte apropiate' }).click()
    await page.getByRole('button', { name: 'Compară cu Trist' }).click()
    await expect(page.getByRole('group', { name: 'Fericit și Trist' })).toBeVisible()
    await expectAccessibleTextContrast(page, 'Romanian Word Ladder comparison')
    const overflow = await page.locator('.app-shell').evaluate((element) => element.scrollWidth - element.clientWidth)
    expect(overflow).toBeLessThanOrEqual(1)
    const comparisonButton = await page.getByRole('button', { name: 'Compară cu Trist' }).boundingBox()
    expect(comparisonButton!.height).toBeGreaterThanOrEqual(44)
  })

  test('keeps stopping prominent and comparison reversible on a narrow screen', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await openApp(page, { language: 'ro', theme: 'dark' })
    await openArrival(page)
    await page.getByTestId('arrival-words').click()
    await page.getByRole('button', { name: 'Explorează cuvinte mai precise sub Fericit' }).click()
    await page.getByRole('button', { name: 'Explorează cuvinte mai precise sub Jucăuș' }).click()

    const stopAction = page.getByRole('button', { name: 'Continuă cu Jucăuș' })
    await expect(stopAction).toBeFocused()
    await expect(stopAction).toHaveAccessibleDescription('Sau alege mai jos un cuvânt mai precis.')

    const stopBox = await page.getByRole('region', {
      name: 'Acest cuvânt poate fi răspunsul tău: Jucăuș',
    }).boundingBox()
    const choicesBox = await page.getByRole('list', { name: 'Alege o direcție' }).boundingBox()
    expect(stopBox!.y + stopBox!.height).toBeLessThanOrEqual(choicesBox!.y + 1)

    await page.getByRole('button', { name: 'Alege Jucăuș ca răspuns' }).click()
    const selected = page.getByRole('region', { name: 'Cuvinte alese' })
    await expect(selected).toContainText('Jucăuș')

    await page.getByRole('button', { name: 'Compară cuvinte apropiate' }).click()
    const contentOption = page.getByRole('button', { name: 'Compară cu Mulțumit' })
    await contentOption.click()
    await expect(contentOption).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('group', { name: 'Jucăuș și Mulțumit' })).toBeVisible()
    await expect(selected).toContainText('Jucăuș')
    await expect(selected).not.toContainText('Mulțumit')
    await expect(page.getByRole('button', { name: 'Continuă cu Jucăuș' })).toBeEnabled()

    const overflow = await page.locator('.app-shell').evaluate((element) => element.scrollWidth - element.clientWidth)
    expect(overflow).toBeLessThanOrEqual(1)
  })
})
