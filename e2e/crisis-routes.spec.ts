import { expect, test, type Page } from '@playwright/test'
import { chooseWordOption, openApp, openArrival } from './helpers'

async function expectSupportBoundary(
  page: Page,
  options: { tier4?: boolean; emotion?: RegExp; reviewedGuidance?: boolean } = {},
) {
  const alert = page.getByRole('alert')
  const support = page.locator('.crisis-banner')
  const supportMessage = await support.locator('.crisis-message').textContent()
  await expect(alert).toBeVisible()
  await expect(support.getByRole('link', { name: /deprehub/i })).toHaveAttribute('href', 'tel:+40374456420')
  await expect(support.getByRole('link', { name: /findahelpline/i })).toHaveAttribute('href', 'https://findahelpline.com')
  await expect(support).toContainText(/immediate danger/i)
  await expect(alert.getByRole('link')).toHaveCount(0)

  const acknowledge = page.getByRole('button', { name: 'Continue to reflection' })
  if (options.tier4) {
    await expect(support).toContainText(/do not tell Emot-ID whether you are in danger/i)
    await expect(page.locator('.emotion-heading')).toHaveCount(0)
    await expect(page.getByRole('group', { name: 'What might help most right now?' })).toHaveCount(0)
    await expect(acknowledge).toBeVisible()
    await acknowledge.click()
    await expect(page.locator('.emotion-heading')).toBeFocused()
  } else {
    await expect(acknowledge).toHaveCount(0)
  }

  await expect(page.locator('.emotion-heading')).toBeVisible()
  if (options.emotion) await expect(page.locator('.emotion-heading')).toContainText(options.emotion)
  await expect(page.getByRole('group', { name: 'What might help most right now?' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Explore further' }).click()
  const needs = page.getByRole('group', { name: 'What might help most right now?' })
  if (options.reviewedGuidance === false) {
    await expect(needs).toHaveCount(0)
  } else {
    await expect(needs).toBeVisible()
  }
  await expect(support).toHaveCount(1)
  await expect(support.locator('.crisis-message')).toHaveText(supportMessage!)
  await page.getByRole('button', { name: 'Try one small step' }).click()
  await expect(support).toHaveCount(1)
  await expect(support.locator('.crisis-message')).toHaveText(supportMessage!)
  await expect(page.getByRole('heading', { name: 'Try one small step' })).toBeFocused()
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await expect(support).toHaveCount(1)
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await expect(page.getByTestId('reflection-explore-more')).toBeFocused()
  await expect(support).toHaveCount(1)
  await expect(acknowledge).toHaveCount(0)
  if (options.tier4) {
    await page.goBack()
    await expect(page.locator('.route-action button')).toBeVisible()
    await page.goForward()
    await expect(page.locator('.emotion-heading')).toBeVisible()
    await expect(acknowledge).toHaveCount(0)
    await page.goForward()
    await expect(page.getByTestId('reflection-exploration-screen')).toBeVisible()
    await expect(support).toHaveCount(1)
    await page.goForward()
    await expect(page.getByTestId('next-step-screen')).toBeVisible()
    await expect(support).toHaveCount(1)
  }
}

async function chooseWord(page: Page, name: string | RegExp) {
  await chooseWordOption(page, name)
}

test.describe('Crisis boundary by completion route', () => {
  test.beforeEach(async ({ page }) => openApp(page))

  for (const privateOnce of [false, true]) {
    test(`Quick routes a high-distress word through support (private once: ${privateOnce})`, async ({ page }) => {
      await page.getByTestId('quick-feeling-numb').click()
      if (privateOnce) await page.getByRole('button', { name: 'Just this time, without saving' }).click()
      else await page.getByTestId('quick-continue').click()
      await expect(page.locator('.emotion-heading')).toContainText('Numb')
      await expectSupportBoundary(page, { reviewedGuidance: false })
    })
  }

  test('Body routes a high-distress somatic result through support', async ({ page }) => {
    await openArrival(page)
    await page.getByTestId('arrival-body').click()
    await page.getByRole('button', { name: 'Chest' }).click()
    await page.getByRole('button', { name: 'Heaviness' }).click()
    await page.getByRole('button', { name: /strong/i }).click()
    await page.locator('.route-action button').click()

    await expect(page.locator('.emotion-heading')).toContainText('grief')
    await expectSupportBoundary(page)
  })

  test('Affect routes a high-distress map suggestion through support', async ({ page }) => {
    await openArrival(page)
    await page.getByTestId('arrival-affect').click()
    const field = page.getByRole('group', { name: 'Energy and pleasantness map' })
    await field.focus()
    for (let index = 0; index < 4; index++) await page.keyboard.press('ArrowLeft')
    for (let index = 0; index < 3; index++) await page.keyboard.press('ArrowUp')
    const distressed = page.getByTestId('dimensional-suggestion-chip-distressed')
    await distressed.click()
    await page.getByRole('button', { name: 'Clear selected words' }).click()
    await expect(page.getByRole('button', { name: 'Keep just the observation' })).toBeFocused()
    await distressed.click()
    await page.getByRole('button', { name: 'Reflect on these words' }).click()

    await expect(page.locator('.emotion-heading')).toContainText(/distressed/i)
    await expectSupportBoundary(page)
  })

  test('Words keeps tier-4 support ahead of reflection details', async ({ page }) => {
    await openArrival(page)
    await page.getByTestId('arrival-words').click()

    await chooseWord(page, /^sad/i)
    await chooseWord(page, /^despair/i)
    await page.getByRole('button', { name: 'Choose Despair as the answer' }).click()
    await chooseWord(page, /^sad/i)
    await chooseWord(page, /^depressed/i)
    await chooseWord(page, /^empty/i)
    await chooseWord(page, /^fearful/i)
    await chooseWord(page, /^weak/i)
    await chooseWord(page, /^worthless/i)
    await page.locator('.route-action button').click()

    await expectSupportBoundary(page, { tier4: true, emotion: /despair/i })
  })

  test('Plutchik routes a high-distress dyad through support', async ({ page }) => {
    await page.getByRole('button', { name: 'Explore' }).click()
    await page.getByTestId('explore-plutchik').click()
    await page.getByTestId('plutchik-emotion-fear').click()
    await page.getByTestId('plutchik-emotion-sadness').click()
    await expect(page.getByTestId('plutchik-combination')).toContainText(/despair/i)
    await page.locator('.route-action button').click()

    await expect(page.locator('.emotion-heading')).toContainText(/despair/i)
    await expectSupportBoundary(page)
  })
})
