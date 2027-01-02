import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { seedHistory } from '../e2e-performance/history-browser'
import { expectAccessibleTextContrast } from './contrast'
import { completeQuick, finishReflection, openApp, openChestWarmthSuggestions, revealRecent } from './helpers'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }

test.use({ viewport: { width: 320, height: 568 }, serviceWorkers: 'block' })

for (const language of ['en', 'ro'] as const) for (const theme of ['light', 'dark'] as const) {
  const copy = language === 'en' ? en : ro
  const t = copy.reflectionScreen
  const summary = copy.journalScreen.relationship.groupPartial

  test(`reflection choices and actions fit together without scrolling (${language}/${theme})`, async ({ page }) => {
    await openChestWarmthSuggestions(page, language, theme)
    const saved = page.getByTestId('session-save-status')
    await expect(saved).toHaveText(t.baseSaved)
    const choices = page.locator('.result-choice')
    const done = page.getByRole('button', { name: t.done, exact: true })
    const explore = page.getByTestId('reflection-explore-more')
    const checkLayout = async () => {
      await expect(done).toBeInViewport({ ratio: 1 })
      await expect(explore).toBeInViewport({ ratio: 1 })
      await expect(saved).toBeInViewport({ ratio: 1 })
      await expect(page.locator('.result-options')).toBeInViewport({ ratio: 1 })
      await expect(page.locator('.fit-check')).toBeInViewport({ ratio: 1 })
      expect(await page.getByRole('main').evaluate(el => el.scrollTop)).toBe(0)
      expect(await choices.evaluateAll(labels => labels.every(label =>
        label.getBoundingClientRect().height >= 48 && label.scrollWidth <= label.clientWidth))).toBe(true)
    }
    await checkLayout()
    await choices.last().tap()
    await expect(page.getByRole('checkbox').last()).toBeChecked()
    await expect(page.getByRole('group', { name: t.selectedFit })).toBeVisible()
    await checkLayout()
    await expectAccessibleTextContrast(page, 'selected reflection')
    await choices.evaluateAll(labels => {
      for (const label of labels) label.style.fontSize = '32px'
    })
    expect(await page.getByRole('main').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
    await expect(page.getByRole('checkbox').last()).toBeChecked()
    await done.tap()
    await expect(page.getByTestId('today-screen')).toBeVisible()
  })

  test(`older named no remains tentative across history and unchanged in export (${language}/${theme})`, async ({ page, baseURL }) => {
    await seedHistory(page, baseURL!, 1, language, theme)
    const original = await page.evaluate(() => new Promise<unknown>((resolve, reject) => {
      const request = indexedDB.open('emot-id-sessions')
      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        const db = request.result
        const tx = db.transaction('sessions', 'readwrite')
        const cursor = tx.objectStore('sessions').openCursor()
        cursor.onsuccess = () => {
          const row = cursor.result!
          const record = { ...row.value, reflectionAnswer: 'no' }
          row.update(record)
          tx.oncomplete = () => { db.close(); resolve(record) }
        }
        tx.onabort = () => { db.close(); reject(tx.error) }
      }
    }))
    await page.reload()
    await revealRecent(page)
    await expect(page.locator('.recent-thread')).toContainText(t.legacyNo)
    const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
    await click(copy.navigation.journal)
    const row = page.locator('.journal-list button')
    await expect(row).toContainText(t.legacyNo)
    await row.click()
    const detail = page.getByTestId('session-detail-screen')
    await expect(detail.getByText(language === 'en' ? 'Initial choice' : 'Alegerea inițială', { exact: true })).toBeVisible()
    await expect(detail).toContainText(t.legacyNo)
    await expect(detail).not.toContainText(copy.sessionDetail.rejectedChoice)
    await click(copy.navigation.settings)
    await click(copy.settingsScreen.privacy)
    const [file] = await Promise.all([page.waitForEvent('download'), click(copy.privacyData.export)])
    expect(JSON.parse(await readFile(await file.path(), 'utf8')).sessions).toEqual([original])
  })

  test(`old answers without prompt provenance retain their wording (${language}/${theme})`, async ({ page, baseURL }) => {
    await seedHistory(page, baseURL!, 5, language, theme)
    await page.getByRole('button', { name: copy.navigation.journal, exact: true }).click()
    const rows = page.locator('.journal-list button')
    const detail = page.getByTestId('session-detail-screen')
    // Fixture rows 2 and 4 predate group prompts; row 3 has automatic checkbox fit.
    const oldNo = language === 'ro' ? 'Nu prea' : 'Not really'
    for (const [index, answer] of [[2, t.yes], [4, oldNo], [3, null]] as const) {
      await expect(rows).toHaveCount(5)
      if (index === 4) await expect(rows.nth(index)).toContainText(oldNo)
      await rows.nth(index).click()
      await expect(detail).toBeVisible()
      if (index === 4) await expect(detail).not.toContainText(copy.sessionDetail.relationship.rejected)
      await expect(detail.getByText(copy.sessionDetail.groupFit, { exact: true })).toHaveCount(0)
      if (answer) await expect(detail.getByText(answer, { exact: true })).toBeVisible()
      else await expect(detail.getByText(copy.sessionDetail.fit, { exact: true })).toHaveCount(0)
      await page.goBack()
    }
  })

  for (const answer of ['yes', 'no'] as const) {
    test(`group answer ${answer} survives reload (${language}/${theme})`, async ({ page }) => {
      await openChestWarmthSuggestions(page, language, theme)
      const words = await page.locator('.result-choice strong').allTextContents()
      expect(words).toHaveLength(4)
      const preview = words.slice(0, 3).join(', ') + ' +1'
      const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
      await click(t.groupAnswers[answer])
      await click(answer === 'no' ? t.finishWithoutLabel : t.done)
      await revealRecent(page)
      await expect(page.locator('.recent-thread strong')).toContainText(preview)
      await page.reload()
      await click(copy.navigation.journal)
      const row = page.locator('.journal-list button')
      await expect(row.locator('strong')).toContainText(preview)
      await expect(row).toHaveAccessibleName(/\+1/)
      await row.click()
      const detail = page.getByTestId('session-detail-screen')
      await expect(detail.getByText(words.join(', '), { exact: true })).toBeVisible()
      await expect(detail.getByText(copy.sessionDetail.groupFit, { exact: true })).toBeVisible()
      await expect(detail.getByText(t.groupAnswers[answer], { exact: true })).toBeVisible()
      await expect(detail.getByText(t[answer], { exact: true })).toHaveCount(0)
    })
  }

  test(`rejected words retain overflow and rejection after reload (${language}/${theme})`, async ({ page }) => {
    await openApp(page, { language, theme })
    const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
    await click(copy.navigation.explore)
    await page.getByTestId('explore-words').click()
    const words = language === 'en' ? ['Happy', 'Surprised', 'Disgusted', 'Sad'] : ['Fericit', 'Surprins', 'Dezgustat', 'Trist']
    for (const word of words) {
      await click(copy.wordLadder.exploreWord.replace('{word}', word))
      await click(copy.wordLadder.useWord.replace('{word}', word))
    }
    await click(copy.wordLadder.continueWith.replace('{word}', words.join(', ')))
    await click(t.no)
    await click(t.finishWithoutLabel)
    await expect(page.getByTestId('today-screen')).toBeVisible()
    await page.reload()
    const preview = t.initialChoice.replace('{result}', words.slice(0, 3).join(', ') + ' +1')
    await revealRecent(page)
    await expect(page.locator('.recent-thread strong')).toHaveText(preview)
    await click(copy.navigation.journal)
    const row = page.locator('.journal-list button')
    await expect(row.locator('strong')).toHaveText(preview)
    await expect(row).toContainText(copy.journalScreen.relationship.rejected)
    await row.click()
    const detail = page.getByTestId('session-detail-screen')
    await expect(detail.getByText(words.join(', '), { exact: true })).toBeVisible()
    await expect(detail.getByText(t.no, { exact: true })).toBeVisible()
    await expect(detail.getByText(copy.sessionDetail.groupFit)).toHaveCount(0)
  })

  for (const scope of ['checked', 'group'] as const)
  test(`partial fit contributes only to body observations at the summary threshold (${language}/${theme}/${scope})`, async ({ page }) => {
    const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
    for (const answer of ['yes', 'yes', 'partly'] as const) {
      await openChestWarmthSuggestions(page, language, theme)
      const group = scope === 'group' && answer === 'partly'
      if (!group) await page.getByRole('checkbox').first().check()
      await click(group ? t.groupAnswers.partly : t[answer])
      await finishReflection(page)
    }
    await page.reload()
    await click(copy.navigation.journal)
    const rows = page.locator('.journal-list button')
    await expect(rows).toHaveCount(3)
    await expect(rows.first()).toContainText(scope === 'group' ? summary : copy.journalScreen.relationship.partial)
    const patterns = page.getByRole('region', { name: copy.journalScreen.patterns })
    await expect(patterns).toContainText(copy.history.somaticTitle)
    await expect(patterns).toContainText('(3)')
    await expect(patterns.locator('.journal-stats')).toHaveCount(0)
    await expect(patterns.getByText(copy.history.valenceTitle)).toHaveCount(0)

    await click(copy.navigation.today)
    await completeQuick(page)
    await finishReflection(page)
    await click(copy.navigation.journal)
    await expect(rows).toHaveCount(4)
    await expect(patterns.locator('.journal-stats strong').first()).toHaveText('3')
    // Body suggestions have no numeric valence, even when confirmed.
    await expect(patterns.getByText(copy.history.valenceTitle)).toHaveCount(0)
    await expect(patterns.locator('.pattern-words b')).toHaveText(['2', '1'])
  })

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

  test(`partial fit applies to the whole group after reload (${language}/${theme})`, async ({ page }, testInfo) => {
    await openChestWarmthSuggestions(page, language, theme)
    const words = await page.locator('.result-choice strong').allTextContents()
    expect(words).toHaveLength(4)
    const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
    const group = page.getByRole('group', { name: language === 'ro'
      ? 'Câte dintre aceste cuvinte ți se potrivesc?' : 'How many of these words fit?' })
    const labels = language === 'ro' ? ['Toate', 'Unele', 'Niciunul'] : ['All', 'Some', 'None']
    await expect(group.getByRole('button')).toHaveText(labels)
    await group.getByRole('button', { name: labels[2] }).press('Enter')
    await expect(page.getByText(t.mismatchTitle)).toBeVisible()
    await expect(page.getByRole('button', { name: t.exploreMore })).toHaveCount(0)
    await group.getByRole('button', { name: labels[1] }).press('Enter')
    await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(0)
    await expect(page.getByText(t.mismatchTitle)).toHaveCount(0)
    expect(await group.getByRole('button').evaluateAll(nodes => nodes.every(el => el.scrollWidth <= el.clientWidth))).toBe(true)
    await group.screenshot({ path: testInfo.outputPath('group-fit.png') })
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
    await expect(detail.getByText(t.groupAnswers.partly, { exact: true })).toBeVisible()
    await expect(detail.getByText(copy.sessionDetail.relationship.partial)).toHaveCount(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  })
}
