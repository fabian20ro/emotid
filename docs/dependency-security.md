# Dependency Security Review

Reviewed December 13, 2026. Results describe the candidate lockfile, not the deployed site.

## Current Disposition

Full npm audit: **4 moderate entries**, down from 12 (1 critical, 11 moderate).
Production-only: **zero**. npm includes indirect dependents and groups advisories by
package. Dependabot reported eight individual development alerts on main (1 critical,
2 high, 4 medium, 1 low). Five of those ranges no longer match; verify after merge.
Neither a clean runtime audit nor a development label makes the build chain risk-free.

## Compatible Updates

- [cross-spawn](https://github.com/advisories/GHSA-ghv9-86vm-4v8m) 7.0.6 to 7.1.2:
  ESLint and Workbox via glob/foreground-child. Addresses the critical Windows batch
  invocation issue and [two](https://github.com/advisories/GHSA-m6qr-m48x-3xhh)
  [related](https://github.com/advisories/GHSA-w3gc-668g-rf8f) Windows issues (#32, #28,
  #31 in Dependabot). No browser process spawning. Windows contributors still need the fix.
- [terser](https://github.com/advisories/GHSA-6jpm-p5cq-9q44) 5.46.0 to 5.51.4:
  Vite and Workbox minification tooling; input source map disclosure (#27).
- [minimatch](https://github.com/advisories/GHSA-3924-r96c-gp9w) 11.0.8 to 11.0.13
  on both ESLint paths (#34). typescript-eslint 8.65.0 to 8.75.0 also moves its parser
  from vulnerable minimatch 10 to 11.0.13 inside the existing dependency ranges.

Lockfile only for dependency changes. No peer bypass, new overrides, forced updates or
PWA plugin downgrade. Existing Babel/EJS overrides unchanged.

## Remaining Workbox Path

`vite-plugin-pwa@1.3.0 -> workbox-build@7.4.1 -> glob@11.1.0 -> minimatch@10.2.6`.

- [glob cancellation](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) and
  [absolute ignore patterns](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g):
  Workbox uses synchronous globbing without AbortSignal in
  `workbox-build/build/lib/get-file-details.js`. Do not rely on ignore rules to exclude
  sensitive files from published assets. Workbox still requests ^11.0.1; both fixes
  require glob 14.0.6 or newer.
- [minimatch amplification](https://github.com/advisories/GHSA-g3hv-75wg-m249) and
  [escaping](https://github.com/advisories/GHSA-c859-jr93-m5j4):
  glob requests ^10.1.1; both fixes require minimatch 11.0.8 or newer.
  Vite precache patterns are fixed in the repository, not supplied by journal users.

Recheck when Workbox changes its glob range or supported backports ship. Reassess
before introducing untrusted patterns or changing the build inputs. The earlier deepmerge
finding is absent from this audit snapshot; no deepmerge patch is claimed.

## Operational Controls

PR workflows retain read-only permissions. Only the deploy job has Pages/OIDC write permissions;
publishing is restricted to main. Top-level concurrency retains an in-progress main workflow
through deployed smoke while permitting superseded PR cancellation. New pending main runs can
still supersede older pending runs; an already-running publication must finish.

Workflow actions are pinned to full upstream SHAs resolved from the existing major tags on
November 8, 2026, with version comments and weekly Dependabot action updates. Pinning top-level
actions does not freeze every nested action, package installation, or runner image.
See [GitHub concurrency](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency)
and [secure action use](https://docs.github.com/en/actions/reference/security/secure-use).

Build only reviewed code; do not expose development/test servers to untrusted networks.
No audit suppression, vendored dependency fork or new production network behavior was added.

## Verification And Reassessment

Keep clean `npm ci`, `npm ls --depth=0`, full product checks, frozen production Chromium/WebKit,
PWA lifecycle and retry-isolation tests, performance, local deployed smoke and language Fast
Refresh. Use the maintained release-quality gates; exact results belong in `ITERATION_LOG.md`.

Repeat full and production-only audits before the next dependency change, when an advisory is
updated, when the relevant package owners publish support for fixes, or when inspected input
sources change. Historical October remediation remains in the iteration log, not a current
zero-risk statement.
