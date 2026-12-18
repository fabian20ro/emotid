import { expect, test } from '@playwright/test'
import { openApp, openArrival, recordCounts } from './helpers'

test('a private body observation stays private when another tab enables saving', async ({ page, context }) => {
  await openApp(page, { saveSessions: false })
  await openArrival(page)
  await page.getByTestId('arrival-body').click()
  await page.getByRole('button', { name: 'Chest', exact: true }).press('Enter')
  await page.getByRole('button', { name: 'Pressure', exact: true }).click()
  await page.getByRole('button', { name: /^Mild/ }).click()
  const review = page.getByRole('button', { name: 'See what might fit' })
  await review.click()
  const proceed = page.getByRole('button', { name: 'Continue without saving' })
  await proceed.click()
  await expect(page.locator('.session-save-status')).toContainText('This reflection will not be kept')

  const other = await context.newPage()
  await other.goto('./')
  await other.evaluate(() => localStorage.setItem('emot-id-save-sessions', 'true'))
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await review.click()
  await expect(proceed).toBeVisible()
  await proceed.click()
  await expect(page.locator('.session-save-status')).toContainText('This reflection will not be kept')
  await page.getByRole('button', { name: 'Done for now' }).click()
  await expect(page.getByTestId('today-screen')).toBeVisible()
  expect(await recordCounts(page)).toEqual([0, 0])
})
