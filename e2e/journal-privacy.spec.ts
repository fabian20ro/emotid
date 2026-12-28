import { expect, test, type Page } from '@playwright/test'
import { seedHistory } from '../e2e-performance/history-browser'
import { pressTab, recordCounts } from './helpers'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }

test.use({ viewport: { width: 320, height: 568 }, serviceWorkers: 'block' })

async function background(page: Page, transition: boolean) {
  const exposed = await page.evaluate(transition => {
    if (transition) window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }))
    else {
      Object.defineProperty(document, 'hidden', { value: true, configurable: true })
      document.dispatchEvent(new Event('visibilitychange'))
    }
    const exposed = !!document.querySelector('.journal-list, .detail-list, [data-entry-id], textarea, [role="dialog"]')
    if (transition) window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
    else {
      Reflect.deleteProperty(document, 'hidden')
      document.dispatchEvent(new Event('visibilitychange'))
    }
    return exposed
  }, transition)
  expect(exposed).toBe(false)
}

test('tab switch respects actual visibility; Back cannot bypass the hidden journal', async ({ page, context, baseURL }, testInfo) => {
  await seedHistory(page, baseURL!, 2, 'en', 'light')
  await page.getByRole('button', { name: en.navigation.journal, exact: true }).click()
  await page.locator('.journal-list button').first().click()
  const detail = page.getByTestId('session-detail-screen')
  await expect(detail).toBeVisible()
  await page.evaluate(() => {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) document.body.dataset.backgrounded = 'yes'
    })
  })
  const peer = await context.newPage()
  await peer.bringToFront()
  await page.bringToFront()
  // Headless engines may keep both tabs visible. A focus change alone must not mask.
  const hidden = await page.locator('body').getAttribute('data-backgrounded')
  testInfo.annotations.push({ type: 'visibility', description: hidden ? 'hidden' : 'visible' })
  if (!hidden) {
    await expect(detail).toBeVisible()
    await background(page, false)
  }
  const show = page.getByRole('button', { name: en.journalScreen.reveal })
  await expect(show).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('navigation').first()).toBeVisible()
  await expect(show).toBeVisible()
  await expect(page.locator('.journal-list')).toHaveCount(0)
  await show.click()
  await expect(page.locator('.journal-list button')).toHaveCount(2)
})

for (const language of ['en', 'ro'] as const) for (const theme of ['light', 'dark'] as const) {
  test(`journal privacy on background (${language}/${theme})`, async ({ page, baseURL }) => {
    const copy = language === 'en' ? en : ro
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const heading = page.locator('#screen-title')
    const resume = async (transition: boolean) => {
      await background(page, transition)
      const show = button(copy.journalScreen.reveal)
      await expect(show).toBeInViewport()
      await expect(page.locator('main *:is(dl, textarea, .journal-list, [data-entry-id])')).toHaveCount(0)
      await expect(page.locator('body')).not.toContainText(/Synthetic|private draft/i)
      expect(await page.locator('main').ariaSnapshot()).not.toMatch(/Synthetic|private draft/i)
      await expect(heading).toBeFocused()
      await pressTab(page)
      await expect(show).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(show).toHaveCount(0)
      await expect(heading).toBeFocused()
      await expect(heading).toBeInViewport()
    }
    await seedHistory(page, baseURL!, 23, language, theme)
    await button(copy.navigation.journal).click()
    await button(copy.historyPagination.next).first().click()
    const rows = page.locator('.journal-list button')
    await expect(rows).toHaveCount(3)
    await page.evaluate(() => window.dispatchEvent(new Event('blur')))
    await expect(rows).toHaveCount(3)
    await resume(true)
    await expect(rows).toHaveCount(3)
    await rows.first().click()
    await button(copy.sessionDetail.delete).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await resume(false)
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.getByTestId('session-detail-screen')).toBeVisible()
    await button(copy.navigation.back).click()
    await page.getByText(copy.journalScreen.openExercises, { exact: true }).click()
    await button(copy.historyPagination.next).first().click()
    const exercises = page.locator('[data-entry-id]')
    await expect(exercises).toHaveCount(3)
    await resume(false)
    await expect(exercises).toHaveCount(3)
    await exercises.first().click()
    await expect(page.getByTestId('chain-entry-detail')).toContainText('Synthetic moment 00020')
    await resume(true)
    await expect(page.getByTestId('chain-entry-detail')).toContainText('Synthetic moment 00020')
    await button(copy.navigation.back).click()
    await button(copy.chainAnalysis.newEntry).click()
    const field = page.locator('#chain-situation')
    await field.fill('private draft')
    await button(copy.chainAnalysis.discardDraft).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await resume(false)
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(field).toHaveValue('private draft')
    expect(await recordCounts(page)).toEqual([23, 23])
  })
}
