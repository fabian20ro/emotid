# Dependency Security Review

Reviewed December 25, 2026 against main `2049ae9` (#116), npm 11.19.0.

## Current Disposition

Full npm audit: **4 moderate entries**, unchanged after a dry run.
Production-only: **zero**. npm includes indirect dependents and groups advisories
by package. Dependabot reported two moderate development alerts on main:
[#29](https://github.com/fabian20ro/emotid/security/dependabot/29) and
[#26](https://github.com/fabian20ro/emotid/security/dependabot/26) (minimatch).
GitHub marked #33 withdrawn, not patched.
Neither a clean runtime audit nor a development label makes the build chain risk-free.

## Compatibility Decision

The registry lists glob 11.1.0 and minimatch 10.2.6 as the highest versions
in the affected dependency ranges. Both simulations left them unchanged:

```sh
npm audit fix --dry-run --package-lock-only --ignore-scripts
npm update workbox-build glob minimatch --dry-run --package-lock-only --ignore-scripts --no-audit
```

The forced proposal downgrades vite-plugin-pwa to 1.1.0 outside the
declared range. The 2.0.0 major still requests workbox-build ^7.4.1,
which currently resolves to the same 7.4.1. ESLint and typescript-eslint
already resolve minimatch 11.0.13 independently of Workbox.
No dependency changes or new overrides.

## Remaining Workbox Path

`vite-plugin-pwa@1.3.0 -> workbox-build@7.4.1 -> glob@11.1.0 -> minimatch@10.2.6`.

- [glob cancellation](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4):
  Workbox uses synchronous globbing without AbortSignal in
  `workbox-build/build/lib/get-file-details.js`. Do not rely on ignore rules to exclude
  sensitive files from published assets. Workbox still requests ^11.0.1;
  no patched 11.x release is available. The advisory fixes start at 13.0.7
  and 14.0.2 on their respective lines. Check `npm audit --json` under
  `vulnerabilities.glob.via`: the package summary also includes minimatch,
  so resolving cancellation alone does not establish a clean subtree.
- [minimatch amplification](https://github.com/advisories/GHSA-g3hv-75wg-m249) and
  [escaping](https://github.com/advisories/GHSA-c859-jr93-m5j4):
  glob requests ^10.1.1; #26 is fixed in 11.0.1 and #29 in 11.0.8.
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
