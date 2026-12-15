import { execFileSync } from 'node:child_process'
import { appendFileSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export function classify(event, paths) {
  if (!paths.length || event === 'workflow_dispatch') return 'full'
  const code = paths.filter(path => !/^(?:[^/]+|docs\/.+)\.md$/.test(path))
  if (!code.length) return 'docs'
  // Only test-only changes can safely omit the service-worker lifecycle.
  if (event === 'pull_request' && code.every(path => path.startsWith('e2e/'))) return 'browser'
  return 'full'
}

export function verifiedMerge({ sha, before, parents, tree, repo }, pr, run, jobs) {
  return parents.length === 2 && before === parents[0] && parents[1] === pr.head.sha
    && pr.merged_at && pr.merge_commit_sha === sha && pr.base.ref === 'main'
    && run.event === 'pull_request' && run.conclusion === 'success'
    && run.head_sha === parents[1] && run.head_repository?.full_name === repo
    && ['build', 'browser 1/2', 'browser 2/2', `verified ${pr.number} ${before} ${tree}`].every(name =>
      jobs.some(job => job.name === name && job.conclusion === 'success'))
}

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' })
const changed = base => git('diff', '--no-renames', '--name-only', '-z', base, 'HEAD', '--').split('\0').filter(Boolean)

function plan(event, payload, tree) {
  if (event === 'workflow_dispatch') return 'full'
  if (event === 'pull_request') return classify(event, changed(payload.pull_request.base.sha))
  const { GITHUB_REPOSITORY: repo, GITHUB_SHA: sha } = process.env
  const api = path => JSON.parse(execFileSync('gh', ['api', 'repos/' + repo + '/' + path],
    { encoding: 'utf8' }))
  const workflow = 'actions/workflows/deploy.yml/runs?'
  const before = payload.before
  if (classify(event, changed(before)) === 'docs') {
    const last = api(workflow + 'branch=main&event=push&status=success&per_page=1').workflow_runs[0]
    if (last && classify(event, changed(last.head_sha)) === 'docs') return 'docs'
    return 'full'
  }
  const parents = git('show', '-s', '--format=%P', 'HEAD').trim().split(' ')
  if (parents.length !== 2 || parents[0] !== before) return 'full'
  const pr = api('commits/' + sha + '/pulls').find(p => p.merge_commit_sha === sha && p.merged_at)
  if (!pr) return 'full'
  const runs = api(workflow + 'event=pull_request&head_sha=' + parents[1] + '&per_page=5').workflow_runs
  for (const run of runs.filter(item => item.conclusion === 'success')) {
    const { jobs } = api('actions/runs/' + run.id + '/jobs')
    if (verifiedMerge({ sha, before, parents, tree, repo }, pr, run, jobs)) return 'smoke'
  }
  return 'full'
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const tree = git('rev-parse', 'HEAD^{tree}').trim()
  let mode = 'full'
  try {
    mode = plan(process.env.GITHUB_EVENT_NAME, JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8')), tree)
  } catch {
    console.warn('Cannot establish change or PR evidence; running full checks.')
  }
  console.log({ tree, mode })
  appendFileSync(process.env.GITHUB_OUTPUT, `tree=${tree}\nmode=${mode}\n`)
}
