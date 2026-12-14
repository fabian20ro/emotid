import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { parse } from 'yaml'

const readYaml = (path) => parse(readFileSync(new URL(path, import.meta.url), 'utf8'))
const deploy = readYaml('../.github/workflows/deploy.yml')

test('browser jobs share a digest-pinned image matching the locked Playwright runtime', () => {
  const live = readYaml('../.github/workflows/live-regression.yml').jobs.live
  const diagnosis = readYaml('../.github/workflows/pwa-reopen.yml').jobs.reproduce
  const { packages } = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'))
  const version = packages['node_modules/playwright-core'].version
  const image = deploy.jobs.build.container?.image
  assert.match(image, /^mcr\.microsoft\.com\/playwright:v\d+\.\d+\.\d+-noble@sha256:[a-f0-9]{64}$/)
  assert.ok(image.includes(`:v${version}-noble@`), `Expected Playwright ${version}, got ${image}`)
  for (const job of [deploy.jobs.build, deploy.jobs['deployed-smoke'], live, diagnosis]) {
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
  for (const name of ['deploy', 'deployed-smoke']) assert.equal(deploy.jobs[name].if, mainOnly)
  for (const step of deploy.jobs.build.steps.filter((step) => /actions\/(configure-pages|upload-pages-artifact)@/.test(step.uses ?? ''))) {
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
  assert.equal(deploy.jobs.deploy.needs, 'build')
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
  const steps = deploy.jobs.build.steps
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
  const steps = deploy.jobs.build.steps
  const suite = steps.findIndex((step) => step.run === 'npm run test:pwa')
  const upload = steps.findIndex((step) => step.with?.name === 'pwa-lifecycle-evidence')
  assert.ok(suite >= 0 && upload > suite)
  assert.equal(steps[upload].if, 'always()')
  assert.match(steps[upload].uses, /^actions\/upload-artifact@/)
  assert.equal(steps[upload].with.path, 'test-results/pwa/')
})

test('CI diagnoses and retains PWA failures before the broad browser suite clears test output', () => {
  const steps = deploy.jobs.build.steps
  const browser = steps.findIndex((step) => step.run === 'npm run test:e2e')
  assert.ok(browser >= 0)
  for (const command of ['npm run test:pwa', 'npm run test:pwa:retry']) {
    const index = steps.findIndex((step) => step.run === command)
    assert.ok(index >= 0 && index < browser, command)
  }
  for (const artifact of ['pwa-lifecycle-evidence', 'pwa-retry-evidence']) {
    const index = steps.findIndex((step) => step.with?.name === artifact)
    assert.ok(index >= 0 && index < browser, artifact)
  }
})

test('CI measures hydration separately and retains its evidence without publishing the instrumented build', () => {
  const steps = deploy.jobs.build.steps
  const suite = steps.findIndex((step) => step.run === 'npm run test:hydration:run')
  const upload = steps.findIndex((step) => step.with?.name === 'hydration-evidence')
  assert.ok(suite >= 0 && upload > suite)
  assert.equal(steps[upload].if, 'always()')
  assert.equal(steps[upload].with.path, 'test-results/hydration/')
  assert.equal(steps.find((step) => step.uses?.startsWith('actions/upload-pages-artifact@')).with.path, './dist')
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
