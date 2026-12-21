import { expect, test } from '@playwright/test'
import { seedHistory } from '../e2e-performance/history-browser'
import { holdReads, releaseRead, waitForRead } from './held-reads'

test.use({ viewport: { width: 320, height: 568 }, serviceWorkers: 'block' })

for (const language of ['en', 'ro'] as const) for (const theme of ['light', 'dark'] as const) {
  test(`reveal only scrolls the clipped summary (${language}/${theme})`, async ({ page, baseURL }) => {
    await seedHistory(page, baseURL!, 2, language, theme)
    const toggle = page.locator('.recent-preview button')
    const main = page.getByRole('main')
    const summary = page.locator('.recent-thread-main')
    await toggle.focus()
    await toggle.evaluate(button => button.scrollIntoView({ block: 'end' }))
    const top = () => main.evaluate(el => el.scrollTop)
    const before = await top()
    await page.keyboard.press('Enter')
    await expect(summary.locator('strong')).toBeVisible()
    await expect(toggle).toBeFocused()
    const gaps = () => main.evaluate(el => {
      const box = el.getBoundingClientRect()
      const preview = el.querySelector('.recent-preview')!.getBoundingClientRect()
      return { above: preview.top - box.top, below: box.bottom - preview.bottom }
    })
    const { above, below } = await gaps()
    expect(above).toBeGreaterThanOrEqual(0)
    expect(Math.abs(below)).toBeLessThanOrEqual(1)
    expect(await top()).toBeGreaterThan(before)
    await page.keyboard.press('Space')
    await expect(summary).toHaveCount(0)
    await main.evaluate(el => { el.scrollTop = el.scrollHeight })
    const visible = await top()
    await page.keyboard.press('Enter')
    await expect(summary.locator('strong')).toBeVisible()
    await expect(toggle).toBeFocused()
    expect((await gaps()).below).toBeGreaterThanOrEqual(-1)
    expect(await top()).toBe(visible)
  })
}

test('a tap reveals the clipped summary without requiring keyboard focus', async ({ page, baseURL }) => {
  await seedHistory(page, baseURL!, 2, 'ro', 'dark')
  const toggle = page.locator('.recent-preview button')
  await toggle.evaluate(button => button.scrollIntoView({ block: 'end' }))
  await toggle.tap()
  await expect(page.locator('.recent-thread-main strong')).toBeVisible()
  await expect(page.locator('.recent-preview')).toBeInViewport({ ratio: 0.99 })
})

for (const action of ['focus', 'scroll']) test(`late summary respects a change of ${action}`, async ({ page, baseURL }) => {
  await seedHistory(page, baseURL!, 2, 'ro', 'dark')
  const toggle = page.locator('.recent-preview button')
  await toggle.focus()
  await holdReads(page, 'emot-id-sessions')
  await page.keyboard.press('Enter')
  await waitForRead(page)
  const other = page.getByTestId('quick-feeling-joy')
  if (action === 'focus') await other.focus()
  else await page.getByRole('main').evaluate(el => { el.scrollTop = 0 })
  const top = () => page.getByRole('main').evaluate(el => el.scrollTop)
  const before = await top()
  await releaseRead(page)
  await expect(page.locator('.recent-thread-main strong')).toBeVisible()
  await expect(action === 'focus' ? other : toggle).toBeFocused()
  expect(await top()).toBe(before)
})
