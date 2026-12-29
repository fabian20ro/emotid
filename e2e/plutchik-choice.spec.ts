import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { openApp, recordCounts } from './helpers'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }
import type { Session } from '../src/data/types'

test.use({ viewport: { width: 320, height: 568 }, serviceWorkers: 'block' })

for (const language of ['en', 'ro'] as const) for (const theme of ['light', 'dark'] as const) {
  test(`Plutchik pair and interpretation stay separate in Google and history: ${language} ${theme}`, async ({ page }) => {
    const romanian = language === 'ro'
    const copy = romanian ? ro : en
    const t = copy.reflectionScreen
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const link = page.getByTestId('external-ai-link')
    const pair = button(romanian ? 'Reflectez la tristețe și furie' : 'Reflect on sadness and anger')
    const interpretation = button(romanian ? 'Explorez invidia' : 'Explore envy')
    const envy = romanian ? 'invidie' : 'envy'
    const ids = theme === 'light' ? ['sadness', 'anger'] : ['anger', 'sadness']
    const names = ids.map(id => romanian ? (id === 'sadness' ? 'tristețe' : 'furie') : id)
    const choose = async () => {
      await button(copy.navigation.explore).click()
      await page.getByTestId('explore-plutchik').click()
      for (const id of ids) await page.getByTestId('plutchik-emotion-' + id).click()
      await expect(pair).toBeInViewport()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
    }
    const verifyQuery = async (query: string) => {
      await button(t.exploreMore).click()
      const url = new URL((await link.getAttribute('href'))!)
      expect(url.origin + url.pathname).toBe('https://www.google.com/search')
      expect(url.searchParams.get('udm')).toBe('50')
      expect(url.searchParams.get('q')).toBe(query)
      await expect(page.getByText(query, { exact: true })).toBeVisible()
      await button(copy.navigation.back).click()
    }
    await openApp(page, { language, theme })
    await choose()
    expect(await recordCounts(page)).toEqual([0, 0])
    await interpretation.tap()
    await expect(page.locator('.emotion-heading')).toContainText(envy)
    await button(t.yes).click()
    await verifyQuery(copy.analyze.aiPrompt.replace('{emotions}', envy))
    await button(t.no).click()
    await expect(button(t.exploreMore)).toHaveCount(0)
    await button(t.finishWithoutLabel).click()
    await choose()
    await interpretation.click()
    await button(t.yes).click()
    await button(copy.navigation.back).click()
    await pair.press('Enter')
    await expect(page.locator('.result-choice strong')).toHaveText(names)
    await expect(page.getByTestId('reflection-screen')).not.toContainText(envy)
    await button(t.exploreMore).click()
    await expect(link).toHaveCount(0)
    await button(copy.navigation.back).click()
    await button(t.groupAnswers.partly).click()
    await button(t.exploreMore).click()
    await expect(link).toHaveCount(0)
    await button(copy.navigation.back).click()
    await button(t.groupAnswers.yes).click()
    await verifyQuery(copy.analyze.aiPromptMultiple.replace('{emotions}', names.join(romanian ? ' si ' : ' and ')))
    await page.getByRole('checkbox').first().check()
    await verifyQuery(copy.analyze.aiPrompt.replace('{emotions}', names[0]))
    await button(t.done).click()
    await expect(page.getByTestId('today-screen')).toBeVisible()
    await page.reload()
    await button(copy.navigation.journal).click()
    const rows = page.locator('.journal-list button')
    await expect(rows).toHaveCount(2)
    await expect(rows.first()).not.toContainText(envy)
    await rows.last().click()
    const detail = page.getByTestId('session-detail-screen')
    await expect(detail).toContainText(names.join(', '))
    await expect(detail).toContainText(envy)
    await button(copy.navigation.settings).click()
    await button(copy.settingsScreen.privacy).click()
    const download = page.waitForEvent('download')
    await button(copy.privacyData.export).click()
    const { sessions }: { sessions: Session[] } = JSON.parse(await readFile(await (await download).path(), 'utf8'))
    expect(sessions).toHaveLength(2)
    for (const session of sessions) expect(session.selections.map(s => s.emotionId)).toEqual(ids)
    expect(sessions).toEqual(expect.arrayContaining([
      expect.objectContaining({ results: [expect.objectContaining({ id: 'envy' })], reflectionAnswer: 'no' }),
      expect.objectContaining({ results: ids.map(id => expect.objectContaining({ id })), selectedResultIds: [ids[0]] }),
    ]))
  })
}
