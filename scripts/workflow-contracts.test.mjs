import { spawnSync } from 'node:child_process'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { parse } from 'yaml'

const readYaml = (path) => parse(readFileSync(new URL(path, import.meta.url), 'utf8'))
const benchmarks = readYaml('../.github/workflows/benchmarks.yml')
const deploy = readYaml('../.github/workflows/deploy.yml')

test('browser jobs share a digest-pinned image matching the locked Playwright runtime', () => {
  const live = readYaml('../.github/workflows/live-regression.yml').jobs.live
  const diagnosis = readYaml('../.github/workflows/pwa-reopen.yml').jobs.reproduce
  const { packages } = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'))
  const version = packages['node_modules/playwright-core'].version
  const image = deploy.jobs.checks.container?.image
  assert.match(image, /^mcr\.microsoft\.com\/playwright:v\d+\.\d+\.\d+-noble@sha256:[a-f0-9]{64}$/)
  assert.ok(image.includes(`:v${version}-noble@`), `Expected Playwright ${version}, got ${image}`)
  for (const job of [deploy.jobs.browser, benchmarks.jobs.measure, deploy.jobs.checks, deploy.jobs['deployed-smoke'], live, diagnosis]) {
    assert.equal(job.container?.image, image)
    assert.ok(job.steps.every(step => !/playwright install|apt-get/.test(step.run ?? '')))
  }
  assert.equal(live['timeout-minutes'], 15)
  assert.equal(deploy.jobs.deploy.container, undefined)
})

test('stacked codex PRs receive checks without extending push publication triggers', () => {
  assert.deepEqual(deploy.on.pull_request.branches, ['main', 'codex/**'])
  assert.deepEqual(deploy.on.push.branches, ['main'])
})

test('only main can publish and only the deploy job has write permission', () => {
  const mainOnly = "github.ref == 'refs/heads/main' && github.event_name != 'pull_request'"
  assert.deepEqual(deploy.permissions, { contents: 'read' })
  assert.equal(deploy.jobs.deploy.if, "!cancelled() && needs.build.result == 'success' && needs.checks.result == 'success' && " + mainOnly)
  assert.equal(deploy.jobs['deployed-smoke'].if, "!cancelled() && needs.deploy.result == 'success' && " + mainOnly)
  for (const step of deploy.jobs.checks.steps.filter((step) => /actions\/(configure-pages|upload-pages-artifact)@/.test(step.uses ?? ''))) {
    assert.equal(step.if, mainOnly)
  }
  assert.deepEqual(deploy.jobs.deploy.permissions, { contents: 'read', pages: 'write', 'id-token': 'write' })
  for (const [name, job] of Object.entries(deploy.jobs)) {
    if (name !== 'deploy') assert.ok(!Object.values(job.permissions ?? {}).includes('write'))
  }
})

test('only superseded PR runs may cancel in-progress work; publication stays serialized through smoke', () => {
  assert.equal(deploy.concurrency['cancel-in-progress'], "${{ github.event_name == 'pull_request' }}")
  assert.equal(deploy.concurrency.group, 'pages-${{ github.ref }}')
  assert.deepEqual(deploy.jobs.deploy.needs, ['build', 'checks'])
  assert.equal(deploy.jobs['deployed-smoke'].needs, 'deploy')
  assert.equal(deploy.jobs.deploy.concurrency, undefined)
  assert.equal(deploy.jobs['deployed-smoke'].concurrency, undefined)
})

test('every workflow action is immutable and has a weekly update path', () => {
  for (const file of readdirSync(new URL('../.github/workflows/', import.meta.url))) {
    const workflow = readYaml(`../.github/workflows/${file}`)
    for (const job of Object.values(workflow.jobs)) for (const step of job.steps ?? []) {
      if (step.uses) assert.match(step.uses, /^[\w-]+\/[\w/-]+@[a-f0-9]{40}$/, `${file}: ${step.uses}`)
    }
  }
  const dependabot = readYaml('../.github/dependabot.yml')
  assert.equal(dependabot.version, 2)
  assert.ok(dependabot.updates.some((update) => update['package-ecosystem'] === 'github-actions'
    && update.directory === '/' && update.schedule.interval === 'weekly'))
})

test('CI retains the deliberate first-failure trace even when retry verification succeeds', () => {
  const steps = deploy.jobs.checks.steps
  const retry = steps.findIndex((step) => step.run === 'npm run test:pwa:retry')
  assert.ok(retry >= 0)
  const upload = steps.findIndex((step) => step.with?.name === 'pwa-retry-evidence')
  assert.ok(upload > retry)
  assert.equal(steps[upload].if, 'always()')
  assert.match(steps[upload].uses, /^actions\/upload-artifact@/)
  assert.deepEqual(steps[upload].with.path.trim().split('\n'), ['.reports/pwa-retry.json', 'test-results/pwa-retry/'])
  assert.equal(steps[upload].with['include-hidden-files'], true)
})

test('CI retains old-tab lifecycle evidence on success as well as failure', () => {
  const steps = deploy.jobs.checks.steps
  const suite = steps.findIndex((step) => step.run === 'npm run test:pwa')
  const upload = steps.findIndex((step) => step.with?.name === 'pwa-lifecycle-evidence')
  assert.ok(suite >= 0 && upload > suite)
  assert.equal(steps[upload].if, 'always()')
  assert.match(steps[upload].uses, /^actions\/upload-artifact@/)
  assert.equal(steps[upload].with.path, 'test-results/pwa/')
})

test('production shards are isolated from PWA evidence and publish matching proof', () => {
  const { browser, checks } = deploy.jobs
  assert.deepEqual(browser.strategy.matrix.shard, [1, 2])
  assert.equal(browser.name, 'browser ${{ matrix.shard }}/2')
  assert.equal(checks.name, 'verified ${{ github.event.number }} ${{ github.event.pull_request.base.sha }} ${{ needs.plan.outputs.tree }}')
  const suite = browser.steps.find(step => step.run?.startsWith('npm run test:e2e'))
  assert.equal(suite.run, 'npm run test:e2e -- --shard=${{ matrix.shard }}/2 --workers=1')
  assert.equal(suite.env.E2E_PRODUCTION, 'true')
  assert.ok(browser.steps.some(step => step.with?.name === 'playwright-report-${{ matrix.shard }}'))
  for (const command of ['npm run test:pwa', 'npm run test:pwa:retry']) {
    assert.equal(checks.steps.find(step => step.run === command).if, "needs.plan.outputs.mode == 'full'")
  }
  assert.equal(checks.steps.find(step => step.run === 'npm run test:e2e -- e2e/smoke.spec.ts').if, "needs.plan.outputs.mode == 'smoke'")
})

test('aggregate status rejects failures, missing checks and unexpected skips', () => {
  const gate = deploy.jobs.build
  assert.deepEqual(gate.needs, ['plan', 'checks', 'browser'])
  assert.equal(gate.if, 'always()')
  for (const MODE of ['docs', 'smoke', 'browser', 'full', 'unknown']) {
    for (const CHECKS of ['success', 'failure', 'skipped']) for (const BROWSER of ['success', 'failure', 'skipped']) {
      const expected = { docs: 'skipped:skipped', smoke: 'success:skipped', browser: 'success:success', full: 'success:success' }
      const result = spawnSync('bash', ['-c', gate.steps[0].run], { env: { PLAN: 'success', MODE, CHECKS, BROWSER } })
      assert.equal(result.status === 0, expected[MODE] === CHECKS + ':' + BROWSER)
    }
  }
})

test('only manual benchmarks measure full hydration and mobile timings; functional contract remains required', () => {
  assert.deepEqual(Object.keys(benchmarks.on), ['workflow_dispatch'])
  assert.deepEqual(benchmarks.permissions, { contents: 'read' })
  const steps = benchmarks.jobs.measure.steps
  assert.ok(steps.some(step => step.run === 'npm run test:performance:run'))
  assert.ok(deploy.jobs.checks.steps.some(step => step.run === 'npm run test:hydration:run -- hydration-contract.spec.ts'))
  const suite = steps.findIndex((step) => step.run === 'npm run test:hydration:run')
  const upload = steps.findIndex((step) => step.with?.name === 'hydration-evidence')
  assert.ok(suite >= 0 && upload > suite)
  assert.equal(steps[upload].if, 'always()')
  assert.equal(steps[upload].with.path, 'test-results/hydration/')
  assert.equal(deploy.jobs.checks.steps.find((step) => step.uses?.startsWith('actions/upload-pages-artifact@')).with.path, './dist')
})

test('PWA diagnosis stays read-only, bounded and native x64 with no application retries', () => {
  const workflow = readYaml('../.github/workflows/pwa-reopen.yml')
  assert.deepEqual(workflow.permissions, { contents: 'read' })
  assert.equal(workflow.on.push, undefined)
  assert.deepEqual(Object.keys(workflow.jobs), ['reproduce'])
  const job = workflow.jobs.reproduce
  assert.equal(job['runs-on'], 'ubuntu-24.04')
  assert.equal(job['timeout-minutes'], 20)
  assert.equal(job.permissions, undefined)
  assert.equal(job.strategy, undefined)
  for (const path of ['package.json', 'package-lock.json']) assert.ok(workflow.on.pull_request.paths.includes(path))
  const runs = job.steps.filter(step => step.run).map(step => step.run)
  assert.ok(runs.includes('npm ci'))
  assert.ok(runs.includes('git -c safe.directory="$GITHUB_WORKSPACE" diff --exit-code HEAD -- package.json package-lock.json'))
  assert.ok(!runs.some(run => run.startsWith('npm install')))
  assert.ok(runs.some(run => run.includes("process.platform!=='linux'||process.arch!=='x64'")))
  const browserRuns = runs.filter(run => run.startsWith('npx playwright test'))
  assert.equal(browserRuns.length, 1)
  for (const run of browserRuns) assert.match(run, /--retries=0\b/)
  const upload = job.steps.find(step => step.with?.name === 'pwa-reopen-diagnosis')
  assert.equal(upload.if, 'always()')
  assert.equal(upload.with['include-hidden-files'], true)
})
