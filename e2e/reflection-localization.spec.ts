import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { chooseWordOption, completeQuick, openApp, openArrival, openChestWarmthSuggestions } from './helpers'
import { expectAccessibleTextContrast } from './contrast'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }

test.use({ serviceWorkers: 'block' })

async function switchLanguage(page: Page, from: 'en' | 'ro', to: 'en' | 'ro') {
  await page.getByRole('button', { name: (from === 'en' ? en : ro).navigation.settings, exact: true }).click()
  await page.getByRole('button', { name: to.toUpperCase(), exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', to)
  await page.getByRole('button', { name: (to === 'en' ? en : ro).navigation.back, exact: true }).click()
}

for (const language of ['en', 'ro'] as const) for (const theme of ['light', 'dark'] as const) {
  const copy = language === 'en' ? en : ro
  const otherLanguage = language === 'en' ? 'ro' : 'en'
  const other = otherLanguage === 'en' ? en : ro
  const need = language === 'en' ? 'grounding' : 'ancorare'
  const translatedNeed = otherLanguage === 'en' ? 'grounding' : 'ancorare'
  test(`body possibilities stay neutral across intensity levels (${language}/${theme})`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    for (const intensity of [/mild|ușoară/i, /moderate|moderată/i]) {
      await openApp(page, { language, theme })
      await openArrival(page)
      await page.getByTestId('arrival-body').click()
      await page.getByRole('button', { name: language === 'en' ? 'Chest' : 'Piept', exact: true }).click()
      await page.getByRole('button', { name: language === 'en' ? 'Tension' : 'Tensiune', exact: true }).click()
      await page.getByRole('button', { name: intensity }).click()
      await page.locator('.route-action button').click()
      await expect(page.locator('.emotion-heading')).toHaveText(language === 'en' ? 'anxiety' : 'anxietate')
      await page.getByRole('button', { name: copy.reflectionScreen.done }).click()
      await expect(page.getByTestId('today-screen')).toBeVisible()
    }
  })

  test(`changing body words explains the cleared step (${language}/${theme})`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await openChestWarmthSuggestions(page, language, theme)
    const t = copy.reflectionScreen
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const message = language === 'en' ? 'You changed the words, so the previous step was cleared.'
      : 'Ai schimbat cuvintele, așa că pasul ales nu mai e selectat.'
    const notice = page.getByText(message, { exact: true })
    const choices = page.getByRole('checkbox')
    await choices.first().check()
    await expect(notice).toHaveCount(0)
    for (const name of [t.yes, t.exploreMore, t.nextStep, t.stepWrite, copy.navigation.back, copy.navigation.back]) {
      await button(name).click()
    }
    await expect(button(t.reviewStep)).toBeVisible()
    await choices.nth(1).press('Space')
    await expect(notice).toBeVisible()
    await expect(choices.nth(1)).toBeFocused()
    await expect(page.locator('.result-choice small')).toHaveCount(0)
    for (const choice of await choices.all()) await expect(choice).toHaveAccessibleDescription('')
    await expect(button(t.nextStep)).toHaveAccessibleDescription(message)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
    if (theme === 'dark') {
      await page.goForward()
      await expect(page.getByTestId('reflection-exploration-screen')).toBeVisible()
      await page.goForward()
    } else await button(t.nextStep).click()
    await expect(button(t.stepWrite)).toHaveAttribute('aria-pressed', 'false')
    await button(t.stepPause).click()
    await button(copy.navigation.back).click()
    await expect(button(t.reviewStep)).toHaveAccessibleDescription(t.pendingStep.replace('{step}', t.stepPause))
    await expect(notice).toHaveCount(0)
    await button(t.reviewStep).click()
    await button(t.keepStep).click()
    await expect(page.getByTestId('today-screen')).toBeVisible()
    await page.reload()
    await button(copy.navigation.journal).click()
    await page.locator('.journal-list button').click()
    const detail = page.getByTestId('session-detail-screen')
    await expect(detail).toContainText(t.stepPause)
    await expect(detail).not.toContainText(t.stepWrite)
  })

  for (const { first, second, blend, legacy, selections } of [
    {
      first: 'joy', second: 'disgust',
      blend: { en: 'joy mixed with disgust', ro: 'bucurie amestecată cu dezgust' },
      legacy: { id: 'morbidness', label: { en: 'morbidness', ro: 'morbiditate' }, color: '#C8A0C8' },
      selections: [
        { emotionId: 'joy', label: { en: 'joy', ro: 'bucurie' } },
        { emotionId: 'disgust', label: { en: 'disgust', ro: 'dezgust' } },
      ],
    },
    {
      first: 'anger', second: 'anticipation',
      blend: { en: 'anger mixed with anticipation', ro: 'furie amestecată cu anticipare' },
      legacy: { id: 'aggression', label: { en: 'aggression', ro: 'agresivitate' }, color: '#FF8860' },
      selections: [
        { emotionId: 'anger', label: { en: 'anger', ro: 'furie' } },
        { emotionId: 'anticipation', label: { en: 'anticipation', ro: 'anticipare' } },
      ],
    },
  ]) {
    test(`${first} and ${second} use a descriptive blend through Google preview and reload (${language}/${theme})`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 568 })
      await openApp(page, { language, theme })
      const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
      await click(copy.navigation.explore)
      await page.getByTestId('explore-plutchik').click()
      const pair = theme === 'light' ? [first, second] : [second, first]
      for (const id of pair) await page.getByTestId('plutchik-emotion-' + id).click()
      await expect(page.getByTestId('plutchik-combination').locator('li')).toHaveText(blend[language])
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
      await page.locator('.route-action button').click()
      await expect(page.getByTestId('reflection-screen')).toContainText(blend[language])
      await click(copy.reflectionScreen.yes)
      await click(copy.reflectionScreen.exploreMore)
      const link = page.getByTestId('external-ai-link')
      await expect(link).toBeVisible()
      const url = new URL((await link.getAttribute('href'))!)
      expect(url.origin + url.pathname).toBe('https://www.google.com/search')
      expect(url.searchParams.get('udm')).toBe('50')
      const query = copy.analyze.aiPrompt.replace('{emotions}', blend[language])
      expect(url.searchParams.get('q')).toBe(query)
      await expect(page.locator('.external-ai-action')).toContainText(query)
      await click(copy.reflectionScreen.done)
      await expect(page.getByTestId('today-screen')).toBeVisible()
      await page.reload()
      await click(copy.navigation.journal)
      await expect(page.locator('.journal-list button')).toContainText(blend[language])
      await page.locator('.journal-list button').click()
      await expect(page.getByTestId('session-detail-screen')).toContainText(blend[language])
    })

    test(`historical ${first} and ${second} use the current label without rewriting storage (${language}/${theme})`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 568 })
      await openApp(page, { language, theme })
      await page.goto('manifest.webmanifest')
      const records = async (seed: boolean) => page.evaluate(({ write, legacy, selections }) => new Promise<unknown[]>((resolve, reject) => {
        const request = indexedDB.open('emot-id-sessions')
        request.onerror = () => reject(request.error)
        request.onsuccess = () => {
          const db = request.result
          const tx = db.transaction('sessions', write ? 'readwrite' : 'readonly')
          const store = tx.objectStore('sessions')
          if (write) for (const id of ['one', 'two', 'three']) {
            store.put({
              id, timestamp: Date.now(), modelId: 'plutchik', entryRoute: 'plutchik',
              selections,
              results: [legacy],
              crisisTier: 'none', reflectionAnswer: 'yes',
            }, id)
          }
          const all = store.getAll()
          tx.oncomplete = () => { db.close(); resolve(all.result) }
          tx.onabort = () => { db.close(); reject(tx.error) }
        }
      }), { write: seed, legacy, selections })
      const original = await records(true)
      await page.goto('./')
      await page.getByRole('button', { name: copy.navigation.journal, exact: true }).click()
      await expect(page.locator('.pattern-words')).toHaveText(blend[language] + ' 3')
      const rows = page.locator('.journal-list button')
      await expect(rows).toHaveCount(3)
      await expect(rows.first()).toContainText(blend[language])
      await rows.first().click()
      const detail = page.getByTestId('session-detail-screen')
      await expect(detail).toContainText(blend[language])
      await switchLanguage(page, language, otherLanguage)
      await expect(detail).toContainText(blend[otherLanguage])
      await expect(detail).not.toContainText(new RegExp(legacy.label.en + '|' + legacy.label.ro, 'i'))
      expect(await records(false)).toEqual(original)
    })
  }

  async function openJoyTrust(page: Page) {
    await page.setViewportSize({ width: 320, height: 568 })
    await openApp(page, { language, theme })
    await page.getByRole('button', { name: copy.navigation.explore, exact: true }).click()
    await page.getByTestId('explore-plutchik').click()
    await page.getByTestId('plutchik-emotion-joy').click()
    await page.getByTestId('plutchik-emotion-trust').click()
    await page.locator('.route-action button').click()
  }

  for (const confirm of [true, false]) {
    test(`withdrawn fit keeps the step pending (confirm=${confirm}/${language}/${theme})`, async ({ page }) => {
      await openJoyTrust(page)
      const t = copy.reflectionScreen
      const button = (name: string) => page.getByRole('button', { name, exact: true })
      for (const name of [t.yes, t.exploreMore, t.nextStep, t.stepWrite, copy.navigation.back, copy.navigation.back, t.yes]) {
        await button(name).click()
      }
      await expect(button(t.yes)).toHaveAttribute('aria-pressed', 'false')
      await expect(button(t.done)).toHaveAccessibleDescription(t.pendingStep.replace('{step}', t.stepWrite))
      if (confirm) {
        await button(t.reviewStep).press('Enter')
        await expect(button(t.stepWrite)).toHaveAttribute('aria-pressed', 'true')
        await button(t.keepStep).click()
      } else await button(t.done).click()
      await expect(page.getByTestId('today-screen')).toBeVisible()
      await page.reload()
      await button(copy.navigation.journal).click()
      await page.locator('.journal-list button').click()
      const detail = page.getByTestId('session-detail-screen')
      await expect(detail).toBeVisible()
      await expect(detail.getByText(t.yes, { exact: true })).toHaveCount(0)
      if (confirm) await expect(detail).toContainText(t.stepWrite)
      else await expect(detail).not.toContainText(t.stepWrite)
    })
  }

  for (const answer of ['yes', 'no'] as const) {
    test(`Plutchik choices remain distinct from the blend (${answer}/${language}/${theme})`, async ({ page }) => {
      await openJoyTrust(page)
      const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
      await click(copy.reflectionScreen[answer])
      await click(answer === 'no' ? copy.reflectionScreen.finishWithoutLabel : copy.reflectionScreen.done)
      await expect(page.getByTestId('today-screen')).toBeVisible()
      await page.reload()
      await click(copy.navigation.journal)
      await page.locator('.journal-list button').click()
      const detail = page.getByTestId('session-detail-screen')
      const check = async (lang: 'en' | 'ro') => {
        const t = lang === 'ro' ? ro : en
        await expect(detail.locator('dt')).toHaveText([
          lang === 'ro' ? 'Emoțiile alese' : 'Emotions you chose',
          answer === 'no' ? t.sessionDetail.relationship.rejected : t.sessionDetail.relationship.fit,
          t.sessionDetail.fit,
        ])
        await expect(detail.locator('dd')).toHaveText([
          lang === 'ro' ? 'bucurie, încredere' : 'joy, trust',
          lang === 'ro' ? 'iubire' : 'love',
          t.reflectionScreen[answer],
        ])
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
      }
      await check(language)
      await switchLanguage(page, language, otherLanguage)
      await check(otherLanguage)
    })
  }

  test(`saved choice identity survives language switches, reload and export (${language}/${theme})`, async ({ page }, testInfo) => {
    await openApp(page, { language, theme })
    await completeQuick(page)
    await page.getByRole('button', { name: copy.reflectionScreen.yes, exact: true }).click()
    await page.getByRole('button', { name: copy.reflectionScreen.exploreMore }).click()
    await page.getByRole('button', { name: need, exact: true }).click()
    await page.getByRole('button', { name: copy.reflectionScreen.nextStep }).click()
    await page.getByRole('button', { name: copy.reflectionScreen.stepWrite }).click()
    await page.getByRole('button', { name: copy.navigation.back, exact: true }).click()
    const chosen = page.getByRole('button', { name: need, exact: true })
    await expect(chosen).toHaveAttribute('aria-pressed', 'true')
    await page.getByRole('button', { name: copy.reflectionScreen.reviewStep }).click()
    await expect(page.getByRole('button', { name: copy.reflectionScreen.stepWrite })).toHaveAttribute('aria-pressed', 'true')
    await expectAccessibleTextContrast(page, `localized choices ${language}/${theme}`)
    await page.screenshot({ path: testInfo.outputPath('localized-step.png') })
    await page.getByRole('button', { name: copy.reflectionScreen.keepStep }).click()
    await expect(page.getByTestId('today-screen')).toBeVisible()
    await switchLanguage(page, language, otherLanguage)
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('lang', otherLanguage)
    await page.getByRole('button', { name: other.navigation.journal, exact: true }).click()
    await page.locator('.journal-list button').click()
    const details = page.getByTestId('session-detail-screen')
    await expect(details).toContainText(translatedNeed)
    await expect(details).toContainText(other.reflectionScreen.stepWrite)
    await switchLanguage(page, otherLanguage, language)
    await expect(details).toContainText(need)
    await expect(details).toContainText(copy.reflectionScreen.stepWrite)
    await page.screenshot({ path: testInfo.outputPath('localized-detail.png') })
    await page.getByRole('button', { name: copy.navigation.settings, exact: true }).click()
    await page.getByRole('button', { name: copy.settingsScreen.privacy, exact: true }).click()
    const downloaded = page.waitForEvent('download')
    await page.getByRole('button', { name: copy.privacyData.export, exact: true }).click()
    const data = JSON.parse(await readFile((await (await downloaded).path())!, 'utf8'))
    expect(data.sessions).toHaveLength(1)
    expect(data.sessions[0]).toMatchObject({ selectedNeedId: 'grounding', nextStepId: 'write',
      selectedNeed: need, nextStep: copy.reflectionScreen.stepWrite, reflectionAnswer: 'yes' })
  })

  test(`journal vocabulary groups aliases but preserves original paths (${language}/${theme})`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await openApp(page, { language, theme })
    const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
    const finish = async () => {
      await click(copy.reflectionScreen.yes)
      await click(copy.reflectionScreen.done)
      await expect(page.getByTestId('today-screen')).toBeVisible()
    }
    await completeQuick(page, 'overwhelmed')
    await finish()
    const paths = [
      { id: 'overwhelmed_bad', en: ['Bad', 'Stressed', 'Overwhelmed'], ro: ['Rău', 'Stresat', 'Copleșit'] },
      { id: 'overwhelmed_fear', en: ['Fearful', 'Anxious', 'Overwhelmed'], ro: ['Temător', 'Anxios', 'Copleșit'] },
      { id: 'disappointed_sad', en: ['Sad', 'Hurt', 'Disappointed'], ro: ['Trist', 'Rănit', 'Dezamăgit'] },
      { id: 'disappointed_disg', en: ['Disgusted', 'Disappointed'], ro: ['Dezgustat', 'Dezamăgit'] },
    ]
    for (const path of paths) {
      await click(copy.navigation.explore)
      await page.getByTestId('explore-words').click()
      for (const word of path[language]) await chooseWordOption(page, word, language)
      await click(copy.wordLadder.continueWith.replace('{word}', path[language].at(-1)!))
      await finish()
    }
    const check = async (lang: 'en' | 'ro') => {
      await expect(page.locator('.journal-stats strong')).toHaveText(['5', '2'])
      await expect(page.locator('.pattern-words span')).toHaveText(lang === 'en'
        ? ['Overwhelmed 3', 'Disappointed 2'] : ['copleșit 3', 'dezamăgit 2'])
      await expect(page.locator('.journal-list button')).toHaveCount(5)
    }
    await click(copy.navigation.journal)
    await check(language)
    await switchLanguage(page, language, otherLanguage)
    await check(otherLanguage)
    await page.reload()
    await click(other.navigation.journal)
    await check(otherLanguage)
    await click(other.navigation.settings)
    await click(other.settingsScreen.privacy)
    const downloaded = page.waitForEvent('download')
    await click(other.privacyData.export)
    const { sessions } = JSON.parse(await readFile(await (await downloaded).path(), 'utf8'))
    expect(sessions).toHaveLength(5)
    expect(sessions).toContainEqual(expect.objectContaining({ entryRoute: 'quick', results: [expect.objectContaining({ id: 'overwhelmed' })] }))
    for (const { id, en, ro } of paths) {
      const hierarchyPath = en.map((label, index) => ({ en: label, ro: ro[index] }))
      expect(sessions).toContainEqual(expect.objectContaining({
        entryRoute: 'words', selections: [expect.objectContaining({ emotionId: id })],
        results: [expect.objectContaining({ id, hierarchyPath })],
      }))
    }
  })

  test(`legacy details and Romanian count grammar remain readable (${language}/${theme})`, async ({ page }, testInfo) => {
    await openApp(page, { language, theme })
    await page.getByRole('button', { name: copy.navigation.journal, exact: true }).click()
    await expect(page.locator('.journal-stats')).toHaveCount(0)
    await page.goto('manifest.webmanifest')
    await page.evaluate(() => new Promise<void>((resolve, reject) => {
      const request = indexedDB.open('emot-id-sessions')
      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        const db = request.result
        const tx = db.transaction('sessions', 'readwrite')
        for (let index = 0; index < 20; index++) {
          const id = `legacy-${index}`
          tx.objectStore('sessions').put({ id, timestamp: Date.now() - index, modelId: 'wheel', entryRoute: 'words',
            selections: [], crisisTier: 'none', selectedNeed: 'My original need', nextStep: 'My original step',
            results: [{ id, label: { en: id, ro: id }, color: '#176b60' }] }, id)
        }
        tx.oncomplete = () => { db.close(); resolve() }
        tx.onabort = () => { db.close(); reject(tx.error) }
      }
    }))
    await page.goto('./')
    await page.getByRole('button', { name: copy.navigation.journal, exact: true }).click()
    const stats = page.locator('.journal-stats')
    await expect(stats).toContainText(language === 'en' ? '20 entries included' : '20 de înregistrări incluse')
    await expect(stats).toContainText(language === 'en' ? '20 different words' : '20 de cuvinte diferite')
    await expectAccessibleTextContrast(page, `localized counts ${language}/${theme}`)
    await page.screenshot({ path: testInfo.outputPath('localized-counts.png') })
    await page.locator('.journal-list button').first().click()
    await expect(page.getByTestId('session-detail-screen')).toContainText('My original need')
    await expect(page.getByTestId('session-detail-screen')).toContainText('My original step')
    await switchLanguage(page, language, otherLanguage)
    await expect(page.getByTestId('session-detail-screen')).toContainText('My original need')
    await expect(page.getByTestId('session-detail-screen')).toContainText('My original step')
  })

  test(`repelled is selectable and distinct from rejected (${language}/${theme})`, async ({ page }, testInfo) => {
    await openApp(page, { language, theme })
    await openArrival(page)
    await page.getByTestId('arrival-words').click()
    await chooseWordOption(page, language === 'en' ? 'Disgusted' : 'Dezgustat', language)
    await chooseWordOption(page, language === 'en' ? 'Repelled' : 'Repulsie', language)
    const label = language === 'en' ? 'Repelled' : 'Repulsie'
    const continueButton = page.getByRole('button', { name: new RegExp(`${language === 'en' ? 'Continue with' : 'Continuă cu'} ${label}$`) })
    await expect(continueButton).toBeInViewport()
    await page.screenshot({ path: testInfo.outputPath('repelled-selection.png') })
    await continueButton.click()
    await expect(page.locator('.emotion-heading')).toContainText(label)
    await page.getByRole('button', { name: copy.reflectionScreen.done }).click()
    await page.getByRole('button', { name: copy.navigation.journal, exact: true }).click()
    await page.locator('.journal-list button').click()
    await expect(page.getByTestId('session-detail-screen')).toContainText(label)
    await expect(page.getByTestId('session-detail-screen')).not.toContainText(language === 'en' ? 'Rejected' : 'Respins')
  })
}
