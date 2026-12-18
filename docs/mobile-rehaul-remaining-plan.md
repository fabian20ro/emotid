# Product Maintenance Plan

Updated 2026-12-18. Mobile migration complete. This is the active queue.
See the [cross-review after #57](cross-review-57.md) for reproduction and acceptance,
[iteration log](../ITERATION_LOG.md) for completed work, [release gates](release-quality-gates.md)
for verification, [device ledger](physical-release-evidence.md) for platform evidence,
and release scope in `docs/releases/v0.1.6.md`. Maintenance does not move that tag.

## Maintenance

Recommended next: let explicit retry reopen IndexedDB after a transient
open failure (C). Test synchronous and asynchronous failures, concurrent
callers, blocked upgrades and invalidation during deletion. No automatic retry.
Then address withdrawing a fit answer (G) and decide Today preview privacy (D).
See the cross-review for the remaining priorities. Preserve opt-outs, support
resources and the exact search contract.

One bounded change per PR. Start with a failing regression, verify the affected
EN/RO and theme combinations, then use the release gates. After publication
verify the exact revision and [live matrix](release-quality-gates.md#opt-in-live-regression-matrix).
No telemetry, scoring or crisis policy changes.

## Revisit only with evidence

- [Build dependencies](dependency-security.md): compatible Workbox update,
  supported backport or changed input exposure. No forced downgrades.
- [History](history-hydration.md): measure slow-device or longer-note behavior
  before changing persistence. Keep large fixtures and probes loopback-only.
- [PWA](pwa-old-tab-update.md) and [WebKit](webkit-registration-investigation.md):
  preserve first failure traces; distinguish registration, startup and offline
  reopen. Do not mask failures with retries or clear user data.
- [Vocabulary](catalog-guidance-review-workflow.md): review a reachable group
  bilingually with provenance; no automated inference of needs or bulk fill.
- [Comprehension](moderated-comprehension-validation.md) and native evidence:
  synthetic review cannot replace participants, low-tier Android timing or
  screen-reader speech. Keep waived and unavailable rows distinct from passes.
  Use iOS Simulator for Apple functional coverage, not a physical iPhone.
