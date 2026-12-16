import { expect, test, type Page } from '@playwright/test'
import { expectAccessibleTextContrast } from './contrast'
import { completeQuick, openApp, openArrival } from './helpers'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }

for (const language of ['en', 'ro'] as const) {
  for (const theme of ['light', 'dark'] as const) {
    const copy = language === 'en' ? en : ro
    const t = copy.reflectionScreen
    async function openSuggestions(page: Page) {
      await openApp(page, { language, theme })
      await openArrival(page)
      await page.getByTestId('arrival-body').click()
      await page.getByRole('button', { name: language === 'en' ? 'Chest' : 'Piept', exact: true }).click()
      await page.getByRole('button', { name: language === 'en' ? 'Warmth' : 'Căldură', exact: true }).click()
      await page.getByRole('button', { name: /moderate|moderată/i }).click()
      await page.locator('.route-action button').click()
      await expect(page.getByRole('checkbox')).toHaveCount(4)
    }

    test(`Google preview follows explicit words, not partial agreement: ${language} ${theme}`, async ({ page }) => {
      const external: string[] = []
      await page.context().route('https://www.google.com/**', route => {
        external.push(route.request().url())
        return route.abort()
      })
      await page.setViewportSize({ width: 320, height: 568 })
      await openSuggestions(page)
      const words = language === 'ro'
        ? ['iubire', 'mândrie', 'Tandrețe', 'Recunoștință']
        : ['love', 'pride', 'Tenderness', 'Gratitude']
      const labels = language === 'ro' ? words.map(word => word.toLocaleLowerCase('ro-RO')) : words
      await expect(page.locator('.result-choice strong')).toHaveText(labels)
      for (const label of labels) await expect(page.getByRole('checkbox', { name: label, exact: true })).toBeVisible()
      const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
      const link = page.getByTestId('external-ai-link')
      await click(t.exploreMore)
      await expect(page.getByText(copy.analyze.aiChooseWords)).toBeVisible()
      await expect(link).toHaveCount(0)
      await click(copy.navigation.back)
      await click(t.partly)
      await click(t.exploreMore)
      await expect(page.getByText(copy.analyze.aiChooseWords)).toBeVisible()
      await expect(link).toHaveCount(0)
      await click(copy.navigation.back)
      await click(t.yes)
      await click(t.exploreMore)
      const checkPreview = async (names: string[]) => {
        await expect(link).toBeVisible()
        const url = new URL((await link.getAttribute('href'))!)
        expect(url.origin + url.pathname).toBe('https://www.google.com/search')
        expect(url.searchParams.get('udm')).toBe('50')
        const joined = names.length === 1 ? names[0] :
          names.slice(0, -1).join(', ') + (language === 'ro' ? ' si ' : ' and ') + names.at(-1)
        const template = names.length === 1 ? copy.analyze.aiPrompt : copy.analyze.aiPromptMultiple
        expect(url.searchParams.get('q')).toBe(template.replace('{emotions}', joined))
        await expect(link).toHaveAccessibleDescription(copy.analyze.aiDisclosure + ' ' + names.join(', '))
        await expect(page.getByText(names.join(', '), { exact: true })).toBeVisible()
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
      }
      await checkPreview(words)
      await click(copy.navigation.back)
      await page.getByRole('checkbox').last().check()
      await click(t.exploreMore)
      await checkPreview(words.slice(-1))
      await click(copy.navigation.back)
      await page.getByRole('checkbox').first().check()
      await click(t.exploreMore)
      await checkPreview([words[0], words[3]])
      expect(external).toEqual([])
      await click(t.done)
      const selected = [labels[0], labels[3]].join(', ')
      await expect(page.locator('.recent-thread strong')).toContainText(selected)
      await page.reload()
      await click(copy.navigation.journal)
      const entry = page.locator('.journal-list button')
      await expect(entry).toContainText(selected)
      await entry.click()
      const detail = page.getByTestId('session-detail-screen')
      await expect(detail.getByText(selected, { exact: true })).toBeVisible()
      await expect(detail.getByText(labels.join(', '), { exact: true })).toBeVisible()
    })

    test(`fit follows the checked words: ${language} ${theme}`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width: 320, height: 568 })
      await openSuggestions(page)
      await expect(page.getByRole('group', { name: t.allFit })).toBeVisible()
      const first = page.getByRole('checkbox').first()
      const word = await page.locator('.result-choice strong').first().innerText()
      await expect(first).toHaveAccessibleName(word)
      await first.focus()
      await page.keyboard.press('Space')
      await expect(first).toBeChecked()
      await expect(first).toBeFocused()
      await expect(page.getByRole('group', { name: t.selectedFit })).toBeVisible()
      expect((await page.getByRole('main').innerText()).split(word)).toHaveLength(2)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
      await expectAccessibleTextContrast(page, 'checked words')
      await page.screenshot({ path: testInfo.outputPath('checked-words.png'), fullPage: true })
      await page.getByRole('button', { name: t.yes, exact: true }).click()
      await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(1)
      await expect(first).toBeChecked()
    })

    for (const answer of ['yes', 'no'] as const) {
      test(`body revision requires renewed ${answer} and persists an unconfirmed result: ${language} ${theme}`, async ({ page }) => {
        await openSuggestions(page)
        await page.getByRole('button', { name: t[answer], exact: true }).click()
        await expect(page.getByTestId('session-save-status')).toHaveClass(/is-saved/)
        await page.getByRole('button', { name: copy.navigation.back, exact: true }).click()
        await page.getByRole('button', { name: language === 'en' ? 'Edit Chest' : 'Editează Piept', exact: true }).click()
        await page.getByRole('button', { name: language === 'en' ? 'Heaviness' : 'Greutate', exact: true }).click()
        await page.getByRole('button', { name: /strong|puternică/i }).click()
        await page.locator('.route-action button').click()
        await expect(page.getByRole('checkbox')).toHaveCount(2)
        for (const fit of ['yes', 'partly', 'no'] as const) {
          await expect(page.getByRole('button', { name: t[fit], exact: true })).toHaveAttribute('aria-pressed', 'false')
        }
        await page.getByRole('button', { name: t.exploreMore }).click()
        await expect(page.getByTestId('external-ai-link')).toHaveCount(0)
        await page.getByRole('button', { name: t.done }).click()
        await expect(page.getByTestId('today-screen')).toBeVisible()
        await page.reload()
        await page.getByRole('button', { name: language === 'en' ? 'Journal' : 'Jurnal', exact: true }).click()
        await expect(page.locator('.journal-list button')).toHaveCount(1)
        await page.locator('.journal-list button').click()
        const detail = page.getByTestId('session-detail-screen')
        await expect(detail.getByText(copy.sessionDetail.relationship.suggested, { exact: true })).toBeVisible()
        await expect(detail.getByText(copy.sessionDetail.fit, { exact: true })).toHaveCount(0)
      })
    }

    test(`saving preference is not a failed save: ${language} ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 568 })
      await openApp(page, { language, theme, saveSessions: false })
      const status = language === 'en' ? 'Saving reflections is off.' : 'Salvarea reflecțiilor este oprită.'
      const home = page.getByTestId('today-screen')
      await expect(home.getByText(status)).toBeVisible()
      await expect(home.getByText(t.baseSaveErrorTitle)).toHaveCount(0)
      await completeQuick(page, 'joy')
      await page.getByRole('button', { name: t.done, exact: true }).click()
      await expect(home.getByText(status)).toBeVisible()
      await page.getByRole('button', { name: copy.navigation.journal, exact: true }).click()
      await expect(page.locator('.journal-empty')).toContainText(status)
    })

    test(`support remains reachable through exploration and step: ${language} ${theme}`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width: 320, height: 568 })
      await openApp(page, { language, theme })
      await completeQuick(page, 'numb')
      const support = page.locator('.crisis-banner')
      const message = await support.locator('.crisis-message').textContent()
      await page.getByRole('button', { name: t.exploreMore }).click()
      await expect(support.locator('.crisis-message')).toHaveText(message!)
      const step = page.getByRole('button', { name: t.nextStep, exact: true })
      await step.press('Enter')
      await expect(page.getByRole('heading', { name: t.nextStep })).toBeFocused()
      const link = support.getByRole('link', { name: /deprehub/i })
      await link.scrollIntoViewIfNeeded()
      await expect(link).toBeInViewport()
      await expect(link).toHaveAttribute('href', 'tel:+40374456420')
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
      await page.screenshot({ path: testInfo.outputPath('support-step.png'), fullPage: true })
      await page.getByRole('button', { name: copy.navigation.back, exact: true }).press('Enter')
      await expect(step).toBeFocused()
      await expect(step).toBeInViewport({ ratio: 1 })
      await expect(support).toHaveCount(1)
      await page.getByRole('button', { name: copy.navigation.back, exact: true }).click()
      await expect(page.getByTestId('reflection-explore-more')).toBeFocused()
      await expect(support).toHaveCount(1)
      await expect(page.getByTestId('session-save-status')).toHaveClass(/is-saved/)
      await page.evaluate(() => {
        const originalPut = IDBObjectStore.prototype.put
        IDBObjectStore.prototype.put = function (value, key) {
          if (this.name === 'sessions') throw new DOMException('Synthetic save failure', 'QuotaExceededError')
          return originalPut.call(this, value, key)
        }
      })
      await page.getByRole('button', { name: t.done }).click()
      await expect(page.getByTestId('reflection-save-error-screen')).toBeVisible()
      await expect(page.getByRole('heading', { name: t.detailSaveErrorTitle })).toBeFocused()
      const back = page.getByRole('button', { name: copy.navigation.back, exact: true })
      await expect.poll(() => back.evaluate((button) => {
        const icon = button.querySelector('svg')!.getBoundingClientRect()
        const label = document.createRange()
        label.selectNodeContents(button.lastChild!)
        const text = label.getBoundingClientRect()
        return Math.abs(icon.y + icon.height / 2 - text.y - text.height / 2)
      })).toBeLessThan(3)
      await expect(support.locator('.crisis-message')).toHaveText(message!)
      await link.scrollIntoViewIfNeeded()
      await expect(link).toBeInViewport()
      const exit = page.getByRole('button', { name: t.finishWithoutDetails })
      await exit.scrollIntoViewIfNeeded()
      await expect(exit).toBeInViewport()
      await page.screenshot({ path: testInfo.outputPath('support-save-error.png'), fullPage: true })
      await exit.click()
      await expect(page.getByTestId('today-screen')).toBeVisible()
    })
  }
}
