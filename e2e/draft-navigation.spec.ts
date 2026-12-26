import { expect, test } from '@playwright/test'
import { completeQuick, openApp, recordCounts } from './helpers'
import { expectAccessibleTextContrast } from './contrast'
import en from '../src/i18n/en.json' with { type: 'json' }
import ro from '../src/i18n/ro.json' with { type: 'json' }

for (const language of ['en', 'ro'] as const) {
  for (const theme of ['light', 'dark'] as const) {
    const copy = language === 'en' ? en : ro
    const t = copy.reflectionScreen
    const chain = copy.chainAnalysis
    for (const [from, to, confirm] of [
      [undefined, t.yes, false], [undefined, t.partly, true],
      [t.yes, t.partly, true], [t.partly, t.yes, false],
    ] as const) {
      test(`pending step survives fit ${from ?? 'unset'} to ${to}: confirm=${confirm} ${language} ${theme}`, async ({ page }) => {
        await page.setViewportSize({ width: 320, height: 568 })
        await openApp(page, { language, theme })
        await completeQuick(page, 'anxiety')
        const button = (name: string) => page.getByRole('button', { name, exact: true })
        if (from) await button(from).click()
        for (const name of [t.exploreMore, t.nextStep, t.stepWrite]) await button(name).click()
        await page.goBack()
        await expect(page.getByTestId('reflection-exploration-screen')).toBeVisible()
        await page.goBack()
        await expect(button(from ?? to)).toHaveAttribute('aria-pressed', String(!!from))
        await button(to).click()
        const warning = t.pendingStep.replace('{step}', t.stepWrite)
        await expect(button(t.done)).toHaveAccessibleDescription(warning)
        await expect(button(t.reviewStep)).toHaveAccessibleDescription(warning)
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
        await expect(detail.getByText(to, { exact: true })).toBeVisible()
        if (confirm) await expect(detail).toContainText(t.stepWrite)
        else await expect(detail).not.toContainText(t.stepWrite)
      })
    }

    for (const mode of ['keep', 'remove', 'private'] as const) {
      test(`finish directly from exploration: ${mode} ${language} ${theme}`, async ({ page }) => {
        await page.setViewportSize({ width: 320, height: 568 })
        await openApp(page, { language, theme, saveSessions: mode !== 'private' })
        await completeQuick(page)
        const button = (name: string) => page.getByRole('button', { name, exact: true })
        await button(t.exploreMore).click()
        const need = page.getByRole('group', { name: t.needPrompt }).getByRole('button').first()
        const label = await need.innerText()
        const summary = page.getByText(t.journalNeed.replace('{need}', label), { exact: true })
        const remove = button(t.removeNeed.replace('{need}', label))
        const done = button(t.done)
        await expect(summary).toHaveCount(0)
        await need.click()
        if (mode !== 'private') {
          await done.scrollIntoViewIfNeeded()
          await expect(summary).toBeInViewport({ ratio: 1 })
          await expect(done).toHaveAccessibleDescription(t.journalNeed.replace('{need}', label))
          await expect(remove).toBeVisible()
          if (mode === 'remove') {
            await remove.press('Enter')
            await expect(done).toBeFocused()
            await expect(need).toHaveAttribute('aria-pressed', 'false')
          }
        }
        if (mode !== 'keep') {
          await expect(summary).toHaveCount(0)
          await expect(remove).toHaveCount(0)
          await expect(done).toHaveAccessibleDescription('')
        }
        await done.click()
        await expect(page.getByTestId('today-screen')).toBeVisible()
        await page.reload()
        await expect(page.getByTestId('today-screen')).toBeVisible()
        if (mode === 'private') {
          expect(await recordCounts(page)).toEqual([0, 0])
          return
        }
        await button(copy.navigation.journal).click()
        await page.locator('.journal-list button').click()
        const detail = page.getByTestId('session-detail-screen')
        await expect(detail).toBeVisible()
        if (mode === 'keep') await expect(detail).toContainText(label)
        else await expect(detail).not.toContainText(label)
      })
    }

    test(`saving off: one exit with or without a step: ${language} ${theme}`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width: 320, height: 568 })
      await openApp(page, { language, theme, saveSessions: false })
      const button = (name: string) => page.getByRole('button', { name, exact: true })
      const finish = button(language === 'ro' ? 'Încheie fără salvare' : 'Finish without saving')
      for (const select of [false, true]) {
        await completeQuick(page)
        await button(t.exploreMore).click()
        await button(t.nextStep).click()
        await expect(page.getByTestId('next-step-screen')).toBeVisible()
        if (select) {
          await button(t.stepWrite).click()
          await page.goBack()
          await expect(button(language === 'ro' ? 'Revino la pas' : 'Review step')).toHaveCount(0)
          await button(t.nextStep).click()
        }
        await expect(button(t.keepStep)).toHaveCount(0)
        await expect(button(t.finishWithoutStep)).toHaveCount(0)
        await expect(button(t.done)).toHaveCount(0)
        if (select) {
          await finish.scrollIntoViewIfNeeded()
          await expectAccessibleTextContrast(page, 'private step')
          await page.screenshot({ path: testInfo.outputPath('private-step.png') })
        }
        await finish.click()
        await expect(page.getByTestId('today-screen')).toBeVisible()
      }
      await page.reload()
      await expect(page.getByTestId('today-screen')).toBeVisible()
      expect(await recordCounts(page)).toEqual([0, 0])
    })

    for (const exit of ['skip', 'back', 'keepNeed', 'removeNeed', 'review'] as const) {
      test(`step requires explicit confirmation after ${exit}: ${language} ${theme}`, async ({ page }, testInfo) => {
        await page.setViewportSize({ width: 320, height: 568 })
        await openApp(page, { language, theme })
        await completeQuick(page, 'anxiety')
        await page.getByRole('button', { name: t.exploreMore }).click()
        const need = page.getByRole('group', { name: t.needPrompt }).getByRole('button').first()
        const chosenNeed = await need.innerText()
        await need.click()
        await page.getByRole('button', { name: t.nextStep }).click()
        await page.getByRole('button', { name: t.stepWrite }).click()
        const summary = t.journalNeed.replace('{need}', chosenNeed)
        const keep = page.getByRole('button', { name: t.keepStep })
        const remove = page.getByRole('button', { name: t.removeNeed.replace('{need}', chosenNeed) })
        const pending = language === 'ro' ? 'Dacă închei acum, pasul nu se salvează: ' : 'If you finish now, this step won’t be saved: '
        const review = page.getByRole('button', { name: language === 'ro' ? 'Revino la pas' : 'Review step' })
        await expect(keep).toHaveAccessibleDescription(summary)
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
        if (exit !== 'skip') {
          await page.goBack()
          await expect(page.getByTestId('reflection-exploration-screen')).toBeVisible()
          const done = page.getByRole('button', { name: t.done, exact: true })
          await expect(done).toHaveAccessibleDescription(summary + ' ' + pending + t.stepWrite)
          if (exit !== 'back') {
            await page.goBack()
            await expect(page.getByText(summary, { exact: true })).toBeVisible()
            await expect(done).toHaveAccessibleDescription(summary + ' ' + pending + t.stepWrite)
            await expect(remove).toBeVisible()
            expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
            if (exit === 'removeNeed') {
              await expectAccessibleTextContrast(page, 'pending need')
              await page.screenshot({ path: testInfo.outputPath('pending-need.png') })
              await remove.press('Enter')
              await expect(done).toBeFocused()
              await expect(page.getByText(summary)).toHaveCount(0)
            }
          }
          if (exit === 'review') {
            await review.press('Enter')
            await expect(page.getByRole('button', { name: t.stepWrite })).toHaveAttribute('aria-pressed', 'true')
            await remove.press('Enter')
            await expect(page.getByRole('button', { name: t.finishWithoutStep })).toBeFocused()
            await keep.click()
          } else await done.click()
        } else {
          await page.getByRole('button', { name: t.finishWithoutStep }).click()
        }
        await expect(page.getByTestId('today-screen')).toBeVisible()
        await page.reload()
        await page.getByRole('button', { name: copy.navigation.journal, exact: true }).click()
        await page.locator('.journal-list button').click()
        const detail = page.getByTestId('session-detail-screen')
        await expect(detail).toBeVisible()
        if (exit === 'removeNeed' || exit === 'review') await expect(detail).not.toContainText(chosenNeed)
        else await expect(detail).toContainText(chosenNeed)
        if (exit === 'review') await expect(detail).toContainText(t.stepWrite)
        else await expect(detail).not.toContainText(t.stepWrite)
      })
    }

    test(`reflection Back and Forward traverse steps without losing choices: ${language} ${theme}`, async ({ page }) => {
      await openApp(page, { language, theme })
      await completeQuick(page, 'anxiety')
      await page.getByRole('button', { name: t.yes, exact: true }).click()
      await page.getByRole('button', { name: t.exploreMore }).click()
      const need = page.getByRole('group', { name: t.needPrompt }).getByRole('button').first()
      await need.click()
      await page.getByRole('button', { name: t.nextStep }).click()
      const step = t.stepWrite
      await page.getByRole('button', { name: step, exact: true }).click()
      await page.goBack()
      await expect(page.getByTestId('reflection-exploration-screen')).toBeVisible()
      const opener = page.getByRole('button', { name: t.reviewStep, exact: true })
      await expect(opener).toBeFocused()
      await expect(opener).toBeInViewport({ ratio: 1 })
      await expect(need).toHaveAttribute('aria-pressed', 'true')
      await page.goForward()
      await expect(page.getByRole('button', { name: step, exact: true })).toHaveAttribute('aria-pressed', 'true')
      await page.getByRole('button', { name: copy.navigation.back, exact: true }).click()
      await expect(page.getByTestId('reflection-exploration-screen')).toBeVisible()
      await expect(opener).toBeFocused()
      await page.getByRole('button', { name: copy.navigation.back, exact: true }).click()
      await expect(page.getByTestId('reflection-explore-more')).toBeFocused()
      await page.goBack()
      await expect(page.getByTestId('today-screen')).toBeVisible()
      await page.goForward()
      await expect(page.getByTestId('reflection-screen')).toBeVisible()
      await page.goForward()
      await expect(need).toHaveAttribute('aria-pressed', 'true')
      await page.goForward()
      await expect(page.getByRole('button', { name: step, exact: true })).toHaveAttribute('aria-pressed', 'true')
      await page.getByRole('button', { name: t.keepStep }).click()
      await expect(page.getByTestId('today-screen')).toBeVisible()
      await page.goBack()
      await expect(page.getByTestId('today-screen')).toBeVisible()
      await page.goForward()
      await expect(page.getByTestId('today-screen')).toBeVisible()
      await completeQuick(page, 'joy')
      await expect(page.getByRole('button', { name: t.yes, exact: true })).toHaveAttribute('aria-pressed', 'false')
      await page.getByRole('button', { name: t.exploreMore }).click()
      await page.getByRole('button', { name: t.nextStep }).click()
      await expect(page.getByRole('button', { name: step, exact: true })).toHaveAttribute('aria-pressed', 'false')
    })

    test(`exercise draft survives leaving for Journal and returning: ${language} ${theme}`, async ({ page }, testInfo) => {
      await openApp(page, { language, theme })
      await page.getByRole('button', { name: copy.navigation.journal, exact: true }).click()
      await page.getByRole('button', { name: copy.journalScreen.unpack }).click()
      await page.getByRole('textbox', { name: chain.situation }).fill('Unfinished thought')
      await page.getByRole('textbox', { name: chain.noticed }).fill('Tension')
      await page.getByRole('button', { name: copy.navigation.back, exact: true }).click()
      await expect(page.getByTestId('journal-screen')).toBeVisible()
      await expect(page.getByTestId('journal-screen')).not.toContainText('Unfinished thought')
      await expect(page.getByRole('button', { name: copy.journalScreen.unpack })).toHaveCount(0)
      await page.getByRole('button', { name: chain.resumeEntry, exact: true }).click()
      await expect(page.getByRole('textbox', { name: chain.situation })).toHaveValue('Unfinished thought')
      await expect(page.getByRole('textbox', { name: chain.noticed })).toHaveValue('Tension')
      await page.getByRole('button', { name: chain.save }).click()
      await page.getByRole('button', { name: chain.done, exact: true }).click()
      await page.getByRole('button', { name: new RegExp(`^${copy.journalScreen.openExercises}:`) }).click()
      await page.getByRole('button', { name: chain.newEntry }).click()
      await expect(page.getByRole('textbox', { name: chain.situation })).toHaveValue('')
      await page.getByRole('textbox', { name: chain.situation }).fill('Discard only this')
      await page.getByRole('button', { name: chain.discardDraft }).click()
      await page.getByRole('button', { name: chain.cancel }).click()
      await expect(page.getByRole('button', { name: chain.discardDraft })).toBeFocused()
      await expect.poll(() => page.getByRole('button', { name: chain.discardDraft }).evaluate((button) => {
        const icon = button.querySelector('svg')!.getBoundingClientRect()
        const label = document.createRange()
        label.selectNodeContents(button.lastChild!)
        const text = label.getBoundingClientRect()
        return Math.abs(icon.y + icon.height / 2 - text.y - text.height / 2)
      })).toBeLessThan(3)
      await page.getByRole('button', { name: chain.discardDraft }).click()
      await expect(page.getByRole('dialog').getByRole('button', { name: chain.discardDraft })).toBeInViewport()
      await expect(page.getByRole('dialog').getByRole('button', { name: chain.cancel })).toBeFocused()
      await page.screenshot({ path: testInfo.outputPath('discard-draft.png') })
      await page.getByRole('dialog').getByRole('button', { name: chain.discardDraft }).click()
      await expect(page.getByRole('textbox', { name: chain.situation })).toHaveValue('')
      await expect(page.getByRole('textbox', { name: chain.situation })).toBeFocused()
      await page.getByRole('button', { name: chain.readEntries }).click()
      const saved = page.getByRole('button', { name: new RegExp(`^${chain.readEntry} 1\\b`) })
      await expect(saved).not.toHaveAccessibleName(/Unfinished thought/)
      await saved.click()
      const detail = page.getByTestId('chain-entry-detail')
      await expect(detail).toContainText('Unfinished thought')
      await expect(detail).not.toContainText('Discard only this')
    })
  }
}
