# Emot-ID

> **[Try the live app](https://fabian20ro.github.io/emotid/)**

Current release: **[v0.1.6](https://github.com/fabian20ro/emotid/releases/tag/v0.1.6)**

Privacy-first PWA for exploring emotions through words, body sensations, and affect mapping.

## Product Flow

- **Today** opens Affect Map directly, keeps route guidance one tap away, and offers quick words.
- **Arrival** guides uncertainty toward placement, words, or body signals.
- **Body Compass** offers front, back, and accessible list selection, then records a sensation and
  intensity before suggesting possible words.
- **Affect Map** places a state by energy and pleasantness.
- **Word Ladder** moves from broad feeling families toward more precise language.
- **Plutchik** explores possible blends between two primary emotions.
- **Explore** separates ways to notice and name from comparison and vocabulary learning.
- **Reflection** presents tentative meaning, an explicit fit check, optional needs, and a user-chosen next step.
- **Journal** keeps optional local reflections and guided chain-analysis entries, delays aggregate
  summaries until three saved check-ins, and supports deletion of one check-in at a time.

## Features

- English and Romanian interface.
- Local-only IndexedDB journal; no account, telemetry, or cloud sync.
- JSON export of reflections, exercises and preferences. If preferences cannot
  be read, the app reports a partial export with `preferences: null` and
  `preferencesUnavailable: true`. If either journal store fails, no file is
  generated. Deleting data in the app does not remove downloaded files.
- Deterministic support prompts with actionable resources and no diagnosis from selected words.
- Optional Google Search AI Mode link, enabled by default with an explicit opt-out. Opening it sends the full question shown in the preview: a fixed prompt with the emotion names, not journal notes.
- Light and dark themes, keyboard operation, route focus management, reduced-motion support, and mobile reflow.
- Installable offline PWA with tested update and data-retention behavior.

## Tech Stack

- React 19 + TypeScript 5.9
- Vite 7 + vite-plugin-pwa
- Tailwind CSS 4
- Framer Motion 12
- Vitest + Testing Library

## Local Development

Requires Node.js 20.19+, 22.13+, or 24+.

```bash
npm ci
npm run dev
```

## Verification and maintenance

Start with `npm run check`. Browser and device checks are separate. Playwright
emulates mobile profiles in Chromium and WebKit; it does not verify native
screen-reader speech or hardware performance.

- [Contributing](docs/CONTRIB.md): development commands and conventions.
- [Maintenance plan](docs/mobile-rehaul-remaining-plan.md): priorities and open decisions.
- [Release gates](docs/release-quality-gates.md): browser, PWA, performance, native
  and [live checks](docs/release-quality-gates.md#opt-in-live-regression-matrix).
- [Runbook](docs/RUNBOOK.md): update and storage recovery without deleting journals.

## Method Context

The optional exploration methods draw from Plutchik's emotion model, hierarchical emotion vocabularies, circumplex affect models, and body-awareness research. Emot-ID is a reflection tool, not therapy, diagnosis, or emergency care.

## License

MIT
