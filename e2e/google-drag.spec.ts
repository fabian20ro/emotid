import { expect, test } from '@playwright/test'
import { completeQuick, openApp, openSettings, suppressNotifications } from './helpers'
import en from '../src/i18n/en.json' with { type: 'json' }

test.use({ viewport: { width: 1280, height: 900 }, isMobile: false, hasTouch: false, serviceWorkers: 'block' })

test('revoking Google links in another tab blocks a native drag without notifications', async ({ page, context }) => {
  await suppressNotifications(page)
  await openApp(page)
  await completeQuick(page)
  await page.getByRole('button', { name: en.reflectionScreen.yes, exact: true }).click()
  await page.getByRole('button', { name: en.reflectionScreen.exploreMore }).click()
  const link = page.getByTestId('external-ai-link')
  const href = await link.getAttribute('href')
  expect(href).toContain('https://www.google.com/search?udm=50&q=')
  await page.evaluate(() => {
    const target = document.createElement('div')
    target.id = 'local-drop'
    target.style.cssText = 'position:fixed;left:10px;top:200px;width:120px;height:120px;z-index:100'
    document.body.append(target)
    document.addEventListener('dragstart', e => {
      target.dataset.blocked = String(e.defaultPrevented)
    })
    target.addEventListener('dragover', e => e.preventDefault())
    target.addEventListener('drop', e => {
      e.preventDefault()
      target.textContent = e.dataTransfer?.getData('text/uri-list') ?? ''
    })
  })
  const target = page.locator('#local-drop')
  await link.dragTo(target)
  await expect(target).toHaveText(href!)
  await target.evaluate(el => { el.textContent = '' })

  const other = await context.newPage()
  await other.goto('./')
  await openSettings(other)
  await other.getByRole('button', { name: en.settingsScreen.privacy, exact: true }).click()
  const toggle = other.getByRole('switch', { name: en.privacyData.external })
  await toggle.click()
  await expect(toggle).not.toBeChecked()
  await page.bringToFront()
  await expect(link).toHaveAttribute('href', href!)
  await link.dragTo(target)
  await expect(target).toHaveAttribute('data-blocked', 'true')
  await expect(target).toBeEmpty()
  await expect(link).toHaveCount(0)
})
