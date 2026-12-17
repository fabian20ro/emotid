import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'

function listTests(url) {
  const env = { ...process.env }
  delete env.DEPLOYED_BASE_URL
  if (url !== undefined) env.DEPLOYED_BASE_URL = url
  return spawnSync(process.execPath, [
    'node_modules/playwright/cli.js', 'test', '--config=playwright.live.config.ts', '--list',
  ], { env, encoding: 'utf8', timeout: 30_000 })
}

for (const url of [undefined, '', '/emotid/', 'file:///tmp/emotid/', 'https://user:password@example.com/', 'https://example.com/?target=other', 'https://example.com/#other']) {
  test(`rejects unsafe or implicit live target: ${url}`, () => {
    const result = listTests(url)
    assert.equal(result.status, 1)
    assert.match(result.stderr, /DEPLOYED_BASE_URL must be an explicit HTTP\(S\) URL without credentials, query or hash/)
  })
}

test('discovers only the bounded storage, Google preview and PWA matrix without launching browsers', () => {
  const result = listTests('https://example.com/emotid')
  assert.equal(result.status, 0, result.stderr)
  const previews = result.stdout.split('\n').filter(line => line.includes('google-preview.spec.ts'))
  assert.equal(previews.length, 8)
  for (const browser of ['chromium', 'webkit']) {
    for (const variant of ['en light', 'en dark', 'ro light', 'ro dark']) {
      assert.ok(previews.some(line => line.includes(`[storage-${browser}]`) && line.endsWith(variant)), `${browser} ${variant}`)
    }
  }
  assert.match(result.stdout, /Total: 72 tests in 5 files/)
  assert.ok(result.stdout.includes('data-erasure.spec.ts'))
  for (const project of ['storage-chromium', 'storage-webkit', 'pwa-chromium', 'pwa-webkit']) {
    assert.ok(result.stdout.includes(`[${project}]`))
  }
})
