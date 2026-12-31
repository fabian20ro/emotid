import { expect, test, type Page } from '@playwright/test'
import { holdReads, releaseRead, waitForRead } from './held-reads'
import { openApp, suppressNotifications } from './helpers'
import { seedHistory } from '../e2e-performance/history-browser'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }

test.use({ serviceWorkers: 'block' })

const click = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()
const exercises = (page: Page) => page.getByRole('button', { name: /Open journal exercises/ })

async function saveExercise(page: Page, situation: string) {
  await page.locator('#chain-situation').fill(situation)
  await click(page, 'Save reflection')
  await click(page, 'Done')
  await expect(exercises(page)).toBeVisible()
}

async function openEmptyJournal(page: Page, notifications: boolean) {
  await openApp(page)
  const reader = await page.context().newPage()
  if (!notifications) await suppressNotifications(reader)
  await reader.goto('./')
  await click(reader, 'Journal')
  await expect(reader.getByText(en.journalScreen.emptyTitle)).toBeVisible()
  if (!notifications) await click(reader, 'Explore')
  await click(page, 'Journal')
  await click(page, 'Unpack a moment')
  return reader
}

test('a late exercise read cannot resurrect a deleted exercise', async ({ page }) => {
  const reader = await openEmptyJournal(page, false)
  await saveExercise(page, 'removed')
  await holdReads(reader, 'emot-id-chain-analysis', 2)
  await click(reader, 'Journal')
  await waitForRead(reader)
  await click(reader, 'Explore')
  await exercises(page).click()
  await page.locator('.guided-recent-list button').click()
  await click(page, en.chainAnalysis.deleteOne)
  await page.getByRole('dialog').getByRole('button', { name: en.chainAnalysis.deleteOne }).click()
  await expect(page.getByTestId('chain-entry-detail')).toHaveCount(0)
  await click(reader, 'Journal')
  await waitForRead(reader, 2)
  await releaseRead(reader, 1)
  await expect(reader.getByText(en.journalScreen.emptyTitle)).toBeVisible()
  await releaseRead(reader)
  await reader.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  await expect(reader.getByText(en.journalScreen.emptyTitle)).toBeVisible()
})

for (const notifications of [true, false]) {
  test(`new exercises reach a hydrated journal once, newest first (notifications=${notifications})`, async ({ page }) => {
    const reader = await openEmptyJournal(page, notifications)
    await saveExercise(page, 'first moment')
    if (!notifications) await click(reader, 'Journal')
    await expect(exercises(reader)).toBeVisible()
    await click(reader, 'Explore')
    for (const moment of ['second moment', 'third moment']) {
      await exercises(page).click()
      await click(page, 'Write a new reflection')
      await saveExercise(page, moment)
    }
    await click(reader, 'Journal')
    await exercises(reader).click()
    const rows = reader.locator('.guided-recent-list button')
    await expect(rows).toHaveCount(3)
    await expect(rows).not.toContainText([/moment/])
    for (const [index, moment] of ['third moment', 'second moment', 'first moment'].entries()) {
      await rows.nth(index).click()
      await expect(reader.getByTestId('chain-entry-detail')).toContainText(moment)
      await reader.goBack()
      await expect(rows).toHaveCount(3)
    }
  })

  for (const draft of [false, true]) test(`Forward never renders an exercise deleted in another tab (notifications=${notifications}, draft=${draft})`, async ({ page, context, baseURL }) => {
    if (!notifications) await suppressNotifications(page)
    await seedHistory(page, baseURL!, 2, 'en', 'light')
    const openFirst = async (tab: typeof page, fromDraft = false) => {
      await tab.getByRole('button', { name: 'Journal', exact: true }).click()
      await tab.getByRole('button', { name: /Open journal exercises/ }).click()
      if (fromDraft) {
        await click(tab, en.chainAnalysis.newEntry)
        await tab.locator('#chain-situation').fill('Still writing')
      }
      await tab.locator('.guided-recent-list button').first().click()
      await expect(tab.getByTestId('chain-entry-detail')).toContainText('Synthetic moment 00000')
    }
    await openFirst(page, draft)
    await page.goBack()
    const rows = page.locator('.guided-recent-list button')
    await expect(rows.first()).toBeFocused()
    const other = await context.newPage()
    await other.goto(baseURL!)
    await openFirst(other)
    await other.getByRole('button', { name: en.chainAnalysis.deleteOne }).click()
    await other.getByRole('dialog').getByRole('button', { name: en.chainAnalysis.deleteOne }).click()
    await expect(other.locator('.guided-recent-list button')).toHaveCount(1)
    await page.bringToFront()
    await expect(rows).toHaveCount(notifications ? 1 : 2)
    // Detect even a transient disclosure, not just the final screen.
    await page.evaluate(() => {
      new MutationObserver(records => {
        if (records.some(record => Array.from(record.addedNodes).some(node => node.textContent?.includes('Synthetic moment 00000')))) {
          document.body.dataset.disclosed = 'true'
        }
      }).observe(document.body, { childList: true, subtree: true })
    })
    await page.goForward()
    await expect(page.getByRole('heading', { name: draft ? en.chainAnalysis.title : en.chainAnalysis.recent, exact: true })).toBeFocused()
    if (draft) await expect(page.locator('#chain-situation')).toHaveValue('Still writing')
    await expect(rows).toHaveCount(1)
    await rows.first().click()
    await expect(page.getByTestId('chain-entry-detail')).toContainText('Synthetic moment 00001')
    expect(await page.locator('body').getAttribute('data-disclosed')).toBeNull()
  })
}

for (const language of ['en', 'ro'] as const) for (const theme of ['light', 'dark'] as const) {
  test(`exercise detail returns to the draft and opener (${language}/${theme})`, async ({ page, baseURL }) => {
    const copy = language === 'en' ? en : ro
    await page.setViewportSize({ width: 320, height: 568 })
    await seedHistory(page, baseURL!, 2, language, theme)
    await click(page, copy.navigation.journal)
    await page.getByRole('button', { name: copy.journalScreen.openExercises }).click()
    await click(page, copy.chainAnalysis.newEntry)
    const field = page.locator('#chain-situation')
    await field.fill('Unsaved text')
    const row = page.locator('.guided-recent-list button').last()
    await row.tap()
    for (const native of [true, false]) {
      await expect(page.getByTestId('chain-entry-detail')).toContainText('Synthetic moment 00001')
      if (native) await page.goBack()
      else await click(page, copy.navigation.back)
      await expect(field).toHaveValue('Unsaved text')
      await expect(row).toBeFocused()
      await expect(row).toBeInViewport({ ratio: 1 })
      if (native) await page.goForward()
    }
  })

  test(`exercise Back restores page and focus, Forward restores detail (${language}/${theme})`, async ({ page, baseURL }) => {
    const copy = language === 'en' ? en : ro
    await page.setViewportSize({ width: 320, height: 568 })
    await seedHistory(page, baseURL!, 38, language, theme)
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await button(copy.navigation.journal).click()
    await page.getByRole('button', { name: new RegExp(copy.journalScreen.openExercises) }).click()
    await button(copy.historyPagination.next).first().click()
    const row = page.getByRole('button', { name: new RegExp(`^${copy.chainAnalysis.readEntry} 35\\b`) })
    await row.click()
    const detail = page.getByTestId('chain-entry-detail')
    await expect(detail).toContainText('Synthetic moment 00034')
    expect(await page.evaluate(() => JSON.stringify(history.state))).not.toContain('Synthetic moment')
    await page.goBack()
    await expect(row).toBeFocused()
    await expect(row).toBeInViewport({ ratio: 1 })
    await expect(page.getByRole('spinbutton').first()).toHaveValue('2')
    await button(copy.historyPagination.previous).first().click()
    await expect(page.getByRole('spinbutton').first()).toHaveValue('1')
    await page.goForward()
    await expect(detail).toContainText('Synthetic moment 00034')
    await expect(page.locator('#screen-title')).toBeFocused()
    await button(copy.navigation.back).click()
    await expect(row).toBeFocused()
    await button(copy.navigation.back).click()
    await expect(page.getByTestId('journal-screen')).toBeVisible()
  })
}

for (const language of ['en', 'ro'] as const) {
  test(`reads every field of older exercises and deletes only the chosen one (${language})`, async ({ page }) => {
    await openApp(page, { language })
    const ro = language === 'ro'
    const journal = ro ? 'Jurnal' : 'Journal'
    const openExercise = ro ? /Deschide exercițiile/i : /Open journal exercise/i
    await page.getByRole('button', { name: journal, exact: true }).click()
    await page.getByRole('button', { name: ro ? 'Desfă un moment' : 'Unpack a moment' }).click()
    for (let index = 0; index < 4; index++) {
      for (const field of ['situation', 'noticed', 'response', 'outcome']) {
        await page.locator(`#chain-${field}`).fill(`${field} ${index}`)
      }
      await page.getByRole('button', { name: ro ? 'Salvează reflecția' : 'Save reflection', exact: true }).click()
      await page.getByRole('button', { name: ro ? 'Gata' : 'Done', exact: true }).click()
      await page.getByRole('button', { name: openExercise }).click()
      if (index < 3) await page.getByRole('button', { name: ro ? 'Scrie o reflecție nouă' : 'Write a new reflection' }).click()
    }
    await page.reload()
    await page.getByRole('button', { name: journal, exact: true }).click()
    await page.getByRole('button', { name: openExercise }).click()
    await expect(page.locator('.guided-recent-list > button')).toHaveCount(4)
    const rows = page.locator('.guided-recent-list > button')
    await expect(rows.last()).toHaveAccessibleName(ro ? /^Citește exercițiul 4\b/ : /^Read exercise 4\b/)
    await expect(page.locator('.guided-recent-list')).not.toContainText(/situation|noticed|response|outcome/)
    await rows.last().click()
    for (const field of ['situation', 'noticed', 'response', 'outcome']) {
      await expect(page.getByTestId('chain-entry-detail')).toContainText(`${field} 0`)
    }
    const remove = ro ? 'Șterge acest exercițiu' : 'Delete this exercise'
    await page.getByRole('button', { name: remove, exact: true }).click()
    await page.getByRole('button', { name: ro ? 'Anulează' : 'Cancel', exact: true }).click()
    await expect(page.getByTestId('chain-entry-detail')).toBeVisible()
    await page.getByRole('button', { name: remove, exact: true }).click()
    await page.getByRole('dialog').getByRole('button', { name: remove, exact: true }).click()
    await expect(page.locator('.guided-recent-list > button')).toHaveCount(3)
    await rows.last().click()
    await expect(page.getByTestId('chain-entry-detail')).toContainText('situation 1')
  })
}
