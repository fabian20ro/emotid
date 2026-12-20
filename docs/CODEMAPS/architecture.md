# Architecture Codemap

**Last Updated:** 2026-11-08

## Component Tree

```
main.tsx -> StrictMode > LanguageProvider > App
                                             |
              AppShell -> active screen selected by useAppNavigation
                 |
     Today / Arrival / Check-in / Reflection / Explore / Journal
       / Session detail / Settings / Privacy / Support / Practice
```

Check-in rendering is split by route: affect and Plutchik share
`ModelCheckInScreen`; words use `WordLadderScreen`; body uses
`BodyCompassScreen`. The typed check-in feature registry loads each screen and
its concrete model together, then injects the model into the screen. Visualizations
are resolved from the model registry. The deferred `CheckInFlowHost` owns
Arrival, route, and Reflection presentation. `useCheckInWorkflow` owns the
shared completion, crisis, revision identity, ordered persistence, retry, and
finish lifecycle; `App` wires that feature to navigation and preferences.
Other non-primary destinations remain React lazy entries.

## Non-Obvious Patterns

### Somatic Route Boundary

`BodyRegionMap` is presentation-only and hands a complete `SomaticRegion` to
`BodyCompassScreen`. The screen owns side, sensation, intensity, review, edit,
and removal state, then sends enriched `SomaticSelection` objects through the
shared model analyzer. Somatic is intentionally not registered as a generic
`ModelVisualization`.

### Portal Requirement for Fixed Overlays

All `position: fixed` overlays must use `createPortal(content, document.body)` to escape parent stacking contexts. WebKit's `backdrop-filter` creates new stacking contexts that can trap z-indexed children behind content.

Active fixed dialogs use `ModalShell`, which portals to `document.body` and
provides focus trapping. Migrated workflows render as screens, not dialogs.

### Graduated Crisis Access

Tier1-3 show crisis support alongside the reflection workflow. Only tier4
pre-acknowledgment gates the rest of reflection behind an acknowledgment wall.
Do not reintroduce binary suppression; the graduated model is intentional.
Playwright exercises this shared boundary through Quick, Body, Affect, Words,
and Plutchik completion rather than testing only one route.

### Model Loading Strategy

Every model has one promise-cached dynamic loader. The check-in feature boundary
loads the route screen, model, and applicable visualization in parallel and
injects the loaded model explicitly. Screens never depend on hidden cache timing.
Today imports a bounded six-emotion catalog view rather than hydrating the full
288-entry model catalog. Production manifest budgets assert the feature chunks
and `CheckInFlowHost` remain deferred.

Deferred screen fallback copy remains bilingual. `AppShell` observes delayed
content and focuses the real destination heading when it appears instead of
leaving focus on a temporary loading status.
On return from a verified reflection, resolve its ID against the revalidated
list once. The existing pager selects its current page; a missing row leaves
focus on the heading. Exercise loading must not delay page selection or steal
focus. Word Ladder hands lost focus to Continue on an explicit choice without
submitting the selection.

### Check-In Workflow State

`buildCheckInCompletion` is the pure current-session safety boundary. It derives support visibility
only from the current result IDs; saved history is not an input and cannot raise urgency.
It derives the body-observation outcome. An explicit Affect Map position without words
uses only optional `placement` (valence and arousal in [-1, 1]), empty selections and
empty results. #72 tabs reject unknown outcome values for the whole history; they
can load the additive field but need a refresh to display its localized summary.
Neither observation contributes words to patterns. `createSession` copies
its metadata, adding identity and serialized selections; it does not reclassify results.
`checkInWorkflowReducer` exposes idle, reflecting, saving, saved, disabled, and
failed states without a global state library. `useCheckInWorkflow` owns the
ordered write queue and guards stale base writes so an older successful write
cannot hide a newer revision failure. Saving-disabled mode performs no
repository write.

### Journal Autonomy

Journal summary presentation uses one pure policy with metric-local eligibility; it does not add
derived state to IndexedDB. `session-policy.ts` owns result relationship, selected-result filtering
and pattern eligibility without runtime catalog imports; analytics consume it directly.
`session-presentation.ts` retains localized headings and canonical label resolution.
The journal-exercise store accepts a discriminated legacy/current
union, so new four-part records need no destructive migration and old records export unchanged.
`App` reads both stores independently and passes exercise entries to Journal for one latest-entry
preview; it does not create a merged journal model or alter either export shape.
Session Detail and journal-exercise deletion call injected repository operations. This keeps
persistence, presentation, and navigation separately testable without a repository framework or
global journal store.

Single deletion updates a per-collection revision in the existing metadata transaction.
`useHistoryRecords` filters cached rows against remaining keys when that revision changes.
Session edits advance a separate `lastEdit` counter in the same transaction as the
row. The marker contains only the revision and the latest edited ID; deleting that
row removes the ID. One missed edit reads one row; a gap rereads the collection
because several IDs may have changed. The session decoder validates the snapshot
before the hook replaces matching cached records. Replacement never inserts a row.
The writer keeps its last acknowledged copy until its pending edit settles.

BroadcastChannel messages carry only the change kind. Notifications and foreground
events accelerate reconciliation. Without them, the next Journal visit, detail
access or Today disclosure rechecks IndexedDB. Session details and previews also
read the requested row for edits by older clients without a marker. Only a full
clear rotates the write epoch. New records in other tabs still require a reload.

### Browser History

`useAppNavigation` remains the single navigation owner. Each same-document History entry stores a
validated snapshot of the typed destination stack, allowing browser Back and Forward to restore the
exact route and route payload. Tab resets rotate a navigation ID; entries from an older ID are
replaced with the current root instead of reviving an abandoned check-in or utility route.

History state is intentionally ephemeral. Reload starts at Today, and route state carries only
destination names and IDs. No URL router, persistence layer, or global navigation store is needed.

## Related Codemaps

- [Frontend Components](frontend.md)
- [Emotion Models](models.md)
