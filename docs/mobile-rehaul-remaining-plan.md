# Product Maintenance Plan

Updated 2026-12-18. Mobile migration complete. This is the active queue.
See the [current review](audit-2026-12-18.md) for reproduction and acceptance,
[iteration log](../ITERATION_LOG.md) for completed work, [release gates](release-quality-gates.md)
for verification, [device ledger](physical-release-evidence.md) for platform evidence,
and release scope in `docs/releases/v0.1.6.md`. Maintenance does not move that tag.

## Next changes, in order

1. **P2: informed choices.** Associate the Google toggle with its disclosure.
   Make the export's contents and persistence clear before download. Keep
   the existing opt-outs, link preview and exact search contract.
2. **P2: honest guidance.** Correct offline scope and point to the actual
   screen for optional fit choices without pressuring a particular answer.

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
