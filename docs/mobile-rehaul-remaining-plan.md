# Product Maintenance Plan

Updated 2026-12-18. Mobile migration complete. This is the active queue.
See the [cross-review after #57](cross-review-57.md) for reproduction and acceptance,
[iteration log](../ITERATION_LOG.md) for completed work, [release gates](release-quality-gates.md)
for verification, [device ledger](physical-release-evidence.md) for platform evidence,
and release scope in `docs/releases/v0.1.6.md`. Maintenance does not move that tag.

## Maintenance

After the Today disclosure (D) and reversible fit answers (G), the next
priority by psychology score is C (7). Keep F (5) deferred.

### #63: Retry a transient IndexedDB open failure (C)

1. Reproduce a single failed open in `createGuardedStore`, both a synchronous
   exception and an asynchronous request error. Concurrent callers should
   share one attempt; the next explicit attempt should succeed without reload.
2. Release only the failed opening promise for a recoverable failure. Keep
   successful connection reuse, blocked-upgrade handling, epoch and deletion
   invalidation intact. No automatic retry loop or storage reset.
3. Test the metadata read abort, a blocked upgrade and deletion from another
   tab. Never revive stale writes. Cover both repositories sharing the store.
4. Playwright: simulate a transient failure, retry via the visible action and
   reload. Verify one record with the latest detail; verify no write after
   opt-out. Run project checks and production browser tests. After publication
   verify the exact revision and [live matrix](release-quality-gates.md#opt-in-live-regression-matrix).

Keep cross-tab addition/edit sync (F) deferred until evidence warrants the
complexity. Missed-deletion checks remain independent of notifications.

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
