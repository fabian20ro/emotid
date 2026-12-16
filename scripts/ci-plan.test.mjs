import { test } from 'node:test'
import assert from 'node:assert/strict'
import { classify, verifiedMerge } from './ci-plan.mjs'

const merge = { sha: 'merge', before: 'base', parents: ['base', 'head'], tree: 'tree', repo: 'user/app' }
const pr = { number: 7, merged_at: 'today', merge_commit_sha: 'merge', base: { ref: 'main' }, head: { sha: 'head' } }
const run = { id: 1, event: 'pull_request', conclusion: 'success', head_sha: 'head',
  head_repository: { full_name: 'user/app' }, pull_requests: [] }
const jobs = ['build', 'browser 1/2', 'browser 2/2', 'verified 7 base tree'].map(name => ({ name, conclusion: 'success' }))

test('only an exact successful PR merge qualifies', () => {
  assert.ok(verifiedMerge(merge, pr, run, jobs))
  for (const change of [{ tree: 'other' }, { before: 'other' }, { parents: ['base'] }, { parents: ['base', 'other'] }]) {
    assert.ok(!verifiedMerge({ ...merge, ...change }, pr, run, jobs))
  }
  for (const change of [{ merged_at: null }, { merge_commit_sha: 'other' }, { number: 8 }]) {
    assert.ok(!verifiedMerge(merge, { ...pr, ...change }, run, jobs))
  }
  for (const change of [{ conclusion: 'failure' }, { event: 'push' }, { head_sha: 'other' },
    { head_repository: null }]) {
    assert.ok(!verifiedMerge(merge, pr, { ...run, ...change }, jobs))
  }
  for (const job of jobs) {
    assert.ok(!verifiedMerge(merge, pr, run, jobs.filter(item => item !== job)))
    assert.ok(!verifiedMerge(merge, pr, run, jobs.map(item => item === job ? { ...item, conclusion: 'skipped' } : item)))
  }
})

test('only known documentation is cheap; unknowns, mixed paths and manual runs fail closed', () => {
  assert.equal(classify('pull_request', ['ITERATION_LOG.md', 'docs/guide.md']), 'docs')
  assert.equal(classify('push', ['README.md']), 'docs')
  assert.equal(classify('workflow_dispatch', ['README.md']), 'full')
  for (const paths of [[], ['public/readme.md'], ['docs/a.md', 'src/App.tsx'], ['vite.config.ts'], ['package-lock.json']]) {
    assert.equal(classify('pull_request', paths), 'full')
  }
  assert.equal(classify('pull_request', ['e2e/smoke.spec.ts']), 'browser')
  assert.equal(classify('push', ['e2e/smoke.spec.ts']), 'full')
})
