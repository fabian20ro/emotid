# Product Maintenance Plan

Updated 2026-12-18. Mobile migration complete. This is the active queue.
See the [cross-review after #57](cross-review-57.md) for reproduction and acceptance,
[iteration log](../ITERATION_LOG.md) for completed work, [release gates](release-quality-gates.md)
for verification, [device ledger](physical-release-evidence.md) for platform evidence,
and release scope in `docs/releases/v0.1.6.md`. Maintenance does not move that tag.

## Maintenance

Order by psychology score from the cross-review: D (9, #61), then G (8),
C (7), F (5). Preserve opt-outs, support resources and the exact search contract.

One bounded change per PR. Start with a failing regression, verify the affected
EN/RO and theme combinations, then use the release gates. After publication
verify the exact revision and [live matrix](release-quality-gates.md#opt-in-live-regression-matrix).
No telemetry, scoring or crisis policy changes.

### #62: Withdraw a fit answer (G)

1. Red: in `ReflectionScreen.test.tsx` press each active Yes, Partly and No
   again. Expect all three unpressed, focus retained, no stale hint or rejection,
   unchanged checked words and one cleared detail sent to the existing save path.
   Switching directly between answers must still work. Cover no checked words,
   a subset, all words and a named result.
2. In `ReflectionScreen.chooseFit` derive the next answer once: same answer
   means `undefined`. Use it for both draft and `onFitChange`. Preserve
   `selectedResultIds`; clear dependent next steps and do not resurrect needs
   cleared by rejection. Keep the existing buttons, visible active state and
   `aria-pressed`. No new answer kind, dialog, schema or inference from counts.
3. Verify `addReflectionDetail` clears both answer and explicit-fit marker.
   After reload, checked words are chosen, named words stay named and unchecked
   suggestions stay suggestions. Test pattern eligibility and Google eligibility
   separately: no implicit consent from a withdrawn Yes. Keep existing opt-in,
   crisis gates and exact query tests. Leave legacy decoding unchanged.
4. Playwright: keyboard and touch, EN/RO x light/dark, Chromium and WebKit.
   Hold the first write, withdraw before it finishes, then release and reload:
   one record, last choice wins. Test save failure/retry and saving off (zero
   records). Check Today after reveal, Journal row and detail. Run project
   checks and production suite; after merge rerun live matrix and focused cases.

### After #62

- C: let explicit retry reopen IndexedDB after a transient failure. Test sync
  and async failures, concurrent callers, blocked upgrades and invalidation
  during deletion. No automatic retry.
- F: defer cross-tab addition/edit sync until evidence warrants the complexity.
  Keep missed-deletion checks independent of notifications.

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
