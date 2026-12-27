import { expect, test, type Page } from '@playwright/test'
import { completeQuick, openApp, openSettings, recordCounts, suppressNotifications } from './helpers'
import en from '../src/i18n/en.json' with { type: 'json' }

test.use({ serviceWorkers: 'block', locale: 'en-US' })

// Simulate an abnormal close at the write boundary, not a browser eviction.
async function disconnectOnWrite(page: Page, records: string) {
  await page.evaluate(store => {
    const original = IDBDatabase.prototype.transaction
    IDBDatabase.prototype.transaction = function (this: IDBDatabase, ...args: Parameters<IDBDatabase['transaction']>) {
      const [names, mode] = args
      if (mode === 'readwrite' && [names].flat().includes(store)) {
        IDBDatabase.prototype.transaction = original
        this.close()
        this.dispatchEvent(new Event('close'))
      }
      return original.apply(this, args)
    } as IDBDatabase['transaction']
  }, records)
}

for (const records of ['sessions', 'entries'] as const) for (const notifications of [true, false]) {
  for (const erased of [false, true]) {
    test(`connection loss: ${records}, notifications=${notifications}, erased=${erased}`, async ({ page, context }) => {
      if (!notifications) await suppressNotifications(page)
      await openApp(page)
      const peer = await context.newPage()
      await peer.goto('./')
      await peer.getByTestId('today-screen').waitFor()
      await page.bringToFront()
      const button = (name: string) => page.getByRole('button', { name, exact: true })
      const session = records === 'sessions'
      const retry = button(session ? en.reflectionScreen.retrySave : en.chainAnalysis.save)
      const field = page.locator('#chain-situation')
      await disconnectOnWrite(page, records)
      if (session) {
        await completeQuick(page)
        await expect(retry).toBeVisible()
      } else {
        await button(en.navigation.journal).click()
        await button(en.journalScreen.unpack).click()
        await field.fill('Pending exercise')
        await retry.click()
        await expect(page.getByRole('alert')).toHaveText(en.chainAnalysis.saveError)
        await expect(field).toHaveValue('Pending exercise')
      }
      expect(await recordCounts(peer)).toEqual([0, 0])
      if (erased) {
        await openSettings(peer)
        const buttonInPeer = (name: string) => peer.getByRole('button', { name, exact: true })
        await buttonInPeer(en.settingsScreen.privacy).click()
        await buttonInPeer(en.privacyData.clear).click()
        await buttonInPeer(en.privacyData.confirmAction).click()
        await expect(peer.getByRole('status')).toHaveText(en.privacyData.clearSuccess)
        if (!notifications) await retry.click()
        await expect(page.getByTestId('storage-invalidated')).toBeVisible()
        expect(await recordCounts(peer)).toEqual([0, 0])
        return
      }
      await retry.click()
      if (session) await expect(page.getByTestId('session-save-status')).toHaveText(en.reflectionScreen.baseSaved)
      else await expect(page.locator('.guided-success h2')).toHaveText(en.chainAnalysis.savedTitle)
      expect(await recordCounts(peer)).toEqual(session ? [1, 0] : [0, 1])
      await peer.reload()
      await peer.getByRole('button', { name: en.navigation.journal, exact: true }).click()
      if (session) await expect(peer.locator('.journal-list button')).toContainText(/anxiety/i)
      else {
        await peer.getByRole('button', { name: en.journalScreen.openExercises }).click()
        await peer.locator('.guided-recent-list button').click()
        await expect(peer.getByTestId('chain-entry-detail')).toContainText('Pending exercise')
      }
    })
  }
}
