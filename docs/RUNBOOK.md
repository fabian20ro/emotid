# Emot-ID Runbook

Client-only PWA. [Production](https://fabian20ro.github.io/emotid/) ·
[Development](CONTRIB.md) · [Verification and publication](release-quality-gates.md)

## Update or route failed

1. Preserve unfinished work. Note browser, route, time, failed resource and HTTP
   status. Never include journal text or exports in a ticket.
2. Check the exact main revision and its Pages and deployed-smoke jobs. A
   documentation-only change can skip publication. A successful build alone
   is not evidence that a specific browser has activated the update.
3. For an update, finish work in **all** Emot-ID tabs and installed windows,
   close them and reopen online. A waiting worker deliberately keeps the old
   version available to open clients. See [retained tabs](pwa-old-tab-update.md).
4. For a route error, use Back to avoid a document reload. Explicit reload
   can lose drafts. Settings can restore its destination once. If reopening
   fails, preserve first-failure evidence before retrying or changing caches.

**Do not clear site data to troubleshoot updates.** It can destroy local
journals and preferences. There is no server copy to restore.

## Storage or deletion failed

- An unavailable history is not proof of deletion. Check the in-app status.
  On a schema block, finish work in older tabs and close them before reloading.
  On invalidation after erasure, do not try to write back a stale draft.
- If only preference reset failed, retry that step, not deletion. If collection
  deletion failed, one collection may already be empty. Follow the specific
  in-app message. Saving and Google link choices survive a successful reset.
- For development use an isolated disposable browser profile with synthetic
  data. Exercise the app's deletion flow or discard the test profile. Never
  run an origin-wide reset on a user's profile.

## Verification

Use the [release gates](release-quality-gates.md) for commands, scope and
platform distinctions. Record revision-specific results in the
[iteration log](../ITERATION_LOG.md) and device evidence in the
[physical ledger](physical-release-evidence.md). Playwright does not verify
native speech, gestures or physical-device performance.
