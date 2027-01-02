# Iteration Log

> Append-only journal of AI agent work sessions on this project.
> **Add an entry at the end of every iteration.**
> When patterns emerge (same issue 2+ times), promote to `LESSONS_LEARNED.md`.

## Format

Each entry should follow this structure:

---

### [YYYY-MM-DD] Brief Description of Work Done

**Context:** What was the goal / what triggered this work
**What happened:** Key actions taken, decisions made
**Outcome:** Result — success, partial, or failure
**Insight:** (optional) What would you tell the next agent about this?
**Promoted to Lessons Learned:** Yes/No

---

### [2026-03-29] Maintenance audit after pulled config changes

**Context:** Re-audited the repo after a `git pull` to align the existing agent-memory system with the setup guide without dropping project-specific memory.
**What happened:**
- Slimmed `AGENTS.md` down to bootstrap-only ROM content: refs to `LESSONS_LEARNED.md`, `ITERATION_LOG.md`, `SETUP_AI_AGENT_CONFIG.md`, core constraints, and active sub-agents only.
- Moved non-obvious model data corrections out of `AGENTS.md` into `LESSONS_LEARNED.md`; added a process lesson clarifying the ROM/RAM/log split.
- Replaced overlapping generalist sub-agent `senior-software-engineer.md` with focused `architect.md`.
- Fixed stale `CLAUDE.md` references inside `code-simplifier.md`.
- Added missing `SETUP_AI_AGENT_CONFIG.md` and `.github/pull_request_template.md`.
**Outcome:** Success. Memory layers clearer, stale references removed, missing maintenance artifacts added.
**Insight:** After config files already exist, setup work should behave like a maintenance migration, not a reset. Preserve durable lessons; only move them to the right layer.
**Promoted to Lessons Learned:** Yes

### [2026-03-16] Periodic maintenance audit of agent config files

**Context:** Applied SETUP_AI_AGENT_CONFIG.md periodic maintenance protocol to audit all config files against the research-backed guide.
**What happened:**
- Audited AGENTS.md: added `work style: telegraph` directive, removed discoverable project description (already in README), added `Legacy & Deprecated` section, added periodic maintenance reference, added file paths to sub-agents table, condensed to template structure. Went from ~73 lines to ~65 lines.
- Audited LESSONS_LEARNED.md: condensed verbose "How to Use" section to match template's compact format. All 11 active lessons retained — all still relevant.
- Audited ITERATION_LOG.md: 5 entries since last maintenance (2026-02-17 to 2026-02-27). No unhandled patterns detected — all promotable insights were already handled.
- Audited sub-agents: 6 agents. 3 under 100-line limit (agent-creator 65, planner 70, code-simplifier 85). 3 over limit (psychologist 130, senior-software-engineer 126, ux-expert 176). Flagged ux-expert as most bloated but preserved domain-specific content that earns its place per SkillsBench research.
- Cross-file consistency: zero overlap between AGENTS.md and LESSONS_LEARNED.md. Sub-agents table matches `.claude/agents/` directory. All file references valid.
**Outcome:** Success. Config files leaner, aligned with guide template. No content lost.
**Insight:** The 100-line limit for sub-agents is a guideline, not a hard rule — domain-specific advisory agents (psychologist, ux-expert) carry knowledge that isn't model-native or codebase-discoverable. Trimming would lose curated value.
**Promoted to Lessons Learned:** Yes

---

### [2026-02-24] Restructure AI agent config per setup guide

**Context:** Applied research-backed AI agent configuration guide (Evaluating AGENTS.md, SkillsBench) to restructure project config files. Goal: remove discoverable content from agent context, keep only non-discoverable policy/constraints.
**What happened:**
- Swapped CLAUDE.md ↔ AGENTS.md roles: CLAUDE.md is now a redirect ("Read AGENTS.md"), AGENTS.md is the canonical bootstrap file.
- Trimmed AGENTS.md from 151 lines (old CLAUDE.md content) to ~65 lines. Removed: tech stack listing, quality gate commands, persistence contracts table (was already stale — 6 keys documented vs 8 in storage.ts), new model checklist, UI interaction rules, docs map. All discoverable from codebase.
- Preserved: operating priorities, safety guardrails (all 5), data integrity notes (all 5), constraints (client-only, i18n mandate, portal/focus-trap, crisis determinism), learning system, workflow essentials.
- Added 2 new sub-agents: `planner.md` (implementation planning for multi-step features) and `agent-creator.md` (meta-agent for creating new specialists).
- Kept all 4 existing project-specific agents unchanged (psychologist, senior-software-engineer, code-simplifier, ux-expert).
- Did NOT add architect.md — senior-software-engineer already covers that role.
- Fixed phantom reference to nonexistent `TODOS.md` (replaced with `ANALYSIS.md`).
**Outcome:** Success. Config files are leaner, policy-focused. Zero code changes — build/tests unaffected.
**Insight:** The Persistence Contracts table being stale (6 vs 8 keys) validated the guide's core premise: duplicating discoverable info creates drift. The portal/focus-trap invariant was kept despite being visible in code because the WebKit stacking context bug it prevents is non-obvious.
**Promoted to Lessons Learned:** No (one-time restructuring, not a reusable technical pattern)

---

### [2026-02-17] Update dependencies to latest versions

**Context:** Branch `claude/update-dependencies-1g80E` — update all project dependencies to current versions.
**What happened:**
- Ran `npm update` for semver-compatible bumps (framer-motion 12.29->12.34, @vitejs/plugin-react 5.1.2->5.1.4, @playwright/test 1.58.1->1.58.2, @types/react 19.2.10->19.2.14, typescript-eslint 8.54->8.56).
- Installed major version bumps: `@types/node` ^24->^25, `eslint-plugin-react-refresh` ^0.4->^0.5, `globals` ^16->^17, `jsdom` ^27->^28.
- Attempted ESLint 9->10 and @eslint/js 9->10 but hit `ERESOLVE` peer dependency conflict with `typescript-eslint` (requires eslint ^8.57 or ^9). Skipped.
- Verified: build passes, all 366 tests pass (49 files), lint errors unchanged (39 pre-existing, not regressions), 0 npm audit vulnerabilities (was 1 high before update).
**Outcome:** Success. All non-blocked dependencies updated. ESLint 10 deferred.
**Insight:** Always check `npm outdated` to distinguish semver-compatible from major bumps. Attempt major bumps together but be ready to back off individual packages on peer conflicts. Verify lint error count before and after to confirm no regressions.
**Promoted to Lessons Learned:** Yes (ESLint 10 constraint, npm outdated workflow)

---

### [2026-02-17] Migrate memory system to two-file format

**Context:** Replaced the observational-memory single-file system (`LESSONS_LEARNED.md` with raw incident buffer, observation log, and reflector cycle) with a two-file system: curated `LESSONS_LEARNED.md` + append-only `ITERATION_LOG.md`.
**What happened:**
- Migrated 11 existing observations from the old format into categorized sections (Architecture, Code Patterns, Testing, Performance, Dependencies).
- Active Guardrails content was dissolved into the categorized lessons (each guardrail traces back to a specific lesson entry).
- Created `ITERATION_LOG.md` as the new temporal journal.
- Updated `AGENTS.md` with the memory & continuous learning workflow.
- Updated `CLAUDE.md` Lessons Loop section to reference both files.
**Outcome:** Success. All prior knowledge preserved, system simplified from 3 sections (buffer/log/reflector) to 2 files with clearer roles.
**Insight:** The old observational-memory format was powerful but required agents to understand a complex 3-phase cycle. The two-file split (curated vs. raw) achieves the same signal/noise separation with less cognitive overhead.
**Promoted to Lessons Learned:** No (process change, not a reusable technical insight)

---

### [2026-02-25] Split large files and fix bugs

**Context:** Data JSON files exceeded the 25KB agent file-loading limit (somatic 59KB, plutchik 62KB, 4 wheel files 26-38KB). Five large components (15-22KB) also needed decomposition.
**What happened:**
- Split somatic `data.json` (59KB) into 5 files by body group (`head`, `torso-front`, `torso-back`, `arms`, `legs`). Initial 4-way split had torso at 25.9KB, so re-split into front/back.
- Split plutchik `data.json` (62KB) into 6 files by category (`primary`, `intensity`, `dyad`, `secondary-dyad`, `tertiary-dyad`, `opposite-dyad`).
- Split 4 oversized wheel files into halves (`happy-1/2`, `angry-1/2`, `sad-1/2`, `fearful-1/2`).
- All model `index.ts` files updated to spread-import split files and re-export merged data. Consumer imports updated to use model index re-exports.
- Split 5 large components: ResultModal (22KB→12KB, extracted ResultsView, ResultModalViews, result-modal-types), App (17KB→15KB, extracted FirstInteractionHint, useReminders hook), GuidedScan (17KB→12KB, extracted GuidedScanPhases), SessionHistory (17KB→8KB, extracted session-history-utils, SessionHistoryPanels), SettingsMenu (15KB→13KB, extracted SettingsToggle).
- Fixed 4 bugs: unhandled promise rejection on daily reminder (`.catch()`), silent storage failure logging (`console.warn`), synthesis `.pop()` mutation replaced with `.at(-1)` + `.slice()` + empty-array guard, `console.error` in production gated behind `import.meta.env.DEV`.
- Updated models and frontend codemaps.
**Outcome:** Success. All 366 tests pass, all data files under 25KB, all components under 15KB.
**Insight:** When splitting data by a natural axis, verify actual sizes — torso body group was 25.9KB which required a secondary split (front/back). Using `.cjs` extensions for Node.js splitting scripts avoided ESM issues per LESSONS_LEARNED.md.
**Promoted to Lessons Learned:** No

---

### 2026-02-27 — Wheel breadcrumb navigation for multi-level selection

**Context:** The Emotion Wheel only allowed selecting level 2 (leaf/tertiary) emotions. Users who felt a broad emotion like "happy" without specificity were forced to pick an arbitrary leaf, producing inauthentic selections.
**What happened:**
- Added `WheelBreadcrumb.tsx` component — absolute overlay at top of visualization area showing drill-down path (e.g., `Happy > Playful`). Tapping any segment selects that emotion and resets to root.
- Added `breadcrumbPath` (derived from parent chain) and `handleBreadcrumbSelect` to `useEmotionModel` hook. Path is computed, not stored — no ModelState changes needed.
- Used `BaseEmotion & { parent?: string }` type assertion in hook since `parent` lives on `WheelEmotion`, not `BaseEmotion`. Generic hook can't import wheel-specific types.
- Added `topInset` parameter to `calculateDeterministicPositions` and `calculateRandomPositions` in `bubble-layout.ts` so bubbles don't spawn under the breadcrumb overlay. Passed through `VisualizationProps`.
- Consulted psychologist agent: multi-level selection is clinically valid. Forced leaf selection can produce inauthentic data for alexithymic users or those experiencing broad undifferentiated states.
- UX expert recommended absolute overlay positioning (same pattern as `FirstInteractionHint`) to avoid layout shift / ResizeObserver issues. This was critical given the user's note about visibility issues when space changed.
- Added i18n strings for en/ro. Added 9 tests (path derivation, breadcrumb selection, duplicate prevention).
**Outcome:** Success. 374 tests pass, build succeeds, typecheck clean.
**Insight:** When a generic hook needs to access model-specific fields (like `parent`), use inline type assertion rather than importing model-specific types to preserve the hook's model-agnostic design. Derived state (walking parent chains) is preferable to stored state for simple hierarchies.
**Promoted to Lessons Learned:** No

---

### 2026-02-27 — Expand Emotion Wheel with 53 new leaf-level emotions

**Context:** The emotion wheel had 165 emotions (7 L0 root, 41 L1 intermediate, 117 L2 leaf). User requested analysis by psychologist agents per emotion family to identify gaps and add new leaf-level emotions that make sense in both English and Romanian.
**What happened:**
- Launched 7 psychologist sub-agents (one per emotion family: Happy, Surprised, Bad, Fearful, Angry, Disgusted, Sad) to analyze gaps in emotional granularity.
- Agents returned ~65 candidates. After conflict resolution (9 cross-family ID collisions resolved via suffix patterns, different RO labels, or drops), finalized 53 new L2 emotions.
- Added entries across all 11 data files: happy-1 (+7), happy-2 (+3), surprised (+4), bad (+6), fearful-1 (+4), fearful-2 (+4), angry-1 (+3), angry-2 (+7), disgusted (+5), sad-1 (+6), sad-2 (+4).
- Each entry includes bilingual labels, adaptive descriptions (~100-150 words each in RO/EN), needs, correct color matching siblings, parent reference, and parent children array update.
- Zero code changes — the spread-operator auto-discovery in `index.ts` picks up all new JSON entries automatically.
- Created `IMPROVEMENT_PLAN.md` documenting multi-tree emotion membership (emotions belonging to multiple parent families) as a future architectural improvement, with 11 specific cross-family duplicate observations.
- Key conflict resolutions: `depleted` uses "Secatuit" (RO) to avoid collision with `drained/Epuizat`; `exposed_sad` and `helpless_sad` use suffix pattern to avoid collisions with fearful equivalents; `self_critical` (Angry) vs `self_blaming` (Sad) differentiated by focus.
- Special description care: "obsessive" framed as transient anxiety loop not OCD; "burned_out" as emotional state not clinical syndrome; "passive_aggressive" as learned communication strategy; "self_loathing" validates while encouraging professional support.
**Outcome:** Success. 374 tests pass (49 files), all parent-child bidirectionality validated, no duplicate IDs, no orphans. Total emotions: 165 → 218.
**Insight:** When adding emotions across families, always check for ID collisions across all 11 data files first. The suffix pattern (e.g., `embarrassed_sad`, `exposed_sad`) is the established convention for same-concept-different-context emotions. Romanian labels need extra care for compound phrases (e.g., "Tratat cu condescendenta" for patronized is long but necessary).
**Promoted to Lessons Learned:** No

---

### [2026-04-11] Fix GitHub Actions npm ci failure from Vitest peer mismatch

**Context:** GitHub Pages deploy run `24269632901` failed during `npm ci` with `ERESOLVE` because `vitest` was bumped to `^4.1.2` while `@vitest/coverage-v8` stayed on `^4.0.18`.
**What happened:**
- Read `LESSONS_LEARNED.md` first; then checked local repo and found it stale versus remote `main`, so fetched `origin/main` and switched to a fix branch from the failing revision.
- Confirmed remote `package.json`/`package-lock.json` mismatch via `gh api`: root requested `vitest ^4.1.2` but `@vitest/coverage-v8 ^4.0.18`, and the lockfile still carried `@vitest/coverage-v8` peer `vitest 4.0.18`.
- Updated `package.json` to `@vitest/coverage-v8 ^4.1.2`, regenerated `package-lock.json`, then verified with fresh `npm ci`, `npm test`, and `npm run build`.
**Outcome:** Success. `npm ci` now passes locally; tests passed (`52` files, `396` tests) and production build succeeded.
**Insight:** For Vitest upgrades, helper packages like `@vitest/coverage-v8` need to stay on the same release line as `vitest` or CI will fail before tests even start.
**Promoted to Lessons Learned:** Yes

---

---

### [2026-05-05] Safety hardening: modal portals, external-link consent, deterministic crisis time, focus trap drift

**Context:** Implement 4 high-priority audit tasks (overlay safety, privacy gate, trap robustness, deterministic crisis semantics).
**What happened:**
- Refactored `ModalShell` to always render through `createPortal(..., document.body)` with SSR-safe fallback.
- Added explicit external AI consent setting (`allowExternalAI`) in storage + App state + Settings UI; default remains off; Result modal hides outbound CTA when off and shows explanation copy.
- Extended EN/RO i18n with external-link consent labels and disabled-state messaging.
- Hardened `useFocusTrap` against focus drift (Tab when active element outside trap now rehomes to first/last focus target).
- Refactored temporal crisis functions to accept optional `nowMs` injection for deterministic boundary testing; expanded tests for exact 7-day cutoff behavior.
- Updated tests for new settings props and external-link gating; all targeted tests pass.
**Outcome:** Success.
**Insight:** One shared modal primitive with internal portalization gives low-change, high-leverage compliance across all overlays and keeps behavior consistent.
**Promoted to Lessons Learned:** No

### [2026-05-07] Tighten temporal crisis escalation coverage

**Context:** Hourly maintenance pass. Temporal crisis logic is safety-critical and already has deterministic boundary tests; a missing escalation case was a low-risk, useful regression guard.
**What happened:**
- Added a regression test proving `escalateCrisisTier('tier2', ...)` advances to `tier3` when the temporal high-distress threshold is met.
- Verified the focused temporal crisis test file after installing dependencies with `npm ci`.
**Outcome:** Success. Behavior unchanged; coverage slightly stronger.
**Insight:** Tier-by-tier escalation deserves explicit coverage, especially in crisis-gating code where auditable behavior matters.
**Promoted to Lessons Learned:** No

---

### [2026-05-11] Repo sweep: keep tests green during branch audit

**Context:** Ran a one-by-one test sweep across the repos under `/workspace/git` on the current branch.
**What happened:** Verified `npm test` in `emot-id` failed, traced it to Romanian translation keys missing from the completeness check, added the missing `groundingTitle`, `groundingBody`, and `bridges.cognitiveFromDimensional` entries in `src/i18n/ro.json`, and re-ran the suite successfully.
**Outcome:** Success — `npm test` passes and the repo is left with only the intended tracked edit.
**Insight:** Translation completeness tests are easiest to satisfy by restoring the missing source-of-truth keys instead of weakening the check.
**Promoted to Lessons Learned:** No

---

### [2026-05-11] Polish dimensional copy in EN/RO

**Context:** Small maintenance pass on the locale strings for the dimensional model.
**What happened:** Corrected Romanian typos in the dimensional prompts and aligned both locales around clearer pleasantness/intensity wording in `src/i18n/en.json` and `src/i18n/ro.json`.
**Outcome:** Success. Copy is cleaner, and the i18n completeness test still passes.
**Insight:** Locale text drifts are easiest to catch when the paired EN/RO strings stay semantically parallel instead of only matching key sets.
**Promoted to Lessons Learned:** No

---

### [2026-05-12] Document default-off external AI links in README

**Context:** Small maintenance pass after reviewing the privacy-facing UI copy.
**What happened:** Updated `README.md` so the "Explore further" line now states that external AI links stay off by default, matching the consent-gated outbound behavior in the app.
**Outcome:** Success. Documentation now reflects the opt-in privacy boundary more accurately.
**Insight:** When a feature can send user-selected content outside the app, the README should call out the default-off state explicitly so the privacy story stays aligned with the UI.
**Promoted to Lessons Learned:** No

---

### [2026-05-12] Hide DimensionalField axis labels after first mobile interaction

**Context:** Follow-up polish from the UX action plan. The dimensional view keeps axis labels visible even after the user has already interacted, which can keep priming the user on mobile.
**What happened:**
- Added mobile detection in `DimensionalField` with a `hasInteracted` gate.
- Hid the axis labels after the first field, dot, or suggestion interaction on mobile only; desktop stays unchanged.
- Added a focused regression test that mocks `matchMedia` and proves the labels disappear after the first mobile interaction.
**Outcome:** Success. Mobile-only guidance is less persistent, and the existing desktop behavior remains intact.
**Insight:** For small UX gates, make the trigger explicit and keep the desktop path stable; a focused viewport-specific regression test is enough to lock the boundary.
**Promoted to Lessons Learned:** No

---

### [2026-05-13] Align crisis temporal note copy

**Context:** Small maintenance pass on the crisis banner temporal-note copy.
**What happened:**
- Fixed the Romanian `crisis.temporalNote` typo in `src/i18n/ro.json`.
- Aligned the English `crisis.temporalNote` copy in `src/i18n/en.json` and the CrisisBanner fallback string in `src/components/CrisisBanner.tsx` so the runtime default matches the locale text.
- Verified with the focused i18n completeness test and a production build.
**Outcome:** Success. User-facing copy is clearer and the fallback stays in sync.
**Insight:** When a locale string is also used as a runtime fallback, update the component default together with the translation files to avoid drift.
**Promoted to Lessons Learned:** No

---

### [2026-05-13] Refresh test-count doc and fix ResultModal temporal-note assertion

**Context:** Small maintenance pass during autopilot. The repo docs still mentioned an older test count, and one ResultModal regression test no longer matched the actual crisis-banner fallback copy.
**What happened:**
- Updated `ANALYSIS.md` to report the current Vitest inventory: 400 tests across 52 files.
- Adjusted `src/__tests__/ResultModal.test.tsx` to assert the current temporal-note copy (`pattern appearing more often lately`).
- Verified with `npm test` after the change.
**Outcome:** Success. Documentation is current and the full suite passes again.
**Insight:** When a runtime copy string drifts, fix the assertion to the live contract unless the product text itself is the thing that needs changing.
**Promoted to Lessons Learned:** No

---

### [2026-05-13] Announce timed micro-intervention phases for assistive tech

**Context:** Small accessibility pass on the timed micro-intervention flow. The breathing and savoring prompts change text over time, but the changing phase text was not explicitly exposed as a live region.
**What happened:**
- Added `role="status"`, `aria-live="polite"`, and `aria-atomic="true"` to the breathing phase text in `src/components/MicroIntervention.tsx`.
- Added the same live-region attributes to the savoring step text so both timed prompts announce updates consistently.
- Added focused tests that render each timed prompt and assert the live-region contract.
- Verified with `npm exec vitest -- run src/__tests__/MicroIntervention.test.tsx` and `npm run build`.
**Outcome:** Success. The timed intervention prompts are now more screen-reader friendly without changing visible behavior.
**Insight:** Any prompt that updates on a timer should expose the changing instruction as a status region, otherwise assistive tech can miss the phase transitions entirely.
**Promoted to Lessons Learned:** No

---

### [2026-05-13] Retitle stale IMPROVEMENT_PLAN reference in analysis doc

**Context:** Small docs cleanup during autopilot. `ANALYSIS.md` still referred to a nonexistent `TODOS.md` section even though the repo now tracks future work in `IMPROVEMENT_PLAN.md`.
**What happened:**
- Retitled the `ANALYSIS.md` section from `TODOS.md Disposition` to `Improvement Plan Disposition`.
- Replaced the remaining `TODOS.md: Implements ...` references in that section with `IMPROVEMENT_PLAN.md: Implements ...`.
**Outcome:** Success. The analysis doc now points at the real planning artifact instead of a dead filename.
**Insight:** When a repo’s follow-up work has moved from ad hoc TODOs into a named plan file, update the narrative docs to match the live artifact so future agents do not chase a file that does not exist.
**Promoted to Lessons Learned:** No

---

### [2026-05-14] Refresh test-count doc to match live Vitest inventory

**Context:** Small docs sync during autopilot. The analysis doc still reported the previous Vitest inventory after the suite grew by two tests.
**What happened:**
- Re-checked the live Vitest inventory with `npm exec vitest -- list --json` and confirmed 402 tests across 52 files.
- Updated `ANALYSIS.md` to reflect the current count.
**Outcome:** Success. Documentation now matches the observed test inventory.
**Insight:** When a count is used as a health signal in docs, verify it with the cheapest live inventory probe before editing and keep the number exact.
**Promoted to Lessons Learned:** No

---

### [2026-05-14] Clarify sound setting copy in EN/RO and README

**Context:** Small copy maintenance pass. The settings section still used the vague label "Sound effects", and the README had a typo in the sound-feedback bullet.
**What happened:**
- Renamed `settings.soundLabel` to `Sound` in `src/i18n/en.json` and `Sunet` in `src/i18n/ro.json`.
- Added focused `SettingsMenu` coverage for the sound section label in both English and Romanian.
- Reworded the README bullet to say the sound feedback "can be muted" instead of "mutable".
- Verified with focused Vitest runs for `SettingsMenu` and i18n completeness.
**Outcome:** Success. The settings copy is clearer and the docs now match the actual mute toggle.
**Insight:** Short, concrete labels work better for toggle sections; if a control is binary, the label should name the thing, not the effect.
**Promoted to Lessons Learned:** No

---

### [2026-05-14] Cover external AI consent copy in SettingsMenu

**Context:** Small privacy-copy maintenance pass. The settings drawer already exposes the external AI consent toggle, but the section had no focused regression coverage for the label and hint copy in both locales.
**What happened:**
- Added `SettingsMenu` assertions for the external AI consent label and hint in English.
- Added matching Romanian assertions to protect the localized privacy copy.
- Verified the focused `SettingsMenu` test file after the change.
**Outcome:** Success. The privacy-facing settings copy now has direct regression coverage in both languages.
**Insight:** Consent-gated features deserve explicit copy assertions, especially when the wording explains where user content is sent.
**Promoted to Lessons Learned:** No

---

### [2026-05-14] Harden breathing exercise regression coverage

**Context:** Small accessibility-oriented maintenance pass. The breathing micro-intervention already exposes a live status region, but its full inhale → hold → exhale → check-in cycle had no focused regression test.
**What happened:**
- Expanded `src/__tests__/MicroIntervention.test.tsx` with a fake-timer test that steps through the full breathing cycle and verifies the follow-up check-in appears at completion.
- Kept the existing assistive-tech announcement assertions in place for the initial breathing and savoring prompts.
- Verified with focused Vitest on the MicroIntervention test file.
**Outcome:** Success. The timed breathing flow now has direct regression coverage.
**Insight:** Timer-driven support flows are easiest to keep stable when the test exercises the whole cycle, not just the initial render state.
**Promoted to Lessons Learned:** No

---

### [2026-05-14] Polish crisis-adjacent copy in EN/RO

**Context:** Small copy-maintenance pass. The numbness guidance line had an awkward English phrasing and a Romanian grammar error, which made the safety-adjacent guidance read less cleanly than the surrounding copy.
**What happened:**
- Reworded `somatic.numbnessFlooding` in `src/i18n/en.json` to say the body may be "trying to protect you".
- Fixed the matching Romanian string in `src/i18n/ro.json` so it now reads naturally.
- Tightened the Romanian crisis helpline detail to use `România`.
- Verified the locale files with the focused i18n completeness Vitest.
**Outcome:** Success. The support copy reads more naturally in both locales without changing behavior.
**Insight:** Safety-oriented guidance should stay calm and grammatically clean; tiny copy fixes matter there because users read them under stress.
**Promoted to Lessons Learned:** No

---

### [2026-05-15] Clarify external AI opt-in wording in README

**Context:** Small docs maintenance pass. The README mentioned that external AI links stay off by default, but it did not say the switch lives in Settings.
**What happened:**
- Reworded the README "Explore further" bullet to say external AI links stay off by default and require explicit opt-in in Settings.
**Outcome:** Success. The privacy boundary is a little clearer for first-time readers.
**Insight:** When a feature is privacy-sensitive, naming the place where the opt-in lives reduces guesswork and keeps docs aligned with the UI.
**Promoted to Lessons Learned:** No

---

### [2026-05-15] Surface simple language and reminder controls in README

**Context:** Small docs-discoverability pass. The app already exposes simple language mode and daily reminders in Settings, but the README's feature list did not mention them.
**What happened:**
- Added a README feature bullet calling out simple language mode and daily reminders as accessibility/pacing controls.
**Outcome:** Success. The public-facing docs now surface a couple of existing user controls that were previously easy to miss.
**Insight:** When a feature lives behind Settings but materially changes the user experience, mention it in the top-level README so discoverability matches the app.
**Promoted to Lessons Learned:** No

---

### [2026-05-15] Localize settings language buttons

**Context:** Small copy polish pass. The settings drawer had a hardcoded Romanian label without diacritics, and the language switch buttons were not covered by locale-specific regression tests.
**What happened:**
- Added `menu.languageRo` and `menu.languageEn` to `src/i18n/en.json` and `src/i18n/ro.json`.
- Swapped the hardcoded `Romana` / `English` button text in `src/components/SettingsMenu.tsx` for the localized menu strings, with readable fallbacks.
- Added focused `SettingsMenu` assertions for the localized language buttons in both English and Romanian.
- Verified with focused Vitest runs for `SettingsMenu` and i18n completeness.
**Outcome:** Success. The language controls now read cleanly in both locales and have direct regression coverage.
**Insight:** Even tiny hardcoded labels in a settings drawer are worth routing through i18n when the rest of the menu already is.
**Promoted to Lessons Learned:** No

---

### [2026-05-16] Surface emotional vocabulary tracking in README

**Context:** Small docs-discoverability pass. The app already shows a Past Sessions vocabulary panel with top identified emotions and milestone counts, but the README feature list did not mention it.
**What happened:**
- Added a README feature bullet calling out emotional vocabulary tracking in Past Sessions.
**Outcome:** Success. The top-level docs now surface another existing user-facing insight panel that was easy to miss.
**Insight:** If the UI already summarizes a meaningful persisted view of the user's behavior, the README should name it explicitly so readers know it exists before they open the app.
**Promoted to Lessons Learned:** No

---

### [2026-05-16] Clarify external AI hint as Google Search

**Context:** Small copy-maintenance pass. The settings drawer already exposed the external AI consent toggle, but the hint still described it generically as an external search engine.
**What happened:**
- Updated `settings.allowExternalAIHint` in `src/i18n/en.json` and `src/i18n/ro.json` to name Google Search explicitly.
- Synced the `SettingsMenu` fallback hint and focused `SettingsMenu` test assertions to the new wording.
- Verified the targeted `SettingsMenu` Vitest file after the copy change.
**Outcome:** Success. The privacy-facing copy is more precise and still passes focused regression coverage.
**Insight:** When a consent-gated link really resolves to one specific public service, naming it explicitly is clearer than using a generic "external search engine" placeholder.
**Promoted to Lessons Learned:** No

---

<!-- New entries go above this line, most recent first -->

### [2026-07-22] Implement mobile experience rehaul

**Context:** Implemented the approved Daily Thread, Arrival, route-based check-in, and Meaning + Need rehaul with repeatable browser verification.
**What happened:**
- Replaced model-first global navigation and modal orchestration with Today/Explore/Journal, typed destinations, screen-based Back behavior, and revised onboarding without theory choice.
- Added Body Compass, progressive Affect Map, Word Ladder, Plutchik Explore access, crisis-first Meaning + Need reflection, next-step choice, Journal/session detail, split Settings/Privacy/Support, local patterns, and light/dark themes.
- Preserved existing model engines, bilingual catalog, additive IndexedDB sessions, save-disabled behavior, offline operation, and deterministic direct/temporal crisis evaluation.
- Replaced legacy E2E assumptions with 34 Playwright cases covering all primary routes, tier-4 gating through real UI input, persistence, browser Back, language, offline state, and geometry at 360x800, 393x742, and 430x932 in Mobile Safari and Mobile Chrome.
**Outcome:** Success. `npm run check` passes with 736 tests; `npm run test:e2e` passes all 34 cases.
**Insight:** Named grid areas and route-triggered scroll reset are required when optional chrome and internally scrolling screens share a fixed mobile shell.
**Promoted to Lessons Learned:** Yes

---

### [2026-07-22] Plan mobile rehaul implementation

**Context:** Converted the approved six-concept mobile rehaul into an implementation blueprint grounded in the current component, model, persistence, i18n, and crisis-safety architecture.
**What happened:**
- Mapped every mock to reusable current assets and explicit product, interaction, data, and presentation gaps.
- Defined the target Today/Explore/Journal information architecture and the required full screens, secondary screens, and transient sheets.
- Specified a typed navigator, shared check-in contract, additive session metadata, and one route-independent safety boundary.
- Broke delivery into 25 reviewable slices and three releases, each with scoped files and verification gates.
**Outcome:** Success. `docs/mobile-rehaul-implementation-plan.md` is ready to guide implementation.
**Insight:** A screen rehaul can preserve safety-critical domain engines when routes own input state and one shared controller owns completion, crisis evaluation, reflection, and persistence.
**Promoted to Lessons Learned:** Yes

---

### [2026-05-16] Restore settings crisis copy keys

**Context:** `npm run build` failed in `src/components/SettingsMenu.tsx` because the `menu` i18n section no longer exposed `crisisSupport` and `crisisDetail`, while the component still referenced them.
**What happened:**
- Restored `menu.crisisSupport` and `menu.crisisDetail` in `src/i18n/en.json`.
- Restored the same keys in `src/i18n/ro.json`.
- Re-ran `npm run build` and confirmed the TypeScript/Vite pipeline completes.
**Outcome:** Success. The settings drawer crisis support block type-checks again.
**Insight:** When a component already owns fallback-safe copy usage, the fastest recovery is usually to restore the missing locale keys rather than reshaping the component.
**Promoted to Lessons Learned:** No

---

### [2026-05-17] Tighten AnalyzeButton coverage

**Context:** Compound Autopilot small-scope run on clean `agent/compound/emot-id`; selected a test-only improvement around existing analyze button contracts.
**What happened:**
- Added focused tests for dimensional and somatic disabled guidance.
- Added focused test for enabled selection-count label.
- Kept implementation unchanged.
**Outcome:** Success. Focused AnalyzeButton tests and TypeScript build passed.
**Insight:** No new reusable project lesson; this was straightforward characterization coverage.
**Promoted to Lessons Learned:** No

---

### [2026-06-06] Fix latest GitHub Pages deploy JSON failure

**Context:** Latest GitHub Pages deploy run 27015785171 failed on `main@54a8308be0a6089fb255a0bf24fff04077051747` during `npm ci`.
**What happened:**
- Fetched remote refs after local `origin/main` proved stale.
- Fixed invalid `package.json` syntax by adding the missing comma between `check` and `check-translations` scripts.
- Verified with `npm ci`, `npm test`, and `npm run build`.
**Outcome:** Success. The CI-blocking JSON parse error is fixed locally on `codex/fix-latest-deploy-json`.
**Insight:** When Actions says latest and local refs disagree, fetch before drawing conclusions from local `origin/main`.
**Promoted to Lessons Learned:** Yes

---

### [2026-06-19] Restore generated emotion catalog integrity

**Context:** Container-local green gate reported 19 failures after catalog extraction erased curated bilingual fields and omitted somatic-only emotions.
**What happened:**
- Changed the extractor to preserve existing non-empty localized catalog copy.
- Updated somatic extraction for `contextDescription` and `contextNeeds`.
- Regenerated 288 canonical emotions, restoring 12 somatic-only entries.
- Verified focused catalog/model tests and the complete local green gate.
**Outcome:** Success. All 476 tests, translation checks, lint, and production build pass.
**Insight:** Generated catalogs combine overlay structure with curated copy; either source alone is incomplete.
**Promoted to Lessons Learned:** Yes

---

### [2026-07-13] Validate modal ARIA references after portal commit

**Context:** `ModalShell` checked child IDs during render, before portaled children existed in the document, producing false missing-target warnings.
**What happened:**
- Moved label/description target validation into a post-commit effect.
- Added regression coverage for valid child references and a genuinely missing label.
- Verified 599 tests, ESLint, TypeScript, and production build.
**Outcome:** Success — valid modal contracts stay quiet; genuine missing references still warn.
**Insight:** DOM-reference validation for portal children must run after commit, not during render.
**Promoted to Lessons Learned:** No

---

### [2026-07-22] Mobile UX and psychological rehaul concepts

**Context:** Audited the current mobile app and developed six mixable rehaul directions through mobile UX, accessibility, affective-science, and emotional-safety lenses.
**What happened:**
- Inspected onboarding, all four model surfaces, settings, quick check-in, and results at `393 x 742`.
- Documented strengths, structural problems, psychological risks, and a recommended experience-first information architecture.
- Created six standalone mobile mocks: Arrival, Body Compass, Affect Map, Word Ladder, Meaning + Need, and Daily Thread.
- Verified six rendered phone frames, page geometry, text fit, horizontal overflow, and control dimensions.
**Outcome:** Success. Review, mix-and-match matrix, final recommendation, interactive gallery, and preview images are available under `docs/`.
**Insight:** Theory-first navigation creates avoidable choice pressure; the models work better as adaptive tools behind an experience-first entry.
**Promoted to Lessons Learned:** Yes

---

### [2026-07-22] Restore external AI handoff in mobile Reflection

**Context:** The mobile rehaul preserved the external-AI consent setting but dropped the gated Google AI Mode link when replacing `ResultModal` with `ReflectionScreen`.
**What happened:**
- Extracted the existing localized URL construction into one shared helper without changing prompt, conjunction, encoding, or `udm=50` behavior.
- Wired `allowExternalAI` into Reflection and restored the external link after consent, including tier-4 pre-acknowledgement gating.
- Added exact single/multiple-language URL tests and a full Playwright activation/back/persistence journey.
- Manually verified the rendered link at `393x742` and inspected its final encoded URL through Playwright.
**Outcome:** Success. `npm run check` passes with 739 tests; `npm run test:e2e` passes all 36 cases in Mobile Safari and Mobile Chrome.
**Insight:** Screen migrations must inventory consent-gated exits and other cross-cutting behaviors, not only visible result content.
**Promoted to Lessons Learned:** Yes

---

### [2026-07-22] Gate deploys with Playwright and repair dark contrast

**Context:** The mobile migration lacked a GitHub Actions browser gate, and several light-theme foreground assumptions made dark-mode actions and guidance difficult to read.
**What happened:**
- Added Chromium and WebKit Playwright installation, execution, and failure-report upload before GitHub Pages deployment.
- Added semantic foreground/background token pairs for accent, warning, need, disabled, and danger states.
- Added computed browser contrast checks across primary screens, route states, portaled overlays, onboarding, and reflection completion.
- Manually inspected Today and Next Step at `393x742` in dark mode.
**Outcome:** Success. `npm run check` passes 739 tests; `npm run test:e2e` passes all 42 Mobile Safari and Mobile Chrome cases.
**Insight:** Dark themes need paired semantic color tokens plus stateful browser checks; palette-level review alone misses rendered contrast failures.
**Promoted to Lessons Learned:** Yes

---

### [2026-07-22] Build the staged Body Compass route

**Context:** Implemented the highest-priority route slice after committing and pushing the mobile rehaul baseline.
**What happened:**
- Committed and pushed baseline `3c3bea1`; GitHub Pages run 29952930349 passed its Chromium and WebKit Playwright steps before deployment.
- Added route-local Area, Sensation, Intensity, and Review states while preserving the shared App completion and crisis boundary.
- Reused the lazy BodyMap, somatic scoring, and optional Guided Scan; added same-region replacement for safe review edits.
- Added bilingual copy, compact semantic body controls, edit/remove/add/skip paths, and removed sticky-action map occlusion.
- Added focused unit coverage and six dedicated browser cases across Mobile Safari and Mobile Chrome.
**Outcome:** Success. `npm run check` passes 743 tests; `npm run test:e2e` passes all 48 cases. Manual 393x742 checks covered every Body Compass stage and dark rendering.
**Insight:** Prefer accessible SVG region controls over coordinate clicks in browser tests; overlapping paths make coordinate targets semantically ambiguous. Utility navigation currently unmounts route-local drafts, so interruption policy should precede the next feature slice.
**Promoted to Lessons Learned:** No

---

### [2026-07-23] Repair Affect Map and replace Plutchik presentation

**Context:** The progressive Affect Map rendered nearby choices below the mobile viewport and
behind its sticky action, Plutchik still used the generic bubble scatter, Explore repeated
"Optional theory," and external AI links defaulted off.
**What happened:**
- Changed external AI links to default on while preserving an explicit stored opt-out and the
  existing Google AI Mode query contract.
- Reworked Affect Map geometry into normal flow, revealed three nearby emotion pins after
  placement, kept choices visible after selection, and added theme-aware map tokens.
- Added a deterministic eight-primary Plutchik wheel with two-choice gating and inline dyad
  feedback while reusing the existing model analyzer.
- Replaced generic Explore subtitles with route-specific bilingual copy.
- Added unit tests plus Playwright viewport, overlap, wheel-bound, dark-contrast, combination,
  exact-query, and preference-persistence coverage.
**Outcome:** Success. `npm run check` passes 747 tests, translation audit, lint, TypeScript, and
production build. `npm run test:e2e` passes all 54 Mobile Safari and Mobile Chrome cases.
**Insight:** DOM visibility does not establish mobile reachability; revealed controls need viewport
and adjacent-action geometry assertions.
**Promoted to Lessons Learned:** Yes

---

### [2026-07-23] Move guided workflows out of legacy dialogs

**Context:** Today used vague therapeutic language, while the active vocabulary and chain-analysis
workflows still appeared as dark legacy modal windows inside the migrated mobile shell.
**What happened:**
- Replaced the Today prompt with direct, neutral bilingual language that names the task and next
  action.
- Converted vocabulary practice and chain analysis from modal overlays into route-level screens
  with shared headers, progress, responsive controls, and semantic light/dark theme tokens.
- Preserved workflow state and behavior while adding focused unit and Playwright coverage for
  navigation, input retention, sizing, dialog absence, and exact English/Romanian copy.
- Audited remaining legacy overlays and documented a presentation-only Body Compass migration
  slice, including caller cleanup and visual/interaction verification.
**Outcome:** Success. `npm run check` passes 747 tests, translation audit, lint, TypeScript, and
production build. `npm run test:e2e` passes all 60 Mobile Safari and Mobile Chrome cases.
**Insight:** Multi-step mobile exercises need normal screen navigation, not nested modal context.
Audit reachability before spending migration effort on legacy modules with no active callers.
**Promoted to Lessons Learned:** No

---

### [2026-07-23] Protect check-ins and extract Word Ladder

**Context:** Settings could unmount active check-ins and lose local work, while Word Ladder still
lived inside the generic model screen without hierarchy Back or accessible level selection.
**What happened:**
- Committed and pushed the prior migration as `17a7d05` before starting this slice.
- Hid Settings during check-in and Reflection while preserving explicit Back and tier-4 support.
- Extracted `WordLadderScreen` with route-local snapshots, exact one-level Back, selectable visited
  levels, removable selections, and the unchanged Wheel analyzer/completion boundary.
- Replaced buttons forced to `role="listitem"` with semantic lists and named buttons.
- Added bilingual unit and Playwright journeys; manually inspected the flow at `393x742` and
  removed a premature sticky completion action that covered options.
- Stabilized the Affect geometry assertion by waiting for its existing entrance animation.
**Outcome:** Success. `npm run check` passes 754 tests, translation audit, lint, TypeScript, and
production build. `npm run test:e2e` passes all 66 Mobile Safari and Mobile Chrome cases.
**Insight:** For a short deterministic hierarchy, route-local state snapshots provide reliable
one-level Back without changing the model contract or introducing a shared wizard abstraction.
**Promoted to Lessons Learned:** No

---

### [2026-07-23] Add user-driven Word Ladder comparison

**Context:** The extracted ladder could select broad and precise words but offered no focused way
to distinguish a choice from nearby words without restarting the hierarchy.
**What happened:**
- Captured the exact visible sibling set when an ancestor or leaf was selected; no similarity
  score, ranking, graph, or analyzer change was introduced.
- Added an optional bilingual comparison disclosure where the user chooses one sibling and sees
  both existing catalog descriptions with neutral, non-diagnostic wording.
- Preserved direct completion without comparison and cleared comparison state with its selection.
- Replaced the sticky completion action with normal-flow placement after manual `393x742`
  inspection found it covering the second row of comparison choices.
- Added broad, precise, Romanian, dark-contrast, keyboard, mobile-overflow, and no-overlap unit and
  Playwright coverage.
**Outcome:** Success. `npm run check` passes 756 tests, translation audit, lint, TypeScript, and
production build. `npm run test:e2e` passes all 68 Mobile Safari and Mobile Chrome cases.
**Insight:** Capturing the visible sibling set at selection time supports honest comparison without
inventing a similarity model; explanation can remain user-directed and deterministic.
**Promoted to Lessons Learned:** No

---

### [2026-07-23] Diagnose red GitHub Actions state

**Context:** Current `main` revision `58e279b` showed red Pages and Dependabot Actions runs after
the Word Ladder comparison release.
**What happened:**
- Inspected current and prior Pages logs plus the uploaded Playwright screenshots.
- Found one repeated Mobile Safari failure in the Affect Map geometry assertion; the test stores
  the plot bounds before the component's smooth scroll, then compares them with tray bounds after
  scrolling and during its entrance animation.
- Confirmed the screenshots show the tray below the plot; translations, lint, 756 unit tests,
  build, and the other 67 browser tests passed.
- Separately found Dependabot unable to update vulnerable transitive `@babel/core` from `7.29.0`
  to `7.29.6` because its resolver would downgrade `eslint-plugin-react-hooks` from `7.0.1`.
**Outcome:** Diagnosis complete; no product code changed. Pages red is a deterministic test bug,
not evidence of the depicted overlap. Dependabot needs an explicit dependency resolution change.
The exact `393x742` Mobile Safari case passed three local repetitions outside the sandbox, confirming
that the slower CI runner exposes timing sensitivity rather than a stable layout defect.
**Insight:** Geometry assertions must remeasure both elements in the same polling callback after
programmatic scrolling and entrance animation settle.
**Promoted to Lessons Learned:** No

---

### [2026-07-23] Repair Pages CI and Babel security resolution

**Context:** Approved the focused fixes after diagnosing the current Pages Playwright failure and
the independent Dependabot security-update failure.
**What happened:**
- Replaced stale cross-interaction bounding boxes with one polled browser-side snapshot measuring
  plot, suggestion tray, and action gaps synchronously.
- Added an npm override for patched `@babel/core`; regenerated the lockfile at `7.29.7` without
  downgrading `eslint-plugin-react-hooks@7.0.1`.
- Verified the exact `393x742` Mobile Safari case three times before the change and the full suite
  after it.
**Outcome:** Success locally. Clean `npm ci` resolves patched Babel. `npm run check` passes 756
tests, translation audits, lint, TypeScript, and production build. `npm run test:e2e` passes all
68 Mobile Safari and Mobile Chrome cases.
**Insight:** Layout relationships must be sampled atomically when an interaction can trigger
scrolling or animation; a retry around stale coordinates does not make the assertion deterministic.
**Promoted to Lessons Learned:** Yes

---

### [2026-07-23] Make Reflection needs user-selectable

**Context:** Reflection automatically saved the first inferred need, removing user agency when
several emotion results suggested different needs.
**What happened:**
- Reused the existing localized, deduplicated needs list as Reflection-local single-select state.
- Preselected exactly one inferred need; left multiple suggestions unselected; allowed the active
  choice to be cleared.
- Added compact bilingual controls with stable 50px targets and semantic pressed state while
  preserving next-step behavior and the shared save boundary.
- Verified the selected need in Journal detail and JSON export, with tier-4 controls remaining
  completely absent before acknowledgement.
- Added focused unit coverage plus a keyboard-driven multi-need Playwright journey across WebKit
  and Chromium.
**Outcome:** Success. `npm run check` passes 73 files and 762 tests, translation audits, lint,
TypeScript, and production build. `npm run test:e2e` passes all 70 Mobile Safari and Mobile Chrome
cases. Manual `393x742` inspection confirmed wrapped copy, selection state, and actions remain in
normal flow without overlap.
**Insight:** Optional inferred content should preserve agency explicitly: safe defaults for one
suggestion, no hidden ranking when several suggestions compete, and a reversible choice.
**Promoted to Lessons Learned:** No

---

### [2026-07-23] Make Guide Me deterministic

**Context:** Arrival's Guide Me option only reordered the same route cards, so it did not reduce
uncertainty or provide a meaningful recommendation.
**What happened:**
- Replaced route reordering with two concrete questions about locating a body signal and roughly
  placing a feeling without naming it.
- Added a pure decision function for Body, Affect, and Words handoffs; answers remain local and are
  never persisted, scored, or inferred from history.
- Made Back move exactly one question and kept an explicit return to all starting points on both
  questions, with no forced answer.
- Added matched English and Romanian copy, stable 92px choice controls, and dark-contrast/mobile
  bounds coverage.
- Added unit tests for every decision path and Playwright journeys for keyboard navigation,
  Romanian copy, Back, and direct handoff to all three routes.
- Ran repository-wide lint/check and Playwright serially after a parallel attempt exposed a
  transient `test-results` directory race between ESLint traversal and Playwright cleanup.
**Outcome:** Success. `npm run check` passes 74 files and 775 tests, translation audits, TypeScript,
and production build. `npm run test:e2e` passes all 76 Mobile Safari and Mobile Chrome cases.
Manual `393x742` inspection confirmed both questions fit without overlap or horizontal overflow.
**Insight:** A short, auditable signal-availability sequence can reduce route-selection load without
personalization, diagnosis, persistence, or a generic questionnaire abstraction.
**Promoted to Lessons Learned:** No

---

### [2026-07-23] Strengthen Journal data trust

**Context:** Journal displayed raw body IDs, detail omitted body signals, and Privacy export/delete
covered sessions but silently excluded chain exercises and preferences.
**What happened:**
- Centralized somatic sensation, intensity, and region display labels while preserving raw stored
  IDs and the existing session schema.
- Localized Journal body patterns and detail, showing body signals, selected need, and next step
  without mutating records; added explicit loading, error, and empty states.
- Added a versioned full-data export with fresh IndexedDB reads for sessions and chain entries plus
  resolved preferences and dynamic hint state.
- Made delete clear both IndexedDB stores and reset preferences/hints while preserving onboarding
  completion; synchronized the active UI to default settings.
- Replaced `window.confirm` with an opaque, portaled, focus-trapped confirmation. Manual inspection
  caught and removed panel opacity during entrance animation because underlying controls briefly
  showed through.
- Added unit and Playwright coverage for old records, no-mutation rendering, EN/RO labels,
  downloaded JSON contents, delete/reload, focus restoration, dark contrast, and mobile bounds.
**Outcome:** Success. `npm run check` passes 77 files and 786 tests, translation audits, TypeScript,
and production build. `npm run test:e2e` passes all 80 Mobile Safari and Mobile Chrome cases.
Manual `393x742` light/dark inspection confirmed an opaque, bounded dialog with no overlap.
**Insight:** A trustworthy local-data boundary needs one explicit inventory of every persistence
surface; display localization can stay separate from stable raw records and schema migration.
**Promoted to Lessons Learned:** No

---

### [2026-07-23] Remove unreachable legacy presentation

**Context:** P5 required deleting the modal-era UI after the routed mobile migration, while
preserving active compatibility, safety, and deferred Body Compass boundaries.
**What happened:**
- Traced runtime and test importers for Quick Check-in, result, history, settings, uncertainty,
  info, intervention, and sessions-only export surfaces.
- Deleted 15 unreachable production files and 9 dedicated test files; retained active journal
  analytics, repositories, modal/focus infrastructure, crisis logic, and Body Compass code.
- Removed 13 dead bilingual translation namespaces and updated translation contracts to cover
  active Settings, Support, and Privacy screens.
- Updated codemaps and added explicit zero-dialog browser assertions for Settings, Privacy, and
  Support.
- Compared production output before and after deletion.
**Outcome:** Success. `npm run check` passes 68 files and 637 tests. `npm run test:e2e` passes all
80 Mobile Safari and Mobile Chrome cases. Manual 393x742 dark inspection passed. Main CSS dropped
81.70 -> 65.20 kB (gzip 14.69 -> 12.41); main JS dropped 473.84 -> 463.19 kB (gzip 151.89 ->
148.87).
**Insight:** Import-graph deletion should distinguish similarly named active hooks from dead
components and retain compatibility APIs only when an independent active test or runtime caller
defines their contract.
**Promoted to Lessons Learned:** No

---

### [2026-07-24] Complete Body Compass presentation migration

**Context:** The staged Body Compass still embedded a dark legacy map that owned side selection,
picker dialogs, guided-scan orchestration, and SVG presentation in one generic visualizer.
**What happened:**
- Extracted a presentation-only `BodyRegionMap`; moved side state into `BodyCompassScreen` and kept
  sensation, intensity, review, edit, removal, scoring, and completion at the route boundary.
- Added paired light/dark map tokens and native SVG focus/hover behavior while preserving every
  region path, expanded hit path, and sensation/intensity encoding.
- Removed the unreachable generic `BodyMap`, `SensationPicker`, registry entry, and dedicated tests.
- Retained `GuidedScan` and `IntensityPicker` unchanged with their existing tests pending a
  separate keep/delete product decision.
- Added direct region-map unit contracts plus cross-browser keyboard, SVG contrast, side filtering,
  and 360x800/393x742/430x932 geometry coverage.
- Manually inspected light and dark 393x742 screens; increased label scale and corrected an
  edge-clipped long label found only in the rendered viewport.
**Outcome:** Success. `npm run check` passes 67 files and 625 tests. `npm run test:e2e` passes all
88 Mobile Safari and Mobile Chrome cases. Body route chunk: 23.30 -> 6.89 kB; CSS: 65.20 ->
63.69 kB.
**Insight:** Passing contrast ratios do not guarantee map legibility; SVG text can remain too small
after viewBox scaling. Pair computed contrast with rendered-size and edge-clipping inspection at
the actual constrained viewport.
**Promoted to Lessons Learned:** No

---

### [2026-07-24] Complete P6 release hardening

**Context:** The migrated routes had broad smoke coverage but no explicit bilingual, keyboard,
desktop, reduced-motion, or cross-route crisis release matrix. Affect placement was pointer-only.
**What happened:**
- Added arrow-key Affect placement through the existing nearest-emotion path, with localized
  nonvisual instructions, visible focus, and a live energy/pleasantness readout.
- Added Romanian journeys for Quick, Body, Affect, Words, Plutchik, Journal, Privacy, and tier-4
  safety behavior.
- Added keyboard-only primary-route completion, destructive-dialog focus restoration, reduced
  motion, offline recovery, save-disabled behavior, and 1280x800 desktop checks.
- Added one shared crisis-boundary assertion exercised through Quick, Body, Affect, Words, and
  Plutchik, preserving tier-4 acknowledgment gating.
- Excluded Playwright output directories from lint and Git after concurrent local checks exposed a
  generated-directory cleanup race.
- Manually inspected the focused Affect field in desktop light and dark themes.
**Outcome:** Success. `npm run check` passes 67 files and 628 tests. `npm run test:e2e` passes all
130 Mobile Safari and Mobile Chrome cases. The production build and bilingual audits pass.
**Insight:** A release matrix can expose inaccessible input semantics even when individual child
suggestions are keyboard-operable; test full route completion by input modality, not isolated
buttons. Generated test directories should also be excluded from repository-wide static scans.
**Promoted to Lessons Learned:** No

---

### [2026-07-26] Complete P7 reflection trust and safety boundary

**Context:** Reflection still converted emotion labels into automatic advice, retained inferred
content after explicit rejection, obscured the external Google handoff, and presented crisis
support through legacy styling and an unverified Romanian number. The unreachable Guided Scan
also retained unsupported clinical interaction code.
**What happened:**
- Replaced label-derived opposite actions and automatic breathing with three neutral,
  user-selected next steps; no step persists without an explicit choice.
- Made `Not really` withdraw inferred needs, meaning, AI, and next-step content, with revise and
  finish-without-label paths that persist no inferred need or action.
- Added uncertainty framing for partial fit and just-in-time Google AI Mode disclosure while
  preserving the fixed emotion-name-only `udm=50` query contract.
- Migrated crisis presentation, made support resources actionable, collapsed optional grounding,
  and clarified that selected labels cannot establish danger or self-harm intent.
- Verified the Romanian support resource before replacing stale copy and links; updated English,
  Romanian, unit, and browser contracts together.
- Deleted Guided Scan, its intensity picker/constants/tests, and the opposite-action lookup/tests.
- Manual 320x568 inspection found a hidden next-step heading after an internal view transition;
  added a local scroll reset and cross-browser regression assertion.
**Outcome:** Success. `npm run check` passes 65 files and 605 tests, bilingual audits, TypeScript,
lint, and production build. `npm run test:e2e` passes all 144 Mobile Safari and Mobile Chrome
cases. Manual 320x568 light/dark checks found no horizontal overflow; support links measured at
least 65px high.
**Insight:** A result screen preserves agency only when rejection removes downstream inference,
optional actions require an explicit choice, and internal subviews reset scroll independently of
route navigation. Safety contacts must be source-verified before becoming actionable.
**Promoted to Lessons Learned:** Yes — safety-contact verification.

---

### [2026-07-26] Complete P8 persistence trust

**Context:** Reflection entered its success screen immediately while `App` discarded the
IndexedDB promise. A failed local write could therefore be described as saved, and repeated taps
had no explicit in-flight guard.
**What happened:**
- Added shared reflection detail and save-outcome types; made `App.saveReflection` await the
  existing repository and return `saved` or `not-saved`.
- Added local idle, saving, error, and finished states to Reflection plus a synchronous in-flight
  ref and retained detail for exact retry.
- Added bilingual pending, failure, retry, and continue-without-saving UI with polite status and
  alert semantics; saved confirmation now depends on the actual repository outcome.
- Added unit coverage for unresolved writes, same-task duplicate clicks, rejection, exact retry,
  successful recovery, and Romanian continuation without saving.
- Added real-browser IndexedDB fault injection for delayed completion, first/permanent failure,
  retry, one-record persistence, and saving-disabled zero-write behavior.
- Manually inspected the recovery screen at 320x568 in light and dark themes, including bounds,
  touch-target geometry, keyboard focus, live-region order, and token colors.
**Outcome:** Success. `npm run check` passes 65 files and 608 tests, bilingual audits, TypeScript,
lint, and production build. `npm run test:e2e` passes all 152 Mobile Safari and Mobile Chrome
cases. The rendered recovery screen has no horizontal overflow; actions are 56px and 48px high.
**Insight:** Success copy at a persistence boundary must follow durable-write confirmation.
React-disabled controls are not a sufficient duplicate-write guard because multiple events can
arrive in one task; pair the pending state with a synchronous in-flight ref.
**Promoted to Lessons Learned:** No

---

### [2026-07-26] Complete P9 automated accessibility and PWA lifecycle

**Context:** Routed screens reset scroll without moving assistive-technology focus, browser zoom
was disabled, Reflection live regions announced whole replacement screens, and Workbox disabled
precache so offline behavior depended on previously visited resources.
**What happened:**
- Added one stable focusable screen heading per routed view, a heading-labelled main landmark,
  destination focus, and internal Reflection-state focus.
- Narrowed saving and failure announcements to their relevant message; synchronized document
  language and restored browser zoom.
- Added bilingual critical-journey semantics/focus coverage and a 200% desktop reflow equivalent
  in Mobile Safari and Mobile Chrome.
- Replaced short-lived runtime-only caching with 18 revisioned precache entries covering the shell
  and every lazy visualization chunk.
- Added a production-only two-build PWA harness proving offline reopen, unvisited Plutchik access,
  persisted Journal data, automatic update activation, and no unexpected external requests.
- Updated CI to Node 24-compatible action majors and added the PWA lifecycle as a separate gate.
- Manual 393x742 inspection caught a default outline on the programmatically focused heading;
  removed it without changing interactive focus indicators.
**Outcome:** Success. `npm run check` passes 65 files and 608 tests. `npm run test:e2e` passes all
160 Mobile Safari and Mobile Chrome cases. `npm run test:pwa` passes the production lifecycle.
The build precaches 18 entries. Real VoiceOver and TalkBack device sessions remain a documented
manual release gate and were not claimed as automated.
**Insight:** A PWA requires production service-worker acceptance, not dev-server offline toggles.
Route focus and live-region scope also need rendered-browser checks because valid ARIA alone can
still produce duplicate announcements or visible noninteractive focus artifacts.
**Promoted to Lessons Learned:** Yes — production PWA lifecycle verification.

---

### [2026-07-27] Complete P10 product truthfulness

**Context:** Settings exposed three promises the client did not deliver: simple language never
changed copy, sound had no playback caller, and a "Daily reminder" could not run after the app
closed. Installed-app metadata and icons still represented the retired purple bubble UI.
**What happened:**
- Removed the simple-language, sound, and reminder controls plus their unused context, hooks,
  notification service, translations, and dedicated tests.
- Kept retired local-storage keys only in destructive cleanup so older installations still delete
  all preferences; moved full-data export to schema version 2 without changing saved records.
- Added pressed-button semantics for language and appearance in Settings and onboarding, with unit
  and cross-browser assertions.
- Replaced the `eid`/thought-bubble assets with a mask-safe four-color mark and aligned favicon,
  manifest, HTML metadata, README, codemaps, and plan status with the routed product.
- Extended the production PWA lifecycle to verify name, description, app ID, icon declarations,
  favicon, and metadata while retaining offline/update/data-survival coverage.
- Manual 393x742 Playwright inspection covered onboarding and Settings in light/dark themes; the
  accessibility snapshot exposed both selector groups and their current pressed values.
**Outcome:** Success. `npm run check` passes 64 files and 598 tests. `npm run test:e2e` passes all
160 Mobile Safari and Mobile Chrome cases. `npm run test:pwa` passes the two-build production
lifecycle with 18 precache entries.
**Insight:** A persisted toggle is not a feature contract. Preference surfaces should remain
absent until their effect works across the lifecycle implied by their label.
**Promoted to Lessons Learned:** No

---

### [2026-07-28] Complete P11 dependency remediation

**Context:** GitHub reported six open Dependabot advisories. The installed npm graph expanded
those advisories to 21 affected packages, including direct Vite and ESLint tooling plus stale
Workbox and lint transitive chains.
**What happened:**
- Applied compatible patched versions for Vite, esbuild, PostCSS, fast-uri, AJV, TypeScript
  ESLint, and vite-plugin-pwa.
- Upgraded ESLint, `@eslint/js`, React Hooks, and React Refresh as one peer cohort; raised the
  documented Node development baseline to the strictest supported engine range.
- Added a narrow EJS 6 override for Workbox's off-main-thread Rollup plugin, removing its
  vulnerable Jake/filelist/minimatch chain without replacing the current PWA architecture.
- Fixed two new ESLint 10 findings without suppressions: preserved a caught JSON parse cause and
  removed an overwritten button-label initialization.
- Regenerated the lockfile, verified a clean install and peer tree, and archived the obsolete
  lesson that TypeScript ESLint blocked ESLint 10.
**Outcome:** Success. Clean `npm ci` and `npm ls` pass; `npm audit` reports zero vulnerabilities.
`npm run check` passes 64 files and 598 tests, bilingual audits, TypeScript, lint, and production
build. `npm run test:e2e` passes all 160 Mobile Safari and Mobile Chrome cases. `npm run test:pwa`
passes the two-build production lifecycle with 18 precache entries.
**Insight:** Security upgrades are dependency-cohort changes, not isolated version edits. Encode
patched direct minimums and the true Node floor, constrain stale transitive replacements narrowly,
then require clean-install, peer, browser, and production lifecycle gates.
**Promoted to Lessons Learned:** Yes — dependency peer cohorts and engine floors.

---

### [2026-07-28] Complete P12 psychological copy boundary

**Context:** Reflection synthesis and the active high-distress catalog mixed model output with
confident claims about causes, bodily mechanisms, identity, relational safety, and prescribed
needs. Generated synthesis also parsed the first sentence of arbitrary catalog descriptions,
making its certainty and review scope unpredictable.
**What happened:**
- Added a bilingual psychological copy contract grounded in user authority, explicit uncertainty,
  trauma-informed choice, non-diagnostic somatic framing, and conditional crisis directness.
- Separated all generated narratives and pleasant combinations into one typed bilingual module;
  synthesis logic no longer copies catalog descriptions into generated text.
- Moved the brief Reflection hypothesis from an inline language branch into paired i18n keys.
- Rewrote all 12 `negative-high` descriptions in English and Romanian as tentative,
  context-dependent possibilities with explicit limits on cause, severity, and risk inference.
- Added executable contract tests plus English, Romanian, and high-distress Playwright assertions.
  Crisis thresholds/gating, support resources, and Google AI Mode `udm=50` query semantics stayed
  unchanged.
**Outcome:** Success. `npm run check` passes 65 files and 604 tests. `npm run test:e2e` passes all
160 Mobile Safari and Mobile Chrome cases. `npm run test:pwa` passes the production lifecycle; its
first restricted launch hit the known macOS Mach-port denial and passed when rerun outside that
process sandbox. Manual 393x742 inspection covered English light and Romanian dark Reflection
states with no clipping or console errors.
**Insight:** Catalog prose and generated psychological interpretation need different review
boundaries. Typed, reviewed templates prevent unreviewed descriptions from becoming stronger
claims through string extraction.
**Promoted to Lessons Learned:** Yes — typed generated-copy boundary.

---

### [2026-07-29] Complete P13 catalog and somatic provenance

**Context:** The remaining 276 catalog descriptions had no explicit review provenance, somatic
signals overstated research and clinical support, cross-body scoring inferred unsupported
coherence, and duplicate selected IDs could inflate support-prompt prominence.
**What happened:**
- Added fail-closed catalog hydration: 12 reviewed bilingual descriptions stay explicit; 276
  entries now receive one bounded, needs-aware exploratory template. Duplicate IDs, key
  mismatches, and unreviewed source descriptions are rejected.
- Reclassified every body association as a curated hypothesis, narrowed optional Nummenmaa
  provenance to group-map influence, removed unsupported context claims and coherence
  multipliers, and changed confidence-like labels to exploratory match language.
- Added a bilingual Body Compass evidence boundary before analysis and increased its rendered
  mobile size after Playwright inspection found the initial 12px treatment too weak.
- Centralized the distress inventory and combinations in one versioned safety-rules file shared by
  runtime and catalog extraction; deduplicated selected IDs and added order, padding, inventory,
  and combination invariants.
- Added `npm run check-copy` to CI-equivalent checks, made catalog extraction idempotent under the
  new provenance model, removed the obsolete somatic migration script, and reconciled current and
  historical architecture/psychology documents.
- Manual onboarding review caught universal and body-as-authority language outside the initial
  data audit. Replaced it in English and Romanian and extended the automated i18n copy scan.
**Outcome:** Success. `npm run check` passes 65 files and 607 tests; `npm run test:e2e` passes all
160 Mobile Safari and Mobile Chrome cases; `npm run test:pwa` passes the production lifecycle.
Manual 393x742 light/dark Playwright inspection confirms the Body Compass evidence note at
14px/20.3px without clipping. Catalog regeneration produces the same 288 entries on repeat runs.
**Insight:** Provenance must be fail-closed and narrower than the supporting evidence. A rendered
review remains necessary because repository-wide data audits can miss user-facing claims in
onboarding and can underweight consequential copy through typography.
**Promoted to Lessons Learned:** Yes — fail-closed psychological provenance.

---

### [2026-07-29] Complete P14/P15 early capture, explicit stopping, and replayable introduction

**Context:** Word discovery obscured that an intermediary emotion could be the final answer.
Reflection delayed the durable Journal write and added optional questions plus a second completion
click after the user had already named an emotion. The first-run introduction could not be replayed.
**What happened:**
- Added one pure session constructor/updater and a small ordered write boundary in `App`; base
  check-ins persist immediately, revisions retain identity, optional details update in place, and
  saving-disabled mode performs zero writes.
- Made every Word Ladder level an explicit result with a prominent current-word action, visible
  path actions, and focus movement. Reused the existing analyzer and shared completion boundary.
- Removed the completion interstitial. Reflection keeps one-tap `Done for now` visible before
  optional needs/steps, leaves all inferred needs unselected, keeps pending context visible, and
  distinguishes base-save from optional-detail failures.
- Added result-relationship presentation and excluded unconfirmed, partial, and rejected
  suggestions from vocabulary/valence patterns without changing stored records or crisis logic.
- Reused onboarding as a portaled, focus-trapped, dismissible Settings replay while preserving
  preferences. Hid the setup-only language chooser during replay.
- Independent simplicity-focused UX review identified the below-fold exit, silent need selection,
  blocking save view, crisis/status ordering, suggestion leakage, revision-state ambiguity,
  Romanian theme collision, intermediary stopping ambiguity, and duplicate replay language
  control. All findings were addressed before final verification.
- The final acceptance pass also drove revision-identity guarding, accurate whole-check-in versus
  detail-only failure headings, clearer `Add` versus `Continue` word actions, consistent Privacy
  terminology, and 44px compact controls.
**Outcome:** Success. `npm run check` passes 66 files and 618 tests. `npm run test:e2e` passes all
170 Mobile Safari and Mobile Chrome cases. `npm run test:pwa` passes the production offline/update
lifecycle. Manual 393x742 dark inspection covered Reflection, intermediary Word Ladder selection,
Romanian Settings, and replay with no clipping, collisions, or console errors.
**Insight:** Persist the user's explicit commitment early; model-derived enrichment remains
optional and cannot become either a selected answer or a personal pattern without confirmation.
**Promoted to Lessons Learned:** Yes — explicit commitment boundary for model output.

---

### [2026-07-29] Complete P16 browser-observable assistive-technology hardening

**Context:** Physical VoiceOver/TalkBack acceptance remained after P9. Browser accessibility-tree
inspection reproduced skipped onboarding explanations, an unnamed Word Ladder focus target, an
over-broad crisis alert, and replay that replaced rather than retained its Settings context.
**What happened:**
- Focused every onboarding step heading, added localized semantic progress, and kept replay as a
  full-viewport body portal over an inert, assistive-hidden Settings surface.
- Extended the shared focus trap with explicit initial and return targets, stable callback handling,
  React development-effect resilience, and delayed restoration after the background is interactive.
- Passed the replay opener explicitly because Mobile Safari touch activation does not reliably
  focus buttons; verified trigger restoration in both browser engines.
- Focused Word Ladder's direct intermediary completion button and attached the alternative
  more-specific path as its accessible description.
- Narrowed crisis live alerts to the safety message while keeping verified resources immediately
  next in deterministic reading order; tiers, gating, and support actions are unchanged.
- Added repeatable first-run/replay, touch return, full-viewport, intermediary focus, crisis scope,
  keyboard trap, route focus, save-recovery, and reflow assertions.
- Manual 393x742 inspection caught Tailwind dropping a dynamic compound overlay selector; moved
  fixed portal geometry to the component and added numeric viewport-bound coverage.
**Outcome:** Success. `npm run check` passes 66 files and 618 tests. `npm run test:e2e` passes all
174 Mobile Safari and Mobile Chrome cases. `npm run test:pwa` passes the production offline/update
lifecycle after the known macOS Mach-port sandbox denial was rerun outside that process sandbox.
Manual 393x742 inspection confirms the corrected full-viewport replay with no exposed background
content. Physical synthesized-speech and gesture acceptance remains an explicit device gate.
**Insight:** Focus restoration must use the action that opened an overlay, not an assumption about
`document.activeElement`; rendered geometry also needs numeric coverage when build-time CSS
processing can remove dynamically named selectors.
**Promoted to Lessons Learned:** Yes — explicit mobile dialog opener.

---

### [2026-07-30] Complete P17 lazy feature boundaries and performance evidence

**Context:** Performance had no repeatable production evidence. Every destination and model engine
joined the startup graph; Today hydrated the complete model catalog for six quick choices; the
registry's somatic dynamic import was unreachable; stale manual chunk rules referenced deleted
files.
**What happened:**
- Added one typed check-in feature registry that parallel-loads each screen, concrete model, and
  visualization, injects the engine explicitly, caches successful promises, and exposes bilingual
  loading/failure recovery.
- Deferred Reflection and utility destinations, preserved route-heading focus across delayed
  rendering, and split Today onto a provenance-preserving quick catalog boundary.
- Removed the production-unused model-selection hook, the dual sync/async screen dependency, and
  stale model-data chunk rules.
- Added Vite manifest output, deterministic initial/entry/precache budgets, a production Mobile
  Chrome timing probe with CI artifacts, deferred-route focus coverage, and unvisited-route PWA
  cache assertions.
- Documented physical performance targets and the unautomatable VoiceOver/Safari plus
  TalkBack/Chrome release script.
**Outcome:** Main app JavaScript fell from 69.10 to 32.87 kB gzip; total initial JavaScript fell from
about 169.7 to 133.51 kB gzip. Full offline precache remains complete at 904.72 KiB. All 68 test
files and 620 tests pass; 176 Mobile Safari/Chrome cases and the production PWA lifecycle pass.
Physical hardware timing and synthesized-speech acceptance remain open device gates.
**Insight:** A lazy boundary must inject its loaded dependency; a hidden cache contract creates
timing-dependent screens and brittle direct tests.
**Promoted to Lessons Learned:** Yes — explicit dependencies at lazy feature boundaries.

---

### [2026-07-30] Complete P18 workflow boundary and P19 first-contact UX

**Context:** `App` still owned completion, safety escalation, revision identity, ordered writes,
retry state, and Reflection navigation. Quick words committed on first tap, guided support was last
on Arrival, the priority placement route was third, and the untouched Affect Map looked empty.
**What happened:**
- Extracted a pure completion builder, discriminated workflow reducer, ordered persistence hook,
  and deferred presentation host while preserving one safety boundary for every route.
- Added direct tests for temporal escalation disclosure, saving-off zero writes, stable retry
  identity, base/detail ordering, and stale-write status protection.
- Made Quick selection reversible and explicit before one localized Continue action; normalized
  quick-label casing.
- Reordered Arrival to Guide, Place, Words, Body and highlighted the guided path.
- Added a visible Affect placement prompt and readable initial axis labels without changing
  placement, suggestions, or selection semantics.
- Updated all browser and PWA journeys to the explicit Quick commitment. The first PWA run exposed
  one stale immediate-completion setup; adding the Continue action fixed it and the complete
  lifecycle passed.
**Outcome:** Success. `npm run check` passes 72 files and 631 tests. The full Playwright matrix
passes 180 Mobile Safari/Chrome cases. PWA and performance suites pass. Entry JavaScript is 31.95
kB gzip; total initial JavaScript is 132.59 kB gzip; precache is 909.15 KiB. Manual `393x742`
inspection found no overlap or console errors.
**Insight:** Workflow extraction must preserve write recency explicitly; final state alone cannot
distinguish a stale base success from a newer revision failure.
**Promoted to Lessons Learned:** Yes — workflow write-recency semantics.

---

### [2026-08-03] Diagnose disabled GitHub transport and migration options

**Context:** GitHub HTTPS fetch/pull returned `Your repository is disabled` and HTTP 403.
**What happened:**
- Confirmed clean local checkout, intact object database, and `main` one commit ahead of the last
  fetched remote head.
- Confirmed GitHub web and API access remain readable with repository admin permission while Git
  upload-pack access is blocked; REST metadata still reports `disabled: false`.
- Inventoried migration scope: 131 pull requests, 33 remote branches, no issues, releases, tags,
  stars, forks, repository secrets, or variables; GitHub Pages uses the `/emot-id/` path.
- The support ticket exposed an account-to-organization-to-account rename cycle affecting 12
  retired owner/repository tuples. Renaming the existing repository preserved ID `1144714166` but
  did not restore Git transport, proving the disable state followed the repository ID.
- Created and verified a full 83-ref bundle, retained the disabled repository and its 131 pull
  requests as `emotid-disabled-archive`, and created a fresh `emotid` repository.
- Updated package, Pages, PWA, test, and documentation paths while retaining `Emot-ID` branding and
  existing browser storage identifiers.
**Outcome:** Fresh repository migration completed with the disabled repository retained as an
archive; local origin now targets `fabian20ro/emotid`. `npm run check` passes 72 files and 631
tests, all audits, production build, and performance budgets. The PWA lifecycle passes after the
known macOS Mach-port sandbox denial was rerun outside that process sandbox.
**Insight:** Owner/repository tuple retirement and repository Git-transport disabling are distinct:
a rename can escape a retired tuple but cannot clear a transport disable flag attached to the
repository ID. Test transport after rename before relying on metadata preservation.
**Promoted to Lessons Learned:** Yes — GitHub namespace retirement and transport state.

---

### [2026-08-03] Complete P20 Journal autonomy

**Context:** Journal presented sparse counts as patterns and supported only all-data deletion, so a
person could neither control one sensitive entry nor distinguish observations from evidence.
**What happened:**
- Added a pure three-session evidence threshold and bilingual early-history state while preserving
  immediate access to every individual entry.
- Connected Session Detail to the existing exact-record repository deletion, with a portaled,
  focus-trapped confirmation, pending/failure states, cancellation focus restoration, and
  post-success Journal focus.
- Used red-first unit, component, repository, and browser tests; the browser journey verifies dark
  contrast, mobile bounds, body portal placement, exact deletion, and persistence after reload.
- Manually inspected the narrow mobile flow and stacked confirmation actions after finding a
  wrapped destructive label.
**Outcome:** P20 complete. Full unit/integration, two-engine Playwright, production PWA, build,
copy, lint, type, and performance gates pass. No persistence schema, safety logic, global state, or
new confirmation abstraction was introduced.
**Insight:** Longitudinal presentation should encode its evidence floor independently from storage,
and deletion tests must cover the threshold transition rather than only repository removal.
**Promoted to Lessons Learned:** Yes — explicit longitudinal evidence thresholds.

---

### [2026-08-04] Complete P21 deterministic navigation and repository truth

**Context:** Browser history stored only stack depth and every `popstate` removed one route, making
Forward behave like Back. The historical audit still looked actionable, dead legacy UI remained in
source/tests, and production assets had only 7,545 bytes of budget margin.
**What happened:**
- Added validated typed stack snapshots to History entries and reset generations that prevent stale
  check-in or utility routes from returning after a tab reset.
- Used red-first hook and Playwright coverage for exact Back/Forward, nested destinations, payloads,
  malformed state, replacement, and reset traversal.
- Removed seven modules with zero production importers, their three isolated legacy test files, and
  bilingual keys with no remaining callers; retained old preference export/reset compatibility.
- Reconciled `ANALYSIS.md` through a current disposition table and living-document links.
- Recompressed all PWA PNG icons losslessly; decoded hashes stayed identical.
**Outcome:** `npm run check` passes 71 active files and 579 tests. All 182 Mobile Safari/Chrome
cases, the production PWA lifecycle, and the performance proxy pass. Production assets are 871,620
of 960,000 bytes, down 80,835 bytes; CSS is down 8.28 kB. The proxy reports 46.5 ms startup,
121-375.2 ms first-route opens, and no long tasks.
**Insight:** History direction cannot be inferred from `popstate`; exact snapshots plus reset
generations are the smallest deterministic model. Dead Tailwind-scanned source can cost production
CSS even when its JavaScript is tree-shaken.
**Promoted to Lessons Learned:** Yes — browser History snapshots and reset generations.

---

### [2026-08-04] Complete P22 Body Compass usability

**Context:** Body Compass exposed only an SVG map, forced a separate review stage after every
signal, and passed enriched region records into analysis through an unchecked cast. This made
non-visual region selection unclear, interrupted multi-area entry, and trusted an implicit runtime
contract.
**What happened:**
- Added one semantic List alternative beside Front and Back; every mode shares the same region,
  sensation, and intensity flow and the list replaces rather than duplicates the map tree.
- Removed the mandatory review stage. Intensity commits immediately, returns to the picker, focuses
  the inline signal, and keeps edit/remove/add-more plus one results action in the same context.
- Decoupled the fixed anatomy picker from transient model visibility so removal never makes an area
  unavailable for the rest of the check-in.
- Added a fail-closed somatic analysis boundary and derived the sensation type from one runtime
  value list, removing the unchecked model cast.
- Reworked English and Romanian Body Compass copy and added compact responsive/dark/focus styles.
- During manual `320x568` dark inspection, found the sticky results action covering inline content;
  moved it into normal flow and added a two-engine geometry/style regression.
**Outcome:** Success. `npm run check` passes 71 files and 580 tests. All 186 Mobile Safari/Chrome
cases, the production PWA lifecycle, and the performance proxy pass. Manual Playwright
inspection covered `393x742` map/list/signal states and `320x568` dark compact rendering with zero
console errors and no horizontal overflow. Physical VoiceOver/TalkBack acceptance remains open.
**Insight:** Enriched psychological selections need one runtime-validating boundary before scoring;
alternate visual and semantic selectors should converge on one activation flow.
**Promoted to Lessons Learned:** Yes — fail-closed enriched-input analysis.

---

### [2026-08-04] Complete P23 release-candidate baseline and evidence contract

**Context:** Node 26 builds and Playwright workers emitted `module.register()` deprecations,
Browserslist data was stale, Chromium warned about missing standards PWA capability metadata, and
the remaining physical VoiceOver/TalkBack and Android timing gates had no candidate-bound evidence
record.
**What happened:**
- Added a red-first document contract for standards plus Apple PWA capability metadata and verified
  both declarations in the production offline/update lifecycle.
- Upgraded the synchronized Tailwind cohort to 4.3.3, Playwright to 1.62.1, and Browserslist data;
  traced build and test entrypoints to prove both deprecated loader owners were removed.
- Added one physical evidence template covering candidate identity, bilingual browser/installed-PWA
  VoiceOver and TalkBack journeys, three-run Android medians, temporary DevTools-only save failure
  and tier-4 fixtures, defect disposition, and sign-off.
- Adapted upgraded-browser tests with explicit IndexedDB completion gates and direct offline network
  proof. Enriched the performance artifact with activation and per-resource timing, then used a
  page-side readiness mark so matcher polling could not inflate route timing.
- Inspected Today, Arrival, Affect, Body List, and Plutchik at `393x742` light and `320x568` dark;
  every capture had exact viewport width and no console error or warning.
**Outcome:** `npm run check` passes 72 files and 581 tests; all 186 Mobile Safari/Chrome cases, the
production PWA lifecycle, and the performance proxy pass. Initial JavaScript is 132,914 bytes gzip;
production assets are 874,828 of 960,000 bytes. The proxy reports about 50 ms startup, 35 ms
Body/Affect/Words, 324 ms Plutchik, and no long tasks. Production dependency audit findings: zero.
Physical synthesized-speech, installed-device, and low/mid Android timing acceptance remains open.
**Insight:** Deprecations must be traced per executable entrypoint, and deterministic browser tests
must gate the event they care about rather than sleeping around it.
**Promoted to Lessons Learned:** Yes — entrypoint-specific deprecation tracing and explicit async
event gates.

---

### [2026-08-04] Prepare unlimited local Android device testing

**Context:** P24 required real TalkBack, installed-PWA, and Android hardware evidence, but no
unmetered physical-device control existed and commercial device clouds imposed usage limits.
**What happened:**
- Installed Android Platform Tools 37.0.1, Android SDK command-line/build tools, the emulator
  binary required by diagnostics, scrcpy 4.1, Appium 3.6.0, and UiAutomator2 8.2.2; reused existing
  Java 21 and ffmpeg.
- Added one shared shell environment sourced by login and interactive zsh shells; Appium doctor
  now reports zero required fixes.
- Detected the connected Pixel 6a over USB; authorization remains a physical confirmation on the
  phone after its Android update.
- Added a repeatable Pixel developer-mode, authorization, TalkBack, validation, and teardown guide.
**Outcome:** The Mac-side Android physical-test stack is installed without a hosted account or
minute limit. Device execution waits only for the Pixel's USB-debugging authorization.
**Insight:** An unlimited physical acceptance setup means locally owned hardware; keep optional
native-app bundle and alternate-streaming dependencies out of a web-PWA toolchain.
**Promoted to Lessons Learned:** No — first occurrence.

### [2026-08-04] Run P24 Android physical acceptance

**Context:** The release candidate needed physical Android browser, installed-PWA, TalkBack, and
hardware timing evidence. The owner could not remain beside the phone, so the run had to stay
unattended without weakening the evidence contract.
**What happened:**
- Matched deployed assets to local commit `ce9f3b6`, installed the production WebAPK, and ran J1-J8
  in English and Romanian in browser and standalone modes on a Pixel 6a / Android 15 / Chrome 150.
- Added a device-only harness that captures accessibility trees, device screenshots, traces,
  Perfetto data, and recordings while labeling DevTools-driven journeys `SUPPORTING_PASS`.
- Kept physical artifacts under `.reports/android-physical/`; Playwright owns and cleans
  `test-results/`, so the two evidence lifecycles cannot share an output root.
- Removed a language-reset race exposed by the installed-PWA Romanian J7 run: reset now stops app
  JavaScript on a same-origin manifest document, clears and writes storage there, then starts one
  fresh candidate navigation. The complete installed and browser matrices passed afterward.
- Made the harness reject locked-device capture, reject performance capture with TalkBack active,
  recover interrupted installed-app launches, validate journey filters, and exit nonzero when any
  journey fails.
- Used a real AOA USB keyboard to make Android expose an external input device; genuine TalkBack
  focus moved from the onboarding heading to its explanation in document order.
- Ran and repeated three process-cold performance samples after hardening recorder teardown. Final
  median startup was 1,162 ms; first-route medians were 217.6-349.0 ms, worst warm return was 40.4
  ms, and no long task was observed.
- Kept Chrome signed out, excluded account identity and private journal content, and documented the
  remaining VoiceOver, TalkBack speech/gesture, and distinct low-tier gates.
- Linked the exact successful `Push on main` workflow for the deployed candidate; that workflow
  publishes no retained Actions artifact.
**Outcome:** The Pixel 6a mid-tier performance profile passes. All 32 physical-browser functional
and semantic combinations pass as supporting evidence. One genuine TalkBack focus-order pilot
passes; full retained speech/gesture acceptance remains open. No product defect was reproduced.
`npm run check` passes 72 files and 581 tests; all 186 Mobile Safari/Chrome cases pass. The
production PWA lifecycle and performance proxy pass after rerunning outside the known macOS
Mach-port sandbox. The final physical performance harness rerun exits cleanly with all artifacts.
**Insight:** A test running on physical hardware still bypasses a screen reader when DevTools owns
activation; input provenance and retained spoken output are part of the acceptance result.
**Promoted to Lessons Learned:** Yes — physical browser versus assistive-technology evidence.

---

### [2026-08-04] Simplify Reflection with explicit exploration

**Context:** Reflection mixed the core result, fit decision, inferred needs, suggested action,
meaning, context, and external AI on one long surface. The next priority was to lower cognitive
load and reduce the authority implied by generated psychological guidance.
**What happened:**
- Started with a failing component test, then split Reflection into a compact result/fit/finish
  surface and an explicitly opened exploration surface.
- Kept inferred needs, next steps, meaning, context, and AI absent from the default DOM; restored
  focus to the disclosure trigger on Back.
- Reframed English and Romanian copy around tentative fit and preserved rejection, early capture,
  save recovery, and tier-4 acknowledgement semantics.
- Migrated all browser journeys, adding compact-viewport geometry, keyboard focus, dark contrast,
  bilingual, persistence, and every crisis-route disclosure assertion.
- Added configurable candidate URLs and focused J9 to the physical Android harness so local or
  deployed Reflection can be checked without changing production configuration.
- Inspected English light/dark, Romanian dark, and optional exploration screenshots at `393x742`.
**Outcome:** Product and automated verification succeeded. `npm run check` passes 72 files and 582
tests; all 188 Mobile Safari/Chrome cases, the production PWA lifecycle, and performance proxy
pass. Physical J9 is pending because the connected Pixel is locked.
**Insight:** Psychological interpretation should be user-pulled, not result-pushed; a direct exit
must remain visually primary and functionally complete.
**Promoted to Lessons Learned:** Yes — explicit agency boundary for inferred guidance.

---

### [2026-08-05] Close P25 physical Reflection verification

**Context:** P25 automated and visual gates passed, but focused Pixel evidence remained blocked
while the connected device was locked.
**What happened:**
- Exposed the local `4173` candidate through `adb reverse`, temporarily kept the charging Pixel
  awake, and ran J9 in English and Romanian on physical Chrome.
- Verified the compact result hides needs and AI, keeps Done and Explore in the first viewport,
  focuses the exploration heading, reveals optional guidance only there, and restores Explore
  focus on Back.
- Retained device screenshots and accessibility trees for both default and exploration states.
- Investigated a suspected Romanian button artefact with a stable second device screenshot and
  live DOM/computed-style inspection; it was the normal circumflex of capital `Î`, not a render
  defect.
**Outcome:** Pixel 6a / Android 15 / Chrome 150 passes J9 in EN and RO at `411x808` as supporting
physical-browser evidence. No P25 defect reproduced. Real TalkBack speech/gesture acceptance and
deployed-candidate repetition remain separate release gates.
**Insight:** Inspect apparent physical screenshot defects against a stable recapture and live DOM
before changing UI; diacritics and transient raster frames can resemble stray controls.
**Promoted to Lessons Learned:** No — first occurrence.

---

### [2026-08-05] Compare bounded model-assisted psychological copy review

**Context:** P26 needs a scalable bilingual catalog audit, but external-model quotas are small and
generated psychological guidance cannot be treated as reviewed copy.
**What happened:**
- Sent the same four public catalog entries and one-change-per-entry rubric to one
  `gpt-5.6-luna` max-effort call and one `gemini-3.6-flash-high` high-effort call.
- Kept both runs advisory-only: no repository tools, no file edits, no diagnosis or treatment.
- Luna consistently preserved uncertainty and agency, but used 11,873 tokens and produced copy too
  long for direct mobile use. Gemini was concise and identified useful wording risks, but introduced
  a Romanian typo and unsupported causal certainty for numbness.
- Accepted neither output into the catalog; compared them as candidate-generation evidence only.
**Outcome:** Luna is the stronger sparse reviewer/arbiter; Gemini Flash is the more efficient first
pass. Recommended workflow: bounded batches, deterministic checks, blind human/domain review, and
explicit provenance before any runtime guidance.
**Insight:** Strong persona prompting improves issue discovery but does not establish psychological
review; even good model output can introduce causal overreach or bilingual defects.
**Promoted to Lessons Learned:** No — already covered by fail-closed psychological provenance.

---

### [2026-08-06] Start P26 with a deterministic guidance-review boundary

**Context:** The catalog audit needed a quota-efficient multi-model workflow without duplicating
policy or allowing generated psychological copy to enter runtime as reviewed guidance.
**What happened:**
- Added one dependency-free Node utility for stable batch creation, one psychologist prompt, strict
  candidate validation, and explicit provider separation.
- Began red-first with missing-module and semantic-policy failures; six contract tests now cover the
  12-entry first batch, provenance, completeness, duplicates, unknown IDs, bilingual copy, forbidden
  claims, and mobile word limits.
- Extracted the CI forbidden-copy patterns into one CommonJS policy shared by the existing catalog
  audit and the new candidate validator.
- Used one Gemini Flash High call on `negative-high.json`; retained its result only under ignored
  reports. Structural validation passed, but domain review approved no automatic catalog changes.
- Reserved Luna quota because disputed needs should first map to a controlled vocabulary; applying
  isolated orthographic edits now would create avoidable churn.
**Outcome:** `npm run check` passes 72 files and 582 tests, all copy/i18n gates, lint, TypeScript,
production PWA build, and performance budgets. Runtime catalog, UI, safety, and persistence are
unchanged, so browser journeys were not rerun.
**Insight:** Provider-neutral candidate artifacts plus a shared deterministic policy make model
assistance replaceable and auditable; structural validity remains deliberately weaker than domain
approval.
**Promoted to Lessons Learned:** No — reinforces the existing fail-closed provenance lesson.

---

### [2026-08-07] Add controlled needs and fail-closed catalog guidance

**Context:** P26 had a deterministic model-review boundary, but catalog hydration still generated
psychological guidance from unreviewed free text. The first reviewed batch needed a small reusable
bilingual vocabulary and explicit source provenance.
**What happened:**
- Began with failing hydration tests, then added 10 controlled bilingual need options and explicit
  reviewed `needId` references.
- Mapped the 12 `negative-high.json` entries and removed raw needs from all 288 source entries.
  The remaining 276 entries now expose no description or inferred need.
- Made hydration and the CI copy audit reject raw needs, unknown references, unsupported statuses,
  and unreviewed descriptions; fixed the exact approved mapping in a regression test.
- Upgraded the provider-neutral review schema to accept controlled IDs or bilingual description
  changes and added quota-efficient `--ids` subsets.
- Used one Luna Max call only for `despair` and `terror`. The validator rejected its terror wording;
  no retry was spent. Domain review applied revised bilingual descriptions while deterministic
  crisis UI retained ownership of urgent support.
- Updated component and browser contracts so absent unreviewed guidance leaves no empty need group,
  while reviewed guidance remains optional behind Explore and persists unchanged.
**Outcome:** `npm run check` passes 73 Vitest files and 587 tests, TypeScript, lint, bilingual and
psychological-copy audits, the production PWA build, and performance budgets. All 188 Mobile
Safari/Chrome Playwright cases, the production PWA lifecycle, and the standalone mobile
performance proxy pass.
**Insight:** A controlled vocabulary removes duplicated translation and orthography drift, while
fail-closed hydration makes incomplete review visible as absence rather than invented authority.
**Promoted to Lessons Learned:** No — concrete application of the existing fail-closed provenance
lesson.

---

### [2026-08-07] Complete the Quick and Body Compass guidance review

**Context:** The next P26 batch crossed several catalog files and needed to distinguish unresolved
guidance from a reviewed decision to offer no suggestion.
**What happened:**
- Began with a failing cross-source batch test, moved Quick IDs into one small JSON source, and
  derived Body Compass IDs directly from somatic signals.
- Built one deterministic 32-ID reachable inventory: three existing reviewed entries and 29 new
  decisions, deduplicated by canonical ID.
- Used one Luna Max psychologist subagent to challenge a broad draft. Domain review accepted 13
  mappings, added only `rest / odihnă`, and rejected 16 ambiguous or prescriptive inferences.
- Added `needId: null` as explicit reviewed no-suggestion provenance. Hydration exposes nothing for
  null decisions, while the review builder no longer queues them again.
- Made safety wording natural in both languages and added exact catalog, Quick, somatic, hydration,
  copy-audit, and browser contracts.
**Outcome:** The catalog contains 41 reviewed decisions, 25 runtime mappings, 11 controlled need
options, and zero unresolved Quick + Body Compass entries. `npm run check` passes 73 Vitest files
and 590 tests; all 190 Mobile Safari/Chrome cases, the production PWA lifecycle, and the mobile
performance proxy pass.
**Insight:** Fail-closed review needs an explicit negative decision. Absence alone cannot distinguish
"not reviewed" from "reviewed and intentionally omitted," so it causes repeated work or pressure
to invent a mapping.
**Promoted to Lessons Learned:** No — first occurrence; retain in the iteration record.

---

### [2026-08-07] Keep both compact Reflection choices in the first viewport

**Context:** The complete local browser suite passed after the guidance migration, but the GitHub
runner consistently placed the secondary Reflection action below a 320x568 viewport in both
Mobile Safari and Mobile Chrome.
**What happened:**
- Inspected the failed workflow log, report screenshots, and traces instead of weakening the
  viewport contract.
- Added a red-first geometry assertion requiring the primary exit and optional exploration action
  to share one row, remain within horizontal bounds, and retain at least a 48px target height.
- Changed the two compact actions to equal grid columns and tightened only their narrow-screen
  typography; added the same viewport contract for the longer Romanian labels.
**Outcome:** `npm run check` passes 73 Vitest files and 590 tests. All 192 Mobile Safari/Chrome
Playwright cases, the production PWA lifecycle, and the mobile performance proxy pass locally.
**Insight:** Existing viewport-visibility guidance applies: critical compact choices need measured
geometry in every supported locale, because environment-specific font metrics can expose an extra
row that a local visibility-only run misses.
**Promoted to Lessons Learned:** No — covered by the existing mobile viewport visibility and
measurement lessons.

---

### [2026-08-07] Let manual release verification deploy GitHub Pages

**Context:** App-authenticated pushes did not start the Pages workflow. Manual dispatch ran every
quality gate successfully but skipped Pages setup, artifact upload, and deployment because those
jobs accepted only the `push` event.
**What happened:**
- Reused one event boundary for all three release-only gates: every non-PR invocation may publish.
- Kept pull requests build-only, without Pages credentials or deployment side effects.
- Validated workflow YAML syntax and reran the complete local `npm run check` gate before publish.
**Outcome:** Manual dispatch now follows the same build-then-deploy path as a push while preserving
the existing PR safety boundary.
**Insight:** A declared manual release trigger is incomplete unless artifact creation and deployment
share its event policy; validate the terminal deploy job, not only the build conclusion.
**Promoted to Lessons Learned:** No — first occurrence; retain in the iteration record.

### [2026-08-07] Complete the Affect Map guidance review

**Context:** P26 had closed Quick and Body Compass guidance, while Affect still exposed 29
unreviewed canonical emotions across four catalog files.
**What happened:**
- Began with a failing 38-ID inventory contract derived directly from the dimensional production
  overlay, then extracted one shared surface batch boundary for catalog resolution and filtering.
- Restricted surface batches to controlled `needId` or `none`; description proposals now fail
  validation and remain a separate review iteration.
- Built a conservative draft and used one Luna Max psychologist pass only to challenge it. Domain
  review retained five mappings (`afraid`, `lonely`, `sad`, `tender`, `tired`), rejected four
  tempting over-inferences, added no vocabulary, and recorded 24 explicit null decisions.
- Added exact global and dimensional mapping contracts plus Safari/Chrome journeys proving accepted
  guidance stays behind Explore and reviewed null guidance remains absent there.
**Outcome:** Affect is 38/38 reviewed with zero unresolved entries. The full catalog has 70 reviewed
decisions, 30 runtime mappings, 40 explicit no-suggestion decisions, and 11 controlled options.
`npm run check` passes 73 Vitest files and 591 tests; all 196 Mobile Safari/Chrome cases, the
production PWA lifecycle, and the mobile performance proxy pass.
**Insight:** Route inventories should derive from production overlays, while review fields remain
narrow per batch. Positive, mixed, or broad low-mood labels do not need forced guidance merely to
increase visible coverage.
**Promoted to Lessons Learned:** Yes — explicit no-suggestion provenance now recurred across two
route-review batches.

---

### [2026-08-07] Complete the Plutchik guidance review

**Context:** P26 had closed Quick, Body Compass, and Affect guidance, but Plutchik loaded 55 model
entries whose actual route reachability differed from the source inventory.
**What happened:**
- Began with a failing result-inventory contract, then derived all 28 selectable primary pairs from
  production overlays using the runtime combination-or-standalone rule.
- Identified 29 confirmable results, including the two blends produced by `trust + sadness`, while
  excluding intensity variants and combinations the current wheel cannot select.
- Used one Luna Max psychologist pass to challenge four tentative mappings. Domain review rejected
  all four, added no vocabulary, and recorded explicit null decisions for all 19 unresolved IDs.
- Added exact model and Safari/Chrome contracts proving the four existing reviewed mappings remain
  behind Explore and a reviewed null result remains absent there.
**Outcome:** Plutchik is 29/29 reviewed with zero unresolved entries. The full catalog has 89
reviewed decisions, 30 runtime mappings, 59 explicit no-suggestion decisions, and 11 controlled
options. `npm run check` passes 73 Vitest files and 592 tests; all 200 Mobile Safari/Chrome cases,
the production PWA lifecycle, and the mobile performance proxy pass.
**Insight:** Route review must inventory results a user can commit, not every entry a model loads.
For combinatorial tools, derive reachability from selectable inputs and the production analyzer
contract so hidden variants do not create false review scope.
**Promoted to Lessons Learned:** No — first occurrence; retain in the iteration record.

---

### [2026-08-07] Complete the Word Ladder guidance review

**Context:** The final route-level P26 needs audit had 214 confirmable Word Ladder nodes, including
roots and intermediary words that can finish a check-in before a precise leaf is selected.
**What happened:**
- Began with a failing 214-ID graph contract and moved the seven production roots into one JSON
  source shared by runtime and review tooling.
- Traversed child links from those roots, retained exact reachable IDs in the batch, and identified
  31 reviewed plus 183 unresolved decisions across two catalog files.
- Defaulted ambiguous words to no suggestion and used one Luna Max psychologist pass only to
  challenge 46 tentative mappings. Domain review retained 31 mappings, 152 null decisions, and no
  new vocabulary.
- Added exact catalog and Safari/Chrome contracts proving mapped root guidance remains behind
  Explore and a reviewed-null intermediary remains absent there.
- Corrected the shared browser helper to respect the configured `/emotid/` base path and bounded
  local WebKit reuse with two workers after repeated 72nd-context navigation stalls; CI retains one
  worker for constrained, deterministic runs.
**Outcome:** Word Ladder is 214/214 reviewed with zero unresolved entries. The full catalog has 272
reviewed decisions, 61 runtime mappings, 211 explicit no-suggestion decisions, and 11 controlled
options. `npm run check` passes 73 Vitest files and 592 tests; all 204 Mobile Safari/Chrome cases,
the production PWA lifecycle, and the mobile performance proxy pass.
**Insight:** Shared route roots plus graph traversal remove inventory drift while keeping the model
architecture simple. Large psychological batches stay quota-efficient when domain review defaults
to absence and asks a model to challenge only visible map candidates.
**Promoted to Lessons Learned:** Yes — confirmable-result inventory scope recurred across Plutchik
and Word Ladder.

---

### [2026-08-07] Establish the reviewed-description contract and pilot

**Context:** P26 closed need provenance for every confirmable result, but only 12 catalog entries
had reviewed descriptions. Reflection could repeat the first description, and Word Ladder could
offer comparisons with missing placeholder prose.
**What happened:**
- Began with failing exact-inventory, copy-policy, Reflection, Word Ladder, and browser contracts.
- Added a description-only 23-ID batch derived from the reviewed baseline, six Quick IDs, and seven
  production Word roots; its payload omits unrelated need vocabulary, and copy validation now
  rejects advice, direct address, and text over 45 words.
- Used one Luna Max psychologist pass. Domain review accepted 19 reformulations and retained local
  drafts for `anger`, `joy`, `rage`, and `terror`.
- Rendered the canonical meaning once in optional Reflection, removed empty context rows, kept the
  initial ladder label-only, and made comparison conditional on complete sibling-group coverage.
- Updated the crisis journey assertion to the reviewed despair description while preserving every
  support-first and gated-detail assertion.
**Outcome:** 23 canonical entries now have reviewed EN/RO descriptions; all six Quick emotions and
the seven Word roots are covered. `npm run check` passes 73 Vitest files and 594 tests; all 204
Mobile Safari/Chrome cases, the production PWA lifecycle, and the mobile performance proxy pass.
Manual Playwright inspection at 320x568 EN/light and 393x742 RO/dark found no horizontal overflow,
description duplication, or comparison-layout defect.
**Insight:** Comparison prose is a choice-set capability, not an entry capability. Partial sibling
coverage changes the information available for some options and can bias selection, so the whole
visible group must fail closed together.
**Promoted to Lessons Learned:** No — first occurrence; retain in the iteration record.

---

### [2026-08-07] Complete Word Ladder intermediate descriptions and dependency remediation

**Context:** P27.2 enabled comparison for the seven roots, while 37 of 41 directly confirmable
intermediate words still lacked reviewed prose. The lockfile also resolved three vulnerable
development transitives.
**What happened:**
- Updated `brace-expansion`, `fast-uri`, and `undici` to patched transitive releases; verified a
  clean install with an isolated npm cache and zero audit findings.
- Began with failing exact 41-node, seven-group, and intermediary-comparison contracts, then added
  one shared description-batch builder and reused the production Word Ladder graph reader.
- Used one Luna Max advisory call for all 41 entries. Domain review retained four existing
  descriptions, accepted 29 candidates, and revised eight formulations for uncertainty, agency,
  semantic precision, or natural Romanian.
- Kept leaf comparison fail-closed, added WebKit/Chromium coverage for intermediary-only sibling
  comparison, and promoted the recurring atomic choice-set rule to `LESSONS_LEARNED.md`.
**Outcome:** The catalog now has 60 reviewed EN/RO descriptions and 228 entries without prose. All
seven intermediate sibling groups compare without crossing root families. `npm run check` passes
73 Vitest files and 595 tests; all 206 Mobile Safari/Chrome cases, production PWA lifecycle, mobile
performance proxy, and `npm audit` pass. Manual Playwright checks at 320x568 EN/light and 393x742
RO/dark found zero horizontal overflow or console errors and no text/action overlap.
**Insight:** Description availability must be released at the complete sibling-group boundary.
Graph-derived groups and exact inventories prevent content work from silently changing which
choices receive richer decision support.
**Promoted to Lessons Learned:** Yes — the same complete-choice-set rule now governs both root and
intermediate comparison.

---

### [2026-08-07] Complete the Romanian language quality gate

**Context:** The canonical emotion catalog still exposed many Romanian labels without diacritics,
including high-traffic Word Ladder intermediates. Correcting only the catalog would leave older
IndexedDB sessions displaying their stored misspellings in Today and Journal.
**What happened:**
- Inventoried all 288 canonical labels and began with failing exact-label, model-metadata, NFC, and
  historical-display contracts; avoided an unreliable rule that treats every ASCII label as wrong.
- Corrected 73 reviewed Romanian labels, visible model metadata, and the Body Compass `Brațe` label;
  retained stable IDs and all English copy, model topology, scoring, and safety rules.
- Added one presentation resolver that prefers current canonical copy by ID and falls back to the
  stored snapshot. Today, Journal patterns/list, and session detail reuse it without mutating local
  data or exports.
- Updated Romanian Playwright and physical-device expectations and added exact Word Ladder and Body
  assertions. Manual Playwright inspection covered 320 px light and 393/320 px dark layouts.
**Outcome:** `npm run check` passes 74 Vitest files and 600 tests; all 206 Mobile Safari/Chrome
cases, the production PWA lifecycle, and the mobile performance proxy pass. The reviewed screens
show no clipping, overlap, dark-contrast regression, or stale historical label.
**Insight:** Copy snapshots are appropriate storage fallbacks, but stable catalog IDs should drive
current presentation. Exact reviewed language contracts prevent both regression and false-positive
automatic “corrections.”
**Promoted to Lessons Learned:** No — first occurrence; retain in the iteration record.

---

### [2026-08-07] Establish P29 Word Ladder stopping evidence

**Context:** Intermediate descriptions and sibling comparison were implemented, but there was no
bounded evidence that people could stop before a leaf, and physical assistive-technology evidence
still used Android 15 plus mostly DevTools activation.
**What happened:**
- Added a six-participant EN/RO moderated protocol using synthetic situations, neutral prompts,
  privacy limits, exact thresholds, and a fail-closed rule for any future leaf-description pilot.
- Added a `320x568` Romanian/dark Playwright contract for direct-stop focus and order, reversible
  comparison, retained selection, accessible description, and horizontal bounds.
- Expert screenshot review found check icons on every unselected leaf. Replaced them with plus
  icons under a red-first component contract so available choices no longer look completed.
- Retested the deployed `f59e517` candidate on Pixel 6a Android 17 / API 37. All 18 browser J1-J9
  EN/RO rows and both installed-WebAPK J5 rows passed as supporting evidence. Three physical
  performance runs remained within every target.
- Enabled TalkBack visible speech output and used a real AOA USB HID keyboard. Physical
  `Shift+Tab` / `Tab` retained the direct-action and specificity utterances; TalkBack
  `Action+Space` completed `Playful` / `Jucăuș` to Reflection in both languages. Browser J5 is now
  a genuine bounded TalkBack pass; installed and full-matrix claims remain open.
- Fixed the physical harness CLI after `--help` accidentally launched the default suite. Help and
  unsupported arguments now exit before any device effect and have process-level regressions.
**Outcome:** `npm run check` passes 75 files and 603 tests; all 208 Mobile Safari/Chrome cases, the
production PWA lifecycle, and browser performance proxy pass. Participant sessions, genuine
installed-WebAPK TalkBack, remaining TalkBack journeys, VoiceOver/Safari, and a distinct low-tier
Android profile remain open and explicitly unclaimed.
**Insight:** Choice icons must describe current state, not the result of activating a control.
Physical-test tooling also needs a side-effect-free argument boundary because a diagnostic typo
can otherwise mutate a connected device or contaminate evidence.
**Promoted to Lessons Learned:** Yes — side-effect-free hardware CLI validation is reusable across
all future physical gates.

---

### [2026-08-07] Extract P30 physical journeys and advance TalkBack evidence

**Context:** The 569-line Android audit entrypoint mixed CLI/device orchestration with nine journey
definitions. P30 also needed exact-candidate Android 17 evidence beyond the prior browser-only J5
TalkBack result.
**What happened:**
- Began with failing import-safety, registry-selection, result-capture, and invalid-CLI tests; then
  extracted J1-J9 into one import-safe registry and kept ADB/CDP ownership in the entrypoint.
- Recorded owner acceptance of the current Word Ladder experience without misrepresenting it as
  six-participant evidence; leaves remain label-only and the formal protocol remains available.
- Ran the exact `14b38d` candidate through all J1-J9 journeys in EN/RO, browser and installed mode:
  36/36 supporting rows passed with device screenshots and accessibility snapshots.
- Enabled TalkBack visible speech output and used a real AOA USB HID keyboard. Installed J5 passed
  end to end in EN/RO; bounded installed J6 retry and J8 resource-order/acknowledgment checkpoints
  also passed in both languages. No application defect was reproduced.
- Retained the failed browser J8 sequence: Chrome accepted physical Tab in browser chrome while DOM
  focus remained on the page heading. A J5 retry exposed a second foreground-tab mismatch. Both are
  classified as harness blocks, never product failures or TalkBack passes.
**Outcome:** Registry unit/CLI tests pass; `npm run check` passes 76 files and 608 tests; all 208
Mobile Safari/Chrome cases, the PWA lifecycle, performance proxy, lint, and production build pass.
P30 remains partial for genuine browser TalkBack and the remaining J1-J4/J7/J9 physical rows.
**Insight:** CDP target focus is not proof that the same Chrome tab owns physical keyboard focus on
Android. Genuine browser assistive-technology evidence needs an independently verified foreground
surface before input; otherwise retain the attempt as a harness block.
**Promoted to Lessons Learned:** No — first explicit foreground-target occurrence; retain here.

---

### [2026-08-09] Harden physical browser foreground targeting without attached hardware

**Context:** P30 browser TalkBack attempts exposed cases where DevTools controlled one page while
physical keyboard focus belonged to another Chrome surface. The Pixel 6a was removed before the
remaining assistive-technology matrix could continue.
**What happened:**
- Published the already verified P30 journey-registry commit, then kept P31 scoped to one pure
  browser-target module and the existing physical-audit entrypoint.
- Began with a failing contract showing that substring matching accepted a token prefix or text
  outside Chrome's URL bar. Parsed the native `url_bar` query and now require its exact run token.
- Added a unique token per browser audit, exact non-standalone CDP selection, stale-target failure,
  native foreground verification, and a report flag.
- Added one Mobile Chrome/Mobile Safari regression proving the token survives application startup
  and a Quick-to-Reflection journey without changing app state or producing browser errors.
- Retained the earlier Pixel 6a EN/RO J5 foreground run as supporting evidence only. No TalkBack,
  WebAPK, or hardware result was inferred after the phone became unavailable.
**Outcome:** `npm run check` passes 77 files and 612 tests; all 210 Mobile Safari/Chrome cases, the
production PWA lifecycle, and mobile performance proxy pass. Physical Android and iOS acceptance
remain explicitly deferred.
**Insight:** Physical browser evidence needs exact agreement between the automation target and a
native foreground identifier. One token shared across those independent surfaces is smaller and
more auditable than tab-order heuristics or a broader device-control framework.
**Promoted to Lessons Learned:** Yes — the foreground mismatch recurred across P30 and P31, and the
exact dual-proof rule now prevents the same false attribution.

---

### [2026-08-10] Prepare native Safari audit without requesting owner permissions

**Context:** The Android device was unavailable, and the owner could not currently approve Safari
Remote Automation or macOS Accessibility prompts. Playwright WebKit coverage existed, but no test
targeted the installed desktop Safari application.
**What happened:**
- Confirmed Safari 26.5.2, bundled SafariDriver, and VoiceOver are installed; full Xcode and an iOS
  runtime are absent. Corrected the plan's stale statement that Safari was unavailable.
- Began with six failing contracts, then added a dependency-free W3C client, permission-free
  preflight, side-effect-free CLI validation, exact six-row EN/RO inventory, and injected journey
  executor tests.
- Prepared production-native Quick persistence/AI-link, Word Ladder intermediary, and tier-4
  journeys across light and dark themes. State resets from an inert same-origin document so a live
  React tree cannot restore stale preferences or block IndexedDB deletion.
- Kept authorization explicit: the runner never invokes `safaridriver --enable`, never changes
  Accessibility permissions, and does not claim a native pass before a real session runs.
**Outcome:** `npm run check` passes 78 files and 619 tests; all 50 focused Quick, Word Ladder, AI,
and crisis cases pass in Mobile Safari/Chrome. The native server returns the inert seed and app
from separate service-worker scopes and rejects traversal. CLI validation and the real version-only
preflight pass. The Safari session and VoiceOver pass remain `NOT RUN` until the owner is present.
**Insight:** A native-browser runner can stay small by speaking the narrow W3C protocol directly
and keeping permission changes outside the executable. Existing browser journeys should be sampled
by risk, not duplicated into another full automation matrix.
**Promoted to Lessons Learned:** No — first native Safari runner iteration; retain here.

---

### [2026-08-12] Execute native Safari and resume Pixel TalkBack acceptance

**Context:** Safari Remote Automation was enabled and the Pixel 6a returned on Android 17. P32 had
only runner contracts; browser TalkBack remained blocked by foreground and input ambiguity.
**What happened:**
- Ran installed Safari 26.6 on macOS 26.6.1. All six bounded EN/RO Quick, Word intermediary, and
  tier-4 rows passed with native screenshots and a machine-readable report.
- Dismissed a one-time Chrome notifications dialog that correctly caused the exact-foreground
  check to fail. Repeated deployed browser J5, J6, and J8; all six EN/RO supporting rows passed
  with native URL-bar and CDP token agreement.
- Avoided clearing the published origin after the safety review identified possible journal loss.
  Used a fresh localhost origin over `adb reverse` for genuine TalkBack interaction; public and
  local production asset names matched.
- Calibrated the real AOA input path. SDK mouse hover and `Cmd+Tab` disturbed TalkBack focus;
  `--mouse=disabled` plus Right Alt as the Action key produced stable activation on the attached
  Windows-layout keyboard.
- Retained EN/RO J5 focus, specificity hint, activation video, Reflection heading focus, and
  visible speech output. No application defect was reproduced.
**Outcome:** Safari native supporting rows pass 6/6. Pixel deployed J5/J6/J8 supporting rows pass
6/6. Genuine browser TalkBack J5 passes EN/RO on the matching production build. VoiceOver, genuine
TalkBack J6/J8 and remaining journeys, Apple mobile, and distinct low-tier Android remain open.
`npm run check` passes 78 files and 619 tests plus every i18n, copy, build, and performance gate;
the complete Mobile Safari/Mobile Chrome Playwright matrix passes 210/210.
**Insight:** Screen-reader acceptance needs explicit calibration of host focus, pointer transport,
and modifier mapping; DOM focus alone is insufficient even with an external keyboard.
**Promoted to Lessons Learned:** Yes — reusable for every remaining AOA TalkBack row.

---

### [2026-08-12] Establish real iOS Simulator automation

**Context:** Xcode commands worked after owner installation, but `simctl` exposed device templates
without any installed runtime or device instances.
**What happened:**
- Downloaded and installed the official iOS 26.5 arm64 Simulator runtime through Xcode (8.52 GB).
- Created and booted named iPhone SE 3 and iPhone 17 Pro profiles. The 17 Pro's first migration
  needed one erase/retry before completing; no application failure was inferred.
- Installed Appium XCUITest 12.3.1. All required driver-doctor checks passed; only optional
  `applesimutils` remains absent.
- Started WebDriverAgent sessions against Mobile Safari on both profiles. Verified deployed URL,
  title, document completion, onboarding heading, and viewports (`375x549`/DPR 2 and
  `402x714`/DPR 3).
- Located and dismissed Safari's first-run coachmark in native context, switched to web context,
  activated `Next`, and verified onboarding heading/progress step 2.
**Outcome:** Repeatable Appium/XCUITest Safari automation is available on this Mac. Two real iOS
Simulator smoke rows pass. Full bilingual journeys, Simulator VoiceOver, PWA, rotation, and text
size remain unimplemented; physical iPhone VoiceOver remains a separate release gate.
**Insight:** `simctl list devicetypes` proves only templates, not a runnable iOS environment. Check
`simctl list runtimes` and boot a device before claiming Simulator availability.
**Promoted to Lessons Learned:** No — first occurrence; retain in the iteration log.

---

### [2026-08-12] Consolidate the remaining plan and release evidence

**Context:** The active migration plan had grown to 1,018 lines by appending every completed phase.
It repeated physical gates in multiple sections, while the evidence template mixed an obsolete
candidate header with newer supplemental runs and described eight journeys despite defining J1-J9.
**What happened:**
- Replaced the accumulated migration chronology with a concise current-state plan covering only
  confirmed gaps, investigation candidates, guardrails, architecture direction, P35-P39, and
  explicit non-goals.
- Defined UI/UX counterparts for KISS, YAGNI, DRY, Rule of Three, SoC, POLA, Fail Fast, and Gall's
  Law as operational product rules.
- Made `release-quality-gates.md` the normative J1-J9 source and added explicit evidence classes.
- Rebuilt `physical-release-evidence.md` as a candidate-honest evidence ledger: prior SHA evidence
  remains visible, but final-candidate rows stay open until a SHA is frozen and rerun.
- Marked the original review and implementation blueprint as historical inputs so their old audit
  findings and suite counts cannot be mistaken for current state.
**Outcome:** Planning, requirements, evidence, and history now have one owner each. The next
executable phase is P35, followed by iOS variants, bounded acceptance-contract extraction, physical
closure, and final sign-off.
**Insight:** Documentation follows SoC too: active plan, normative gate, evidence ledger, and
historical log must not independently own the same status fact.
**Promoted to Lessons Learned:** Yes — repeated candidate and remaining-work contradictions were
caused by append-only documents with overlapping ownership.

---

### [2026-08-12] Complete P35 repeatable iOS Safari journeys

**Context:** Ad-hoc XCUITest smoke proved the toolchain, but the repository still lacked a bounded,
repeatable bilingual Simulator gate with candidate identity and useful evidence.
**What happened:**
- Began with failing contracts, then added a small W3C Appium client, pure matrix/preflight module,
  and opt-in lifecycle runner. CLI validation completes before device or filesystem effects.
- Added 16 EN/RO rows across named iPhone SE and iPhone 17 Pro profiles: Quick persistence plus
  exact AI-link semantics, Word intermediary completion, save failure/retry, and tier-4 gating.
- Validated exact production assets, unique run token, language, visual viewport, overflow,
  destination focus, and 44px primary actions. Preserved original simulator/service state.
- Captured screenshots explicitly in native context after inconsistent web-context crops appeared,
  then restored the active web context. The repeated SE save-retry evidence rendered correctly.
- The real tier-4 row exposed a product defect: acknowledgment removed the active button without a
  focus destination. Made the revealed result a focusable heading and moved focus there; added unit
  and dual-browser Playwright regressions.
**Outcome:** The final runner passes the complete Simulator matrix 16/16 with native screenshots at
`.reports/ios-simulator/2026-08-12T18-02-37-977Z/`; targeted tier-4 repetition also passes 4/4.
`npm run check` passes 79 files / 631 tests;
Playwright passes 210/210, PWA 1/1, performance 1/1, and installed macOS Safari 6/6. No Appium,
WebDriverAgent, preview listener, or runner-booted SE remains after cleanup.
**Insight:** Native automation evidence must make both browser context and screenshot context
explicit. A visually plausible web-context screenshot can still be a cropped compositor artifact.
Safety gates also need a deliberate focus destination when acknowledgment replaces the trigger.
**Promoted to Lessons Learned:** Yes — the safety focus rule closes a high-risk reusable interaction
boundary. Screenshot-context behavior remains a first occurrence in the iteration log.

---

### [2026-08-12] Complete P36 iOS robustness and UX findings

**Context:** The base Appium matrix passed, but rotation, dark theme, Safari Page Zoom, larger text,
installed-PWA setup, and Simulator VoiceOver remained unclassified.
**What happened:**
- Started with pure failing contracts for a bounded six-case risk matrix, CLI filtering, semantic
  contrast/layout checks, orientation commands, Safari Page Zoom actions, and focus destinations.
- Added real-Safari SE/17 Pro variants for onboarding focus, landscape Quick/tier-4, dark Word
  Ladder, and Quick/tier-4 at 200% Page Zoom plus accessibility text. The runner restores portrait,
  Page Zoom, appearance, content size, profile state, and owned services.
- Reproduced three product defects: Safari's visible outline on the programmatically focused
  onboarding heading, global `body` minimum width causing 132px overflow at 200%, and focused
  destinations clipped outside `visualViewport`. Added regressions, removed the obsolete minimum,
  and introduced one shared focus helper that scrolls only clipped destinations.
- Hardened evidence after real failures: stale Share Sheet contamination now fails; Safari is reset
  per session; post-rotation layout waits for two aligned viewport samples; transient Simulator UI
  state cannot become a restoration value; cleanup waits for Shutdown. Native macOS Safari also
  waits for its requested language/theme effects.
- The installed-PWA probe reached semantic `Add to Home Screen`, but XCUITest activation produced no
  reliable confirmation or installed identity. Simulator VoiceOver could not provide speech,
  rotor, or gesture evidence. Both are documented capability blocks, not product passes/failures.
**Outcome:** Final robustness report 6/6 at
`.reports/ios-simulator/2026-08-12T19-20-05-175Z/`; post-change base matrix 16/16 at
`.reports/ios-simulator/2026-08-12T19-23-51-726Z/`; macOS Safari 6/6 at
`.reports/macos-safari/2026-08-12T19-26-58-249Z/`. `npm run check` passes 80 files / 638 tests;
Playwright 212/212, PWA 1/1, and performance 1/1 pass. Both Simulator profiles are Shutdown; no
preview or Appium listener remains.
**Insight:** Accessibility acceptance needs both correct semantic focus and visual-viewport
reachability. Native evidence also needs explicit readiness and overlay isolation; a passing DOM
assertion is insufficient when native browser UI can cover the candidate.
**Promoted to Lessons Learned:** Yes — repeated focus and native lifecycle races now have shared,
bounded rules. Installed-PWA and VoiceOver limitations remain iteration-specific until a reliable
automation capability exists.

---

### [2026-08-12] Complete P37 acceptance contract consolidation

**Context:** J1-J9 intent, EN/RO scope, and evidence classifications were repeated across the
normative release document, Android, Appium, SafariDriver, and Playwright without an executable
drift boundary.
**What happened:**
- Started with four failing contract tests, then added one small manifest owning only J1-J9
  IDs/titles, languages, and result classes. Kept every platform step, selector, fixture, protocol,
  and lifecycle in its existing adapter.
- Registered exact scope: Playwright and Android J1-J9; Appium J1/J5/J6/J8/J9; SafariDriver
  J5/J8/J9. Native report rows now include `acceptanceId`.
- Added stable Playwright anchors to existing tests rather than duplicating nine browser journeys.
  `npm run check-acceptance` now fails on unknown/duplicate IDs, incomplete full adapters, invalid
  result classes, missing test anchors, or drift in `release-quality-gates.md`.
- Split `AUTOMATED_PASS` from physical `PASS`, `SUPPORTING_PASS`, `NATIVE_SUPPORTING_PASS`, and
  `SIMULATOR_SUPPORTING_PASS`, removing an evidence-semantics ambiguity.
- A SafariDriver rerun exposed a missing postcondition after Start. Added explicit Arrival and Words
  readiness before continuing, with a red-first contract. No delays or generic retries were added.
- The first full Playwright run had two simultaneous Mobile Safari Explore-click timeouts; both
  affected files passed 6/6 serially, and the unchanged canonical two-worker gate then passed
  212/212. No product defect reproduced.
**Outcome:** `npm run check` passes 81 files / 642 tests and all build/copy/budget gates;
`check-acceptance` reports Playwright 9, Android 9, Appium 5, SafariDriver 3. Playwright passes
212/212. Native Safari passes 6/6 with J9/J5/J8 registration evidence at
`.reports/macos-safari/2026-08-12T19-56-39-428Z/`; Appium J1 passes at
`.reports/ios-simulator/2026-08-12T19-56-57-763Z/`. Both profiles are Shutdown and no owned server
remains.
**Insight:** Shared acceptance architecture should centralize vocabulary, not interaction. A small
validated manifest removes silent matrix drift while preserving platform-specific observability
and avoiding a test DSL.
**Promoted to Lessons Learned:** Yes — extends the existing one-owner documentation rule to
machine-readable acceptance metadata after four demonstrated consumers.

---

### [2026-08-13] Complete P38 Apple Simulator acceptance closure

**Context:** The project owner explicitly excluded physical iPhone acquisition/testing and selected
the existing iOS Simulator profiles as the Apple functional gate. Appium covered only five of the
nine canonical journeys.
**What happened:**
- Started with failing tests for a separate 36-row `acceptance` suite, complete J1-J9 adapter
  registration, strict CLI filtering, and explicit journey dispatch. Kept the 16-row smoke and
  six-row robustness suites unchanged.
- Added J2 Settings replay, J3 Affect placement, J4 Body Compass, and J7 browser history plus
  Journal deletion. Expanded J1 from first-frame focus evidence to all three introduction steps and
  completion. Every row retains exact assets, language, run token, geometry, focus, screenshot, and
  normalized result evidence.
- The first real run passed 32/36. All four failures shared one adapter defect: icon-only Settings
  and Close controls were queried by visible text instead of accessible name. After that fix, the
  compact SE exposed a second assertion defect: correct focus restoration scrolls the replay
  trigger into view and can move the Settings heading above the viewport. The gate now checks the
  returned trigger's focus and visibility without incorrectly requiring heading focus at the same
  time.
- Updated active release documentation: Simulator J1-J9 is the Apple functional gate; installed
  iOS PWA and VoiceOver speech/rotor/gesture behavior remain untested limitations, while physical
  iPhone testing is outside project scope rather than an impossible open gate.
**Outcome:** Final Appium acceptance report passes 36/36 at
`.reports/ios-simulator/2026-08-12T22-06-52-696Z/`. Final `npm run check` passes 81 files / 644
tests and all build/copy/budget gates; Playwright passes 212/212. No product defect was reproduced;
the failures were platform-adapter assertions. Both Simulator profiles are Shutdown and no owned
Appium or preview listener remains.
**Insight:** Native browser automation must locate icon-only controls through their accessible name.
Focus restoration and destination-heading focus are different contracts; asserting both
simultaneously can reject correct compact-screen behavior.
**Promoted to Lessons Learned:** Yes — both patterns recur across overlays and native adapters.

---

### [2026-08-13] Harden P39 Android physical preflight and lifecycle

**Context:** P39 requires genuine TalkBack and low-tier Android evidence, but the physical runner
created its evidence directory before checking the device, repeated environment reads, ignored
some ambiguous ADB states, and left `tcp:9222` forwarding behind after a run.
**What happened:**
- Started with failing pure contracts for strict CLI parsing, query-safe candidate URLs, exact
  single-device authorization, unlock state, TalkBack enabled/bound/touch-exploration state,
  external alphabetic keyboard detection, WebAPK availability, and mode-specific readiness.
- Added a side-effect-free `--preflight` path and package command. It reports capabilities without
  creating evidence, launching Chrome/WebAPK, or opening CDP.
- Reused the validated snapshot in reports with local Git head/dirty state. Moved evidence creation
  after preflight and enclosed CDP/browser ownership in `finally`; the runner now removes only its
  `tcp:9222` forward on success or failure. A pre-existing forward fails before ownership begins.
- Ran the real preflight on Pixel 6a / Android 17: one authorized unlocked device, WebAPK and
  external keyboard present, TalkBack disabled. Repeated browser J6/J8 in EN/RO; all four rows
  passed as `SUPPORTING_PASS`, with exact CDP/native foreground proof. No TalkBack pass was inferred.
**Outcome:** Focused Android contracts pass 14/14; final `npm run check` passes 82 files / 647 tests
and every acceptance/i18n/copy/build/budget gate. Physical reports are
`.reports/android-physical/2026-08-12T22-30-59-970Z-browser/` and
`.reports/android-physical/2026-08-12T22-31-20-439Z-browser/`; `adb forward --list` is empty after
each run. Full repository verification follows before commit.
**Insight:** Physical evidence starts at capability attribution. One immutable preflight snapshot
is simpler and more auditable than repeated ad hoc reads, and resource ownership needs cleanup in
the same control flow as execution.
**Promoted to Lessons Learned:** No — extends the existing hardware fail-fast rule; no new reusable
rule required.

---

### [2026-08-13] Add native TalkBack J6/J8 supporting evidence

**Context:** Human scrcpy/AOA calibration was ambiguous and caused unintended Chrome navigation.
The owner asked whether TalkBack speech and behavior could instead be verified autonomously.
**What happened:**
- Probed scrcpy playback and microphone recording. Playback produced valid PCM with accessibility
  earcons but excluded TalkBack speech; local Whisper found no speech in either capture path.
- Ran real TalkBack 17 on Pixel 6a / Android 17 without a host window. Used native Android Tab and
  Enter events, exact DOM/AX focus snapshots, TalkBack visible-speech screenshots, TTS synthesis
  and dispatch logs, and browser postconditions.
- J6 traversed heading to Retry and returned to Today. J8 traversed both support resources before
  acknowledgment and revealed Reflection. EN/RO passed 4/4. No TTS-not-ready errors occurred.
- Found a device/configuration limitation: Romanian UI retained `lang=ro` and Romanian AX names,
  but TalkBack dispatched the `eng-USA` voice. This is not attributed to product behavior without
  checking the device's TalkBack language settings.
- Restored TalkBack `null`, accessibility `0`, normal stay-awake policy, Chrome, logging properties,
  ADB forward/reverse mappings, and the local server. Worktree product code was unchanged.
**Outcome:** `NATIVE_TALKBACK_SUPPORTING_PASS`, 4/4, at
`.reports/android-physical/2026-08-12T22-59-46-804Z-native-talkback-j6-j8/`. Human gesture and
Romanian speech-quality sign-off remain open; no product defect was reproduced.
**Insight:** Screen-reader automation needs attributed signals, not an audio-file assumption.
**Promoted to Lessons Learned:** Yes — adds a reusable TalkBack evidence boundary.

---

### [2026-08-13] Complete automated browser TalkBack supporting matrix

**Context:** The Pixel remained available, but manual scrcpy focus/gesture work was error-prone.
Chrome controls and TalkBack speech appeared in English while the application was Romanian.
**What happened:**
- Started with pure failing contracts for complete J1-J9 registration, strict local-only CLI,
  TTS parsing/readiness, language attribution, and required row evidence.
- Added a dedicated local-production TalkBack runner. It owns server, ADB reverse/forward, exact
  Chrome target, TalkBack enable/restore, native key activation, screenshots, CDP/native trees,
  per-row TTS boundaries, reports, and teardown.
- Recorded app language, browser languages, Android locale, Chrome labels, TTS locale, and voice
  separately. Romanian app/AX output was correct; Android, Chrome, and TTS were `en-US`, assigning
  the pronunciation mismatch to device/browser/assistive configuration.
- Native J1 reproduced a product defect: the persistent Next button reclaimed focus after the next
  heading was synchronously focused. Deferred heading focus one animation frame and added unit plus
  Playwright keyboard regressions.
- The first complete run passed J1-J8 but J9 restarted TTS. Root cause was the runner's mid-row
  `uiautomator dump`, not product navigation. J9 now uses non-intrusive screenshot/CDP capture and
  defers native XML until the row ends.
**Outcome:** Pixel 6a / Android 17 / TalkBack 17 browser J1-J9 passes EN/RO, 18/18
`SUPPORTING_PASS`, with zero TTS-readiness errors at
`.reports/android-physical/2026-08-12T23-31-33-689Z-talkback-browser/`. Final `npm run check` passes
83 files / 653 tests and all lint, acceptance, i18n, copy, build, and budget gates. Overall report
classification now fails whenever any journey row fails. TalkBack,
accessibility, stay-awake, ADB mappings, page, and server were restored. Playwright passes 212/212;
the production PWA lifecycle passes 1/1 after rerunning outside the macOS Chromium sandbox. Human
gesture/spoken-order/pronunciation and installed-mode acceptance remain open.
**Insight:** Separate app localization from browser/device/TTS configuration, and keep native
hierarchy tooling outside an active TalkBack evidence window.
**Promoted to Lessons Learned:** Yes — instrumentation interference and native focus timing are
reusable physical-accessibility constraints.

---

### [2026-08-13] Expand TalkBack evidence across language, theme, and audio

**Context:** Browser TalkBack coverage was light-theme only and retained no direct audio/language
correlation. The owner requested EN/RO and light/dark coverage in all four combinations.
**What happened:**
- Added strict theme/audio CLI options and a 36-row J1-J9 matrix. Every row now asserts the applied
  document theme and retains theme-qualified screenshots, AX data, native hierarchy, logcat, focus,
  activation, TTS, and route evidence.
- Added a local-only audio diagnostic using scrcpy Android `output`, ffmpeg volume analysis, and a
  multilingual whisper.cpp model. Each language/theme checkpoint retains audio, transcript,
  dominant language, and exact TTS-dispatch voices; no evidence leaves the Mac.
- An initial complete run left EN/dark J7 in saving state for more than 15 seconds. Isolated J7,
  ordered EN/dark J1-J9, and the final complete matrix all passed; retained as an unconfirmed
  storage/lifecycle flake, not a product defect.
- Final exact-candidate run on Pixel 6a / Android 17 / TalkBack 17 passed 36/36 plus audio 4/4.
  English audio and voice aligned. Romanian UI/AX text was correct in light/dark, but the device's
  `en-US` TalkBack configuration dispatched English voices and dominated both Romanian audio
  checkpoints; Romanian pronunciation quality remains unclaimed.
**Outcome:** `SUPPORTING_PASS` at
`.reports/android-physical/2026-08-13T00-29-02-176Z-talkback-browser/` for clean SHA `0113b35`.
`npm run check` passes 83 files / 655 tests; Playwright passes 212/212; PWA passes 1/1 outside the
macOS Chromium sandbox. TalkBack, stay-awake, ADB mappings, page, and server state were restored.
**Insight:** Audio language detection and TTS voice dispatch answer different questions; retain both
and attribute mixed assistive-technology output to device configuration unless app language/AX
evidence also fails.
**Promoted to Lessons Learned:** Yes — replaces the earlier categorical audio-capture limitation.

---

### [2026-08-13] Re-audit remaining product work

**Context:** After broad mobile migration and platform automation, the owner requested a fresh
psychological, architecture, and UI/UX audit plus one prioritized implementation plan.
**What happened:**
- Reviewed every active core route plus Journal chain analysis and vocabulary practice against the
  repository psychologist, mobile UX, and architecture rubrics.
- Compared crisis behavior with the project psychological contract and authoritative WHO, SAMHSA,
  and NIMH guidance. Found that temporal label history increases current crisis prominence despite
  the stated no-risk-inference boundary.
- Traced one previously unconfirmed Android save stall to a permitted failure mode: an unbounded
  serialized write promise can block all later writes and retries indefinitely.
- Found first-run storage disclosure, per-summary Journal evidence, partial DBT claims, score-like
  granularity feedback, Romanian terminology, onboarding priming, and entry/Explore choice load as
  bounded follow-up work.
- Replaced the release-only remaining plan with ordered P41-P46 product, validation, and release
  phases. Explicitly rejected broad routing, state, datastore, design-system, telemetry, and test
  framework projects.
**Outcome:** Planning only; no product behavior changed. `npm run test:coverage` passes 83 files /
655 tests. Overall coverage is 76.07% statements and 74.43% branches; core screen and data coverage
is materially higher, so the plan keeps risk-based tests instead of adding a global percentage
target.
**Insight:** Psychological safety invariants need behavioral enforcement, and a small fail-fast
write boundary has more value than a broad architecture refactor.
**Promoted to Lessons Learned:** Yes — behavioral psychological-contract enforcement.

---

### [2026-08-13] Bound and recover stalled session persistence

**Context:** P41 followed an Android J7 run that remained in `Finishing...` for more than 15
seconds. Code inspection confirmed that one unresolved promise blocked every later write and Retry.
**What happened:**
- Started with failing coordinator contracts for timeout, degraded retry, ordered writes, ordinary
  rejection recovery, obsolete generations, and late settlement.
- Added one workflow-local write coordinator with an eight-second deadline and structural,
  transient diagnostics containing no emotion or journal content.
- Propagated `AbortSignal` through `useSessionHistory` to the IndexedDB transaction. A real pending
  transaction now aborts on timeout or workflow reset; adapters that ignore cancellation remain
  degraded until their underlying promise settles.
- Preserved base/detail ordering and stable session identity. Reset rotates the queue generation so
  obsolete work cannot block or update a later check-in.
- Added a controlled-clock Playwright regression that holds IndexedDB completion, proves timeout,
  prevents duplicate writes during degradation, releases the late operation, and retries
  successfully in WebKit and Chromium.
**Outcome:** `npm run check` passes 84 files / 664 tests; Playwright passes 214/214; the production
PWA lifecycle passes 1/1; the production performance proxy passes 1/1. The focused persistence
suite passes 16/16. Initial JavaScript gzip remains within budget at 144,864 bytes.
**Insight:** A deadline without transaction cancellation creates an unknown late-write outcome.
Cancellation, queue health, and workflow generation are one reliability contract.
**Promoted to Lessons Learned:** Yes — bounded async writes with cancellation and generation
isolation.

---

### [2026-08-13] Make safety current-session only and disclose local saving

**Context:** P42 addressed the highest-priority trust gaps: historical labels could silently raise
current crisis prominence, while first-run onboarding did not expose the existing default-on local
save preference. The same pass bounded terminology cleanup without changing product mechanics.
**What happened:**
- Started with failing contracts, then removed temporal crisis escalation, history input, temporal
  UI metadata, and its unused module. Current support tier and tier-4 acknowledgement now depend
  only on the current reflection.
- Reused the existing save preference in the final onboarding step, including replay mode and the
  default-on behavior. Extracted the duplicated switch into one shared `Toggle` component.
- Tightened bilingual copy around reflection, Affect Map axes, Plutchik's model-specific starting
  emotions, optional needs, and Google AI Mode. The Google query contract and `udm=50` behavior did
  not change.
- Added a 320x568 EN/RO x light/dark onboarding Playwright matrix in WebKit and Chromium. It exposed
  a Romanian final-action overflow; compact-height spacing and shorter copy fixed all eight cases.
- Replaced stale remaining-work documentation with future-only P43-P46 phases and updated the
  architecture and psychological contracts to match current-session safety behavior.
**Outcome:** `npm run check` passes 83 files / 653 tests. Playwright passes 222/222 across Mobile
Safari and Mobile Chrome. The production PWA lifecycle passes 1/1 and the production performance
proxy passes 1/1 after correcting one stale CTA selector. Bundle and runtime performance budgets
remain within their configured limits.
**Insight:** Local-only persistence is still a meaningful first-run consequence. Bilingual consent
controls need compact-height coverage, and psychological safety claims must be enforced at the
data boundary rather than left to explanatory copy.
**Promoted to Lessons Learned:** No new entry; the active behavioral-contract and compact mobile
layout lessons already cover these findings. The obsolete temporal-escalation lesson was archived.

---

### [2026-08-13] Simplify Journal evidence and reflection exercises

**Context:** P43 addressed three remaining trust costs: one global Journal threshold let unrelated
entries unlock summaries, the journal exercise forced seven fields while implying a partial DBT
protocol, and vocabulary practice converted uncertainty into a completion total.
**What happened:**
- Started with 14 failing behavior tests. Replaced the global Journal gate with one pure policy
  containing metric-local three-entry thresholds for chosen/confirmed vocabulary, current-week
  valence observations, and somatic entries with selected regions.
- Replaced the seven-step journal worksheet with one four-part form: situation is required;
  noticed experience, response, and outcome or possible support are optional. New records use a
  version-2 discriminated shape; old seven-field records remain readable and export unchanged.
- Raised the user-data export envelope to schema version 3, preserving both record variants. Added
  a portaled, focus-trapped confirmation for deleting journal exercises, including failure recovery.
- Removed clear/unsure totals and dormant score/DBT/history copy in English and Romanian while
  retaining immediate descriptive distinctions and an equal `not sure` path.
- Added a 320x568 EN/RO x light/dark WebKit/Chromium matrix covering save, reload, deletion focus,
  compact layout, and score-free completion, plus a 200% compact Romanian reflow case. Early test
  failures corrected assumptions about reload returning to Today and the exact Romanian tab label.
**Outcome:** `npm run check` passes 83 files / 658 tests. Playwright passes 232/232 across Mobile
Safari and Mobile Chrome. The production PWA lifecycle and performance proxy each pass 1/1.
Initial JavaScript gzip is 143,596 bytes, entry JavaScript gzip is 42,955 bytes, and production
assets total 886,336 bytes, all within budget.
**Insight:** A shared minimum is not a valid evidence policy when summaries consume different data.
Metric-local eligibility prevents unrelated observations from manufacturing apparent patterns.
Versioned union reads preserve local records more simply and safely than an eager datastore rewrite.
**Promoted to Lessons Learned:** Yes — expanded the longitudinal UI lesson to require metric-local
evidence and reject global-gate contamination.

---

### [2026-08-13] Make Affect placement direct and clarify Explore choices

**Context:** P44 addressed an avoidable route-choice step before the primary Affect Map journey and
equal visual weight between naming methods and learning activities in Explore.
**What happened:**
- Started with failing Today callback and Explore grouping contracts. Split the Today entry into a
  direct Place the Feeling primary action and a Help me choose secondary action that retains the
  existing Arrival guide.
- Reused the typed `startRoute('affect')` workflow boundary; no router, state service, or duplicate
  route registry was added. Grouped the existing Explore entries into Notice and name and Compare
  and learn presentation sections, with Affect first.
- Revised bilingual task copy and added semantic regions. Added EN/RO x light/dark route, focus,
  history, grouping, and overflow coverage in WebKit and Chromium, plus four compact mobile sizes.
- Full verification exposed two stale Today copy assertions and a performance proxy that still
  entered every route through Arrival. Updated the benchmark so Affect measures the new direct path
  while Body and Words retain the guided path.
**Outcome:** `npm run check` passes 84 files / 663 tests. Playwright passes 248/248 across Mobile
Safari and Mobile Chrome. PWA lifecycle and performance proxy each pass 1/1. Initial JavaScript
gzip is 143,815 bytes, entry JavaScript gzip is 43,174 bytes, and production assets total 887,550
bytes, all within budget.
**Insight:** Primary-entry changes must update not only journey selectors but also performance
measurement paths; otherwise the benchmark silently measures obsolete information architecture.
**Promoted to Lessons Learned:** No — covered by documentation/source verification and behavioral
contract guidance.

---

### [2026-08-13] Preflight moderated comprehension validation

**Context:** P45 needed one auditable bilingual protocol before participant sessions, plus an
expert cognitive walkthrough that did not misrepresent automation as human evidence.
**What happened:**
- Replaced the narrower Word Ladder observation guide with one six-task protocol covering entry
  choice, intermediary completion, result rejection, local-save and Google teach-back, minimal
  Journal entry, and uncertainty during vocabulary practice.
- Defined participant mix, synthetic task cards, neutral moderation, privacy limits, observation
  fields, aggregate-only repository evidence, and explicit pass/correction thresholds.
- Started from failing copy contracts. Replaced the loaded "all fit" uncertainty explanation with
  the reason-neutral Not sure yet / Nu știu încă choice and neutral continuation feedback.
- Added compact EN/RO x light/dark browser assertions for feedback and action discoverability. The
  first 320x568 run found Continue completely below the viewport; a route-local sticky action fixed
  the defect without introducing a shared layout abstraction.
**Outcome:** Expert preflight complete. Participant evidence remains deliberately open.
`npm run check` passes 84 files / 664 tests. Playwright passes 248/248 across Mobile Safari and
Mobile Chrome, including the eight-scenario EN/RO x light/dark uncertainty matrix. The production
PWA lifecycle and performance proxy each pass 1/1. Initial JavaScript gzip is 143,754 bytes, entry
JavaScript gzip is 43,113 bytes, and production assets total 887,658 bytes, all within budget.
**Insight:** An uncertainty option must not prescribe why someone is uncertain. Automation that can
scroll to click a control can still hide a first-viewport discoverability defect, so critical
compact actions need explicit viewport assertions.
**Promoted to Lessons Learned:** No new entry; existing non-directive language and viewport
visibility lessons already cover both findings.

---

### [2026-08-13] Frame rejected results as rejected suggestions

**Context:** Three GPT-5.6 Luna max synthetic walkthroughs attempted the P45 protocol. Two stopped
in onboarding because of browser tooling; one unfamiliar-English run was partial, bypassed the T2
Word Ladder intermediary, and stopped T6 after step two. Psychologist, mobile UX, and architecture
reviews treated these as preflight only and validated source behavior independently.
**What happened:**
- Marked P45 human validation deferred rather than converting synthetic work into participant
  evidence. Retained the six-person protocol for a future round and documented the release-waiver
  boundary.
- Started with failing pure, component, bilingual-copy, and rendered-browser contracts. Confirmed
  that rejection correctly excluded patterns and inferred detail, while the CTA promised no label
  and history still rendered a bare emotion heading.
- Kept the original result and schema as local provenance. Added one presentation formatter so
  Today and Journal render `Suggested result: anxiety` / `Rezultat sugerat: anxietate`; saved detail
  explicitly labels the value as a suggested result that did not fit.
- Revised the mismatch explanation and CTA to say the user is not confirming the suggestion.
  Preserved the three-result display limit, export, persistence, crisis, and analytics behavior.
- Added a compact EN/RO x light/dark matrix across Mobile Safari and Mobile Chrome. Manual rendered
  inspection at 320x568 RO dark confirmed complete wrapping and the post-finish history label.
**Outcome:** `npm run check` passes 84 files / 668 tests. The complete Playwright run passed 255/256;
one existing Mobile Safari Word Ladder case timed out during `page.goto` and passed immediately in
an isolated rerun, yielding 256 behavior passes. PWA lifecycle and performance proxy pass 1/1.
Initial JavaScript gzip is 143,853 bytes, entry JavaScript gzip is 43,212 bytes, and production
assets total 888,004 bytes, all within budget.
**Insight:** Correct analytics are insufficient when presentation contradicts explicit rejection.
Provenance can remain locally useful only when every summary surface marks it as an unconfirmed
suggestion rather than a user-owned label.
**Promoted to Lessons Learned:** Yes — expanded the existing model-output history boundary.

---

### [2026-08-13] Make saved Journal exercises immediately discoverable

**Context:** P48 corrected a deterministic mismatch: saving an Unpack a moment exercise said it was
in the Journal, but the Journal exposed it only after reopening that same exercise screen.
**What happened:**
- Started with a failing Journal component contract. Passed the existing `chainEntries` and
  `chainLoading` state through `App` without merging repositories, schemas, or export shapes.
- Extracted the factual legacy/current preview policy once it gained a second consumer. Journal now
  selects the newest timestamp without mutating input and shows its situation, timestamp, and one
  accessible Open journal exercises action.
- Kept Unpack a moment as the empty action. When exercises exist but emotion reflections do not,
  the empty copy distinguishes the two record types.
- Added a 320x568 EN/RO x light/dark WebKit/Chromium journey covering save, Done, immediate
  rediscovery, reload persistence, route opening, focus-safe deletion cancellation, and overflow.
  The first run showed the action below the viewport; moving saved exercises before empty emotion
  history made the promised continuation visible without scrolling.
**Outcome:** `npm run check` passes 84 files / 670 tests. Full Playwright passes 256/256. PWA
lifecycle and performance proxy pass 1/1. Initial JavaScript gzip is 143,976 bytes, entry JavaScript
gzip is 43,335 bytes, and production assets total 889,542 bytes, all within budget.
**Insight:** A visible section heading does not make its action discoverable. After saving, the
continuation for that saved object must precede unrelated empty-state content on compact screens.
**Promoted to Lessons Learned:** No — the existing viewport-visibility lesson already covers the
general rule.

---

### [2026-08-13] Freeze and verify the P46 release candidate

**Context:** P46 required one deployed product candidate, complete repeatable gates, native evidence
from available Mac/Simulator/Pixel tooling, and explicit dispositions for unavailable human gates.
**What happened:**
- `npm ci` found transitive `nanoid@3.3.16` advisory GHSA-2v37-7h3g-55p8. Updated only the lockfile
  to `3.3.18`; clean reinstall and audit report zero vulnerabilities.
- GitHub Mobile Safari reproduced a compact Quick defect: the explicit commitment mounted below the
  fixed navigation. Added a failing focus/scroll contract, then nearest scrolling that preserves
  chip focus and does not submit automatically.
- Full local gates passed: 84 files / 672 tests, Playwright 256/256, PWA 1/1, performance 1/1.
  Deployment workflow `31703694847` passed after the prior red run `31699675891`.
- iOS Simulator passed base 16/16, J1-J9 36/36, and robustness 6/6 on both profiles. Native Safari
  was classified BLOCKED after SafariDriver click did nothing while diagnostic script activation
  produced the correct state; no app failure reproduced.
- Android browser and installed WebAPK passed J1-J9 EN/RO, 18/18 each. Pixel 6a three-run medians
  passed every mid-tier target: 1,485 ms startup, 231.6 ms worst first route, 39.6 ms warm return,
  and 0 ms median longest task (52 ms worst observed).
- All three native adapters exposed stale copy selectors. Replaced mutable save/AI checks with
  semantic state where available, synchronized onboarding focus, and retained platform-local flows.
  Human TalkBack, Romanian pronunciation, distinct low-tier hardware, and P45 participants remain
  explicit deferrals rather than inferred passes.
**Outcome:** Product SHA `61f8743` is frozen and deployed with no unresolved product blocker.
Recommendation is conditional release with documented evidence waivers. Initial JavaScript gzip is
144,022 bytes, entry JavaScript gzip 43,381 bytes, and production assets 889,661 bytes.
**Insight:** A native adapter that follows mutable copy can fail every route without finding a
product defect. Shared semantic hooks are justified after the same drift appears on three platforms.
**Promoted to Lessons Learned:** Yes — added the stable native acceptance hook rule.

---

### [2026-08-13] Stabilize native acceptance hooks

**Context:** P46 found the same translated-copy and presentation-class selector drift in Android,
iOS, and macOS adapters. P50 required one narrow contract without a workflow DSL or shared device
framework.
**What happened:**
- Started with failing product and static adapter contracts. Added six semantic hooks for guided
  entry, onboarding dialog/heading/progress, save status, and external AI handoff.
- Exported one frozen hook/selector map from `scripts/acceptance/`. Migrated four native adapters;
  retained accessible-name selection in TalkBack where spoken naming is the behavior under test.
- A back-to-back iOS run exposed a `simctl boot` state race. Extracted and unit-tested an idempotent
  boot boundary: already-booted and lost-race states proceed, while genuine boot failure stays fatal.
- Full browser coverage passed 256/256. PWA passed 1/1 after rerunning outside the macOS process
  sandbox. iOS Simulator passed Quick, onboarding focus, and Romanian guided Word Ladder, 3/3.
  Pixel 6a Android 17 passed J1/J5/J9 in EN/RO, 6/6. Native Safari remained BLOCKED at the known
  driver-click transport; diagnostic script activation reproduced correct product behavior.
**Outcome:** `npm run check` passes 85 files / 676 tests before the final documentation-only diff.
No copy, safety, persistence, visual, or interaction behavior changed. P50 is complete; P52 is a
bounded SafariDriver capability probe recommendation.
**Insight:** Stable product hooks remove application drift, but native transport capability is a
separate precondition. Probe that precondition once and classify it before running product rows.
**Promoted to Lessons Learned:** No — the existing native-hook and hardware fail-fast lessons cover
the reusable boundaries.

---

### [2026-08-13] Fail fast on inert native Safari activation

**Context:** Native Safari repeatedly failed its first product click, while a script click proved
the same product state transition. P52 needed to distinguish transport capability from application
behavior before running any product journey.
**What happened:**
- Started with six failing harness contracts for a disposable seed page, native pass, transport
  block, seed/session failure, matrix short-circuiting, and post-probe product failure.
- Added one seed-page button with synchronous `idle` to `activated` state. SafariDriver probes it
  once after session creation. Script activation runs only after inert native activation and can
  produce `BLOCKED`, never a pass.
- Removed the old script-click fallback from Quick diagnostics. Once the capability probe passes,
  any product journey failure is `FAIL` with DOM diagnostics.
- Safari 26.6 reproduced the transport block directly: native state remained idle, script state
  became activated, result was `BLOCKED`, and journeys remained empty.
**Outcome:** `npm run check` passes 85 files / 682 tests. Playwright passes 256/256; PWA lifecycle
and performance pass 1/1. No production asset, user behavior, copy, safety, or persistence code
changed.
**Insight:** A platform adapter must establish input-transport capability on a disposable surface
before interpreting an application interaction failure. Diagnostic bypasses can validate the
fixture, never the product journey.
**Promoted to Lessons Learned:** No — existing fail-fast hardware and native-browser readiness
lessons already cover the reusable rule.

---

### [2026-08-14] Complete bounded human TalkBack review

**Context:** P51 retained open human gesture, spoken-order, Romanian pronunciation, installed-mode,
and unavailable low-tier Android evidence after the automated TalkBack matrix.
**What happened:**
- Added a deterministic checkpoint preparer and strict CLI contract for bounded owner-operated
  onboarding, Word Ladder intermediary, tier-4 safety, and installed standalone checks.
- On Pixel 6a / Android 17 / TalkBack 17, physical one-finger swipe and double-tap passed English
  onboarding, English/Romanian intermediary selection, English/Romanian support-first safety order,
  and English installed standalone behavior, 6/6.
- Romanian app content dispatched the installed `ro-RO` voice while TalkBack's configured role and
  action instructions used `en-US`. The owner found Romanian speech understandable. Persistent
  local-privacy context could be announced during route replacement; target heading focus and
  content order remained correct, so no product defect reproduced.
- Retained a `BOUNDED_PASS` report and updated the active plan without converting bounded evidence
  into a complete human J1-J9 or low-tier claim.
**Outcome:** `npm run check` passes 86 files / 684 tests; Playwright passes 256/256; PWA and
performance pass 1/1. Product assets, copy, safety, persistence, and interaction behavior are
unchanged. P51 is complete for available hardware; distinct low-tier Android and P45 participants
remain external dependencies.
**Insight:** Deterministic setup can reduce human AT review to a few meaningful gestures, but the
human result must remain separately classified from setup automation and broader matrix coverage.
**Promoted to Lessons Learned:** No — existing TalkBack attribution and supporting-evidence lessons
already cover the reusable boundary.

---

### [2026-08-14] Publish the v0.1.0 release boundary

**Context:** The migration, release candidate, and available native evidence were complete, but the
repository had no tag or GitHub Release and the active plan still read as an implementation queue.
**What happened:**
- Replaced the completed phase sequence with one short maintenance plan: evidence-backed product
  triggers, deferred external evidence, closed speculative copy areas, and explicit architecture
  constraints.
- Added durable `v0.1.0` release notes covering shipped behavior, privacy, verification classes,
  and accepted low-tier, participant, TalkBack, SafariDriver, and physical-iPhone limitations.
- Updated the evidence ledger to the latest successful Pages and CodeQL workflows and linked the
  release from the README. Product code, package version, assets, copy, safety, and persistence were
  unchanged.
- Compared every index-referenced deployed asset with the local production build by SHA-256. All
  four matched. The public manifest and service worker returned 200; a fresh 393x742 Chromium
  session rendered Today and became controlled by the `/emotid/` service worker after reload.
**Outcome:** `npm run check` passes 86 files / 684 tests. Playwright passes 256/256; production PWA
and performance gates pass 1/1. The release closure is ready for an annotated `v0.1.0` tag and
GitHub Release at the documentation commit.
**Insight:** Release closure should turn a completed migration queue into a maintenance contract,
not preserve completed phases as apparent future work.
**Promoted to Lessons Learned:** No — the existing one-owner release-documentation lesson covers
the reusable rule.

---

### [2026-08-14] Align the Romanian voice with private self-reflection

**Context:** Romanian product copy addressed the user with polite plural forms, making an intimate
self-reflection experience sound institutional and socially distant.
**What happened:**
- Migrated all Romanian user address to informal singular across onboarding, Today, entry routes,
  generated synthesis, reflection, Journal, settings, privacy, support, and deterministic crisis
  guidance. English meaning and application behavior remain unchanged.
- Added a product-voice contract that scans static translations and every generated Romanian
  synthesis family for formal pronouns, auxiliaries, and imperatives.
- Updated unit, Playwright, Android, iOS Simulator, and macOS Safari acceptance expectations so
  accessible-name and spoken-language checks follow the released copy.
**Outcome:** `npm run check` passes 86 files / 685 tests. Playwright passes 256/256 across Mobile
Safari and Mobile Chrome, including Romanian light/dark, compact reflow, safety, and Journal flows.
**Insight:** Grammatical register is part of psychological tone and accessibility behavior, not
translation polish; one inconsistent generated or safety message can break the perceived voice.
**Promoted to Lessons Learned:** Yes — added the Romanian informal-singular product voice contract.

---

### [2026-08-14] Publish the v0.1.1 Romanian voice patch

**Context:** The informal-singular Romanian migration was deployed after `v0.1.0` and needed a
bounded patch release plus one live tone and presentation review.
**What happened:**
- Reviewed live Romanian onboarding, Today, guided arrival, Reflection, settings, privacy, and
  light/dark presentation. The voice was consistent and psychologically appropriate.
- The visual pass found `Luminos` and `Întunecat` touching their segment edges. Added a focused
  Settings modifier with stable desktop width and responsive mobile behavior.
- Started with a failing browser geometry contract, then verified text containment, at least 8px
  inline breathing room, and non-overlapping segments at 320px and 1280px in both browser engines.
- Bumped package metadata to `0.1.1`, added patch release notes, and updated the current-release and
  maintenance references. Safety, persistence, privacy, emotion models, and AI handoff behavior
  remain unchanged.
**Outcome:** `npm run check` passes 86 files / 685 tests. Playwright passes 258/258; production PWA
and performance probes pass 1/1.
**Insight:** Translation review must include intrinsic control geometry; text can remain technically
contained while touching an adjacent segment closely enough to look overlapped.
**Promoted to Lessons Learned:** No — the existing measurement-backed visual validation lesson
already covers the reusable rule.

---

### [2026-08-14] Correct compact theme spacing for the v0.1.2 release

**Context:** The first `v0.1.1` Pages run exposed a deterministic cross-platform failure in the new
Romanian appearance-label geometry contract.
**What happened:**
- CI measured only about 6.86px after the desktop appearance label in both Linux browser engines.
  The centered text was constrained by the control's total width, so increasing button padding did
  not affect its rendered inset.
- An initial corrective commit changed that ineffective padding and exact-sha CI remained red.
  Downloading its Playwright screenshot exposed the 1280px state and corrected the diagnosis.
- Increased the appearance control's minimum width from 192px to 216px and added viewport-aware
  assertion diagnostics. Kept the 8px rendered-geometry requirement unchanged across 320px and
  1280px viewports rather than weakening the test.
- Preserved the published `v0.1.1` tag and prepared an immutable `v0.1.2` corrective release.
**Outcome:** `npm run check` passes 86 files / 685 tests. CI-mode focused geometry passes 2/2;
Playwright passes 258/258; production PWA and performance probes pass 1/1.
**Insight:** A broad compact-layout override can silently defeat a component-specific spacing
contract; validate computed geometry under the CI font stack before publishing a release tag.
**Promoted to Lessons Learned:** No — existing cascade and measurement-backed validation guidance
covers the root issue.

---

### [2026-08-14] Add a post-deployment Pages smoke gate

**Context:** The release workflow verified its production artifact before deployment but did not
exercise the public URL, CDN-served assets, or deployed service-worker boundary afterward.
**What happened:**
- Added one isolated Chromium smoke contract with local-preview and explicit deployed-URL modes. It
  cache-busts by revision, seeds no personal content, opens Today and lazy Settings, verifies every
  index and manifest resource, and rejects browser errors, failed same-origin responses, and any
  unexpected outbound request.
- Proved the contract fails against an unreachable target. Its first local production run exposed
  that `navigator.serviceWorker.ready` may resolve while the worker is still `activating`; added an
  explicit activation wait, then required page control after reload.
- Exposed the Pages URL as a deployment-job output and added a dependent smoke job for `main` and
  manual deployments. The job installs Chromium only and retains a dedicated HTML report,
  screenshot, and trace on failure; pull requests retain the existing local-production matrix.
- Documented the published-boundary gate without treating it as a replacement for offline/update,
  native-device, performance, or participant evidence.
**Outcome:** Clean `npm ci` reports zero vulnerabilities. `npm run check` passes 86 files / 685
tests; Playwright passes 258/258; PWA and performance probes pass 1/1. The new smoke contract fails
closed against an invalid URL and passes 1/1 against both fresh local production and public
`v0.1.2`, with no outbound requests.
**Insight:** Worker readiness, worker activation, and page control are distinct deployment states;
the public edge needs its own small gate after the deployment action completes.
**Promoted to Lessons Learned:** Yes — added the post-deployment PWA activation/control contract.

---

### [2026-08-14] Complete P54 release evidence and CI feedback closure

**Context:** The maintenance plan and README named `v0.1.2`, but the active physical-evidence ledger
still presented the older `v0.1.0` freeze, test counts, and workflows as current. Two deterministic
release failures had also taken the full serial browser matrix to report.
**What happened:**
- Reframed the ledger around the immutable `v0.1.2` product tag at `93c804e` and the recorded
  post-release verification/deployment checkpoint at `a082c38`. Updated automated counts and exact
  workflow evidence without relabeling older hardware rows.
- Renamed physical and performance matrices as retained evidence and marked Simulator, Android,
  TalkBack, Safari, and timing rows with their actual pre-`v0.1.2` scope. Current automated passes
  and retained native evidence are now separate claims.
- Added CI-only `maxFailures: 1` to the primary Playwright config. A controlled four-test failure
  exhausted two retries, stopped after one final failure, and left three tests unrun. Local runs
  remain unlimited; the successful CI-mode matrix still ran 258/258.
- Documented the red-run diagnostic tradeoff in the quality gate and maintenance plan. Historical
  release notes, defect rows, and iteration records remain unchanged.
**Outcome:** `npm run check` passes 86 files / 685 tests. CI-mode Playwright passes 258/258; PWA,
performance, and local deployed-boundary probes pass 1/1. No product asset, copy, safety,
persistence, privacy, or interaction behavior changed.
**Insight:** Current automated evidence and retained native evidence need explicit candidate
identities; otherwise a truthful historical pass becomes a misleading current-release claim.
**Promoted to Lessons Learned:** No — the existing one-owner release-documentation lesson already
covers this recurrence.

### [2026-08-18] Independent expert audit and corrective backlog

**Context:** Requested UI/UX, psychological, and architecture audits using three `gpt-5.6-luna`
subagents at maximum reasoning, followed by independent verification of every proposed finding.
**What happened:**
- Reproduced the mobile product in EN/RO, light/dark, at 320px and 393px. Confirmed Privacy switch
  clipping/wrapping, Affect and Plutchik completion actions outside the first viewport, Affect
  origin false precision, absent SVG-dot focus, and 15 selected-chip colors below 4.5:1 contrast.
- Traced multi-parent Word Ladder results to `parents[0]`, chain-load errors to an empty-state
  fallback, and delete-all to stores being cleared without first quiescing the check-in writer.
- Confirmed body inference provenance is flattened in Reflection, crisis save feedback is hidden,
  persisted records lack runtime decoding, safety contacts are duplicated, and CI omits acceptance,
  untranslated-copy, and psychological-copy policy checks.
- Rejected or deferred unsupported proposals: no new backend/router/store/design system, no change
  to Google AI query semantics, no fourth fit answer without participant evidence, and no claimed
  screen-reader defect without native evidence.
- Replaced the stale no-known-defect maintenance status with one bounded P0-P3 corrective sequence.
**Verification:** `npm run test:coverage` passed 86 files / 685 tests; focused mobile layout passed
40/40; specialist runs also passed lint, type-check, copy/i18n/acceptance checks, Mobile Chrome,
Mobile Safari, PWA, and performance budgets. Initial JavaScript is 143,999 / 150,000 gzip bytes.
**Outcome:** No production behavior changed. The next releasable slice is privacy/data-erasure
integrity, followed by core Affect/Plutchik completion accessibility.
**Insight:** Expert review becomes actionable only after each claim is classified as reproduced
defect, source-proven defect, bounded risk, or unvalidated product hypothesis.
**Promoted to Lessons Learned:** Yes — actual interaction paths must own multi-parent provenance.

### [2026-08-18] Complete the P0-P3 corrective pass

**Context:** The independent audit produced a verified, bounded sequence covering privacy races,
core-route visibility, provenance, persistence trust, policy gates, and small maintenance debt.
**What happened:**
- Made delete-all exclusive: new writes pause, obsolete work is aborted and physically drained,
  both stores clear, workflow state resets, and preferences return to defaults. Rebuilt Privacy rows
  as stable label/switch grids with compact bilingual geometry tests.
- Corrected Affect origin language, SVG keyboard focus, dynamic chip contrast, and completion
  reveal. Applied the same reveal boundary to Plutchik. Preserved the actual Word Ladder traversal
  for multi-parent results and gave branch, leaf, completion, and removal actions explicit names.
- Kept the Google AI Mode URL/query contract unchanged while requiring explicit result fit before
  handoff. Exposed qualitative body-match strength, save feedback after crisis resources, and a
  separate journal-exercise load error. Added fail-fast runtime decoders and one crisis-resource
  URL source.
- Consolidated policy checks in CI, repaired contributor/security/architecture docs, removed the
  unused model bridge, and corrected the missing semantic color token.
- The first browser run caught stale action-name helpers in crisis and Romanian paths. Replaced the
  fourth repeated selector strategy with one visible-option helper while keeping dedicated
  accessible-name assertions. A later launch-only failure was macOS sandbox process denial; the
  unrestricted single-worker rerun separated environment failure from product behavior.
**Verification:** `npm run check` passed 88 files / 695 tests, policy audits, production build, and
asset budgets. Focused Chromium/WebKit paths passed 56/56; the full matrix passed 274/274. PWA
offline/update, local deployed smoke, and production mobile performance each passed 1/1. Initial
JavaScript is 145,022 / 150,000 gzip bytes; production assets are 895,465 / 960,000 bytes.
**Outcome:** P0-P3 are complete. No backend, telemetry, router/state migration, AI-query change, or
unsupported psychological feature was added. Next work is exact-commit corrective release closure.
**Insight:** Logical cancellation is insufficient for erasure; deletion must wait for physical
persistence settlement. Shared test helpers should select visible domain options, while separate
tests own exact assistive action-name contracts.
**Promoted to Lessons Learned:** Yes — destructive storage operations must quiesce physical writes.

### [2026-08-18] Close the v0.1.3 corrective release

**Context:** P0-P3 were green and deployed on `fb28bf3`, but package metadata and the public release
identity still named `v0.1.2`.
**What happened:**
- Bumped package and lockfile metadata together, added one bounded release note, and advanced the
  README, maintenance plan, and candidate-bound evidence owner without rewriting historical rows.
- Kept the external evidence waivers explicit and retained every native/physical result under its
  actual older candidate.
- Defined the next automated-only slice as one static release-identity consistency check rather
  than another release framework or product refactor.
**Verification:** The release commit passed `npm run check`, the complete Chromium/WebKit matrix,
PWA lifecycle, production performance, Pages deployment, public deployed smoke, and CodeQL before
the immutable `v0.1.3` tag and GitHub release were created.
**Outcome:** `v0.1.3` is the released identity for the August corrective pass. No product behavior
changed in the release-only commit.
**Insight:** Release facts already have enough owners; the next improvement is a read-only
consistency gate across them, not another manifest.
**Promoted to Lessons Learned:** No — the existing one-owner release-documentation lesson covers
this release.

### [2026-08-18] Enforce release identity consistency and publish v0.1.4

**Context:** `v0.1.3` required coordinated manual edits across package metadata, README, release
notes, and the active maintenance plan. Each file was correct, but no deterministic gate prevented
future partial updates.
**What happened:**
- Began with failing Node fixtures, then added one pure validator and a thin repository-reading CLI.
- Enforced package/lockfile versions, the README release URL, numeric latest-note identity/title,
  and the maintenance-plan release-scope link through `check:policy`.
- Kept live GitHub tags/releases outside candidate validation because they do not exist before the
  candidate passes and is published.
- Advanced the release owners and candidate evidence ledger together without relabeling older
  native, physical, assistive-technology, or participant evidence.
- Diagnosed a Mac-local long-lived WebKit blank-navigation timeout as browser transport: the exact
  case passed 3/3 alone, the CI retry recovered, and all 137 WebKit checks passed first-attempt
  across three fresh-browser shards. No product assertion failed.
**Verification:** Eight drift fixtures, the live repository check, clean install/audit, `npm run
check`, all 137 Chromium and 137 WebKit checks, PWA lifecycle, production performance, Pages
deployment, public smoke, and CodeQL passed before the immutable `v0.1.4` tag and GitHub release
were created.
**Outcome:** Release identity drift now fails locally and in CI with structured diagnostics. The
application bundle, user behavior, Google handoff, safety semantics, and evidence waivers are
unchanged.
**Insight:** Candidate-time consistency should validate existing release owners without querying
post-candidate publishing systems or adding another manifest.
**Promoted to Lessons Learned:** No — the existing one-owner release-documentation lesson already
covers the architectural boundary.

### [2026-08-18] Correct Romanian spelling across model-owned copy

**Context:** The Plutchik compassion result displayed `compașiune`, while the controlled need label
already used the standard Romanian `compasiune`. Existing translation parity and copy-policy gates
did not detect spelling defects in model-owned Romanian fields.
**What happened:**
- Audited every Romanian translation and model JSON value with the Romanian CSpell dictionary,
  then manually reviewed its remaining proper-name, placeholder, borrowed-word, and valid
  inflection flags.
- Corrected the compassion label and 22 legacy Body Compass fields with missing diacritics or
  malformed spellings, including `încleștare` and `împământare`.
- Centralized the assembled Romanian product-copy inventory in the existing language-quality test,
  pinned `compasiune` exactly, and rejected the confirmed malformed forms across translations,
  generated synthesis, catalog copy, model metadata, body-region data, and somatic display labels.
- Changed the existing Romanian Plutchik browser journey to render the reported compassion result
  and assert both the correct spelling and absence of the malformed form.
**Verification:** The post-fix dictionary audit contains no confirmed typo. `npm run check` passes
88 files / 696 tests, all policy gates, production build, and performance budgets. The focused
Romanian Plutchik regression passes in Mobile Chrome and Mobile Safari.
**Outcome:** Both user-facing Romanian occurrences now use `compasiune`; internal English
`compassion` IDs remain unchanged. No application behavior, English copy, or psychological/safety
semantics changed.
**Insight:** Translation parity is not a spelling inventory when localized copy also lives in model
data.
**Promoted to Lessons Learned:** Yes — model-owned localized copy must share the spelling gate.

### [2026-08-18] Publish v0.1.5 Romanian copy maintenance

**Context:** The spelling correction was committed, deployed, and green on `b3669bb`, while the
public release identity still named `v0.1.4`.
**What happened:**
- Advanced package and lockfile metadata, README, maintenance-plan scope, release notes, and the
  candidate-bound evidence ledger to `v0.1.5`.
- Scoped the patch release to Romanian spelling and its deterministic unit/browser guards; retained
  older native, physical, assistive-technology, participant, and low-tier evidence under the
  candidates that produced it.
- Kept the existing external evidence waivers explicit and added no product behavior, dependency,
  release framework, backend, telemetry, or external network behavior.
**Verification:** Release consistency, `npm run check`, the complete Mobile Safari and Mobile
Chrome matrix, production PWA lifecycle, mobile performance, Pages deployment, public smoke, and
CodeQL passed before the immutable `v0.1.5` tag and GitHub release were created.
**Outcome:** `v0.1.5` is the released identity for the Romanian copy correction. Internal emotion
IDs, English copy, psychological behavior, safety semantics, and Google handoff behavior remain
unchanged.
**Insight:** No new reusable process insight; the existing release-owner and evidence-retention
rules handled the patch without another abstraction.
**Promoted to Lessons Learned:** No.

### [2026-08-19] Fix uppercase-induced TalkBack spelling

**Context:** Exact `v0.1.5` physical testing became available again on the Pixel 6a. The full
automated TalkBack matrix passed, while owner swipe exploration heard the Reflection eyebrow as
individual characters and Romanian controls through the device's English voice profile.
**What happened:**
- Ran J1-J9 in EN/RO and light/dark against the clean `v0.1.5` local production build: 36/36
  `SUPPORTING_PASS`, with bound TalkBack, touch exploration, native activation, TTS dispatch, and
  route postconditions.
- Reproduced that `.screen-eyebrow` transformed sentence-case DOM text to uppercase; removing the
  transform in the live Pixel page changed `O posibilitate, nu un verdict` from character spelling
  to normal speech.
- Removed only that visual transform and added a bilingual browser regression for exact copy and
  computed sentence case.
- Separated the remaining voice behavior from the product fix: Android, Chrome, and TalkBack were
  `en-US`; Romanian visible/AX content and `html lang="ro"` were correct; explicit control-level
  `lang="ro"` did not change the English control voice.
**Verification:** `npm run check` passes 88 files / 696 tests and all policy/build/budget gates;
Mobile Safari + Mobile Chrome pass 274/274; the focused accessibility suite passes 16/16; the
corrected physical J8 RO light/dark run passes 2/2. The owner confirmed normal eyebrow speech in
the live CSS experiment. TalkBack, touch exploration, stay-awake, server, and ADB forwards were
restored afterward.
**Outcome:** Prose-like screen eyebrows remain visually sentence case and are no longer exposed as
acronym-like speech. No copy, safety order, language metadata, emotion logic, or persistence changed.
The complete human J1-J9 waiver and `en-US` TalkBack pronunciation limitation remain explicit.
**Insight:** CSS capitalization can affect physical assistive speech even when source text and
document language are correct.
**Promoted to Lessons Learned:** Yes — avoid transformed uppercase on screen-reader-visible prose.

### [2026-08-19] Apply Romanian language before the first UI mount

**Context:** During the physical Romanian TalkBack follow-up, the owner identified a precise
cluster spoken with the English voice: the initial Today title, primary actions, quick-section
heading and six choices, recent-thread heading, and bottom navigation.
**What happened:**
- Added a failing browser probe that captured `html.lang` at the first localized Today DOM mutation;
  it reproduced `en` even though every visible string and accessible name was Romanian.
- Traced the ordering defect to the static `index.html` fallback and the Language provider's
  post-render effect.
- Centralized initial-language resolution, applied it before `createRoot`, passed that exact value
  into the provider, and made runtime language changes update document semantics before rerender.
- Extended the regression across every reported initial heading/control and verified inherited
  Romanian language in Mobile Chromium and WebKit.
- Recorded the finding and corrected physical evidence without claiming Romanian pronunciation:
  the Pixel's Android, Chrome, and TalkBack profiles remain `en-US`.
**Verification:** The regression failed before implementation (`en` vs `ro`) and passes afterward
in both browser projects. `npm run check` passes 88 files / 696 tests plus every policy, i18n,
psychological-copy, release, build, and performance gate. Playwright passes 276/276; PWA lifecycle
passes 1/1. Pixel 6a Android 17 / TalkBack 17 passes J9 RO light/dark 2/2 against exact local assets.
TalkBack, touch exploration, stay-awake, and ADB forwarding were restored afterward.
**Outcome:** Initial Romanian UI now exists under Romanian document semantics from its first DOM
commit. No copy, styling, workflow, safety, persistence, AI handoff, or network behavior changed.
The complete human TalkBack matrix and Romanian pronunciation check remain unclaimed.
**Insight:** Post-render language synchronization is too late for initial assistive-technology
metadata even when sighted localization appears correct.
**Promoted to Lessons Learned:** Yes — initialize document language before mounting localized UI.

### [2026-08-19] Attribute Romanian TalkBack voice to Chrome locale

**Context:** The owner returned for the listening pass left open after the pre-mount language fix.
The exact reported Today headings and controls still sounded English under the original device
configuration.
**What happened:**
- Reproduced the complete initial Today surface on `fbf039e` with pre-mount `html lang="ro"` and
  confirmed that the owner heard the `Cum te simți?` text itself, not only its role, in English.
- Correlated the observation with TTS logs alternating `ro-RO` and `en-US`; Android was `en-US`, and
  Chrome and TalkBack had no per-app locale and therefore inherited it.
- Temporarily selected Chrome `ro-RO`; the owner accepted Android's language dialog, leaving Chrome
  normalized to app locale `ro`.
- Repeated the exact title and full heading/button swipe sequence through `Jurnal`. The owner
  confirmed all Emot-ID content was now spoken in Romanian. TalkBack's own `double tap to activate`
  hint remained English under its inherited `en-US` locale.
- Restored TalkBack, touch exploration, stay-awake, ADB forwarding/reverse, and the local server;
  retained the owner-selected Romanian Chrome locale.
**Verification:** Owner-observed Romanian app-content speech passed across every initially reported
Today heading/control after Chrome was set to `ro`. Device settings afterward: accessibility `0`,
touch exploration `0`, stay-awake `0`, no ADB forwards/reverses.
**Outcome:** No further product change is justified. The app owns Romanian text and document
semantics; Chrome/TalkBack own voice selection and AT action hints. The bootstrap regression remains
valid, but it is not represented as the physical pronunciation fix.
**Insight:** A correct web language boundary cannot force a browser/AT voice policy. Compare the
same node before and after the browser app locale, and distinguish page text from AT-generated
roles and instructions.
**Promoted to Lessons Learned:** No — the existing TalkBack source/language attribution lesson
already covers this boundary.

### [2026-08-23] Publish v0.1.6 TalkBack accessibility maintenance

**Context:** Two verified accessibility corrections and the browser-locale attribution were green
and deployed after `v0.1.5`, while package metadata and the immutable release identity still named
the earlier Romanian spelling release.
**What happened:**
- Advanced package and lockfile metadata, README, maintenance-plan scope, release notes, and the
  candidate-bound evidence ledger to `v0.1.6`.
- Scoped the patch release to sentence-case screen eyebrows and pre-mount/runtime document-language
  ordering. Added no new copy, product behavior, dependency, network path, or release framework.
- Kept the exact `v0.1.5` physical TalkBack baseline and corrected J8/J9 follow-ups under their
  recorded commits instead of relabeling them as exact `v0.1.6` evidence.
- Recorded the owner-confirmed platform boundary: Romanian app content passes when Chrome uses app
  locale `ro`; TalkBack-generated hints continue to follow the AT/device `en-US` locale.
**Verification:** Clean `npm ci` and `npm audit` report zero vulnerabilities. Release fixtures pass
8/8; `npm run check` passes 88 files / 696 tests and all policy/build/budget gates. Mobile Safari
and Mobile Chrome pass 276/276; PWA lifecycle, production performance, and local deployed-boundary
smoke each pass 1/1. The exact release commit passed hosted CI, Pages deployment, public smoke, and
CodeQL before the immutable tag and GitHub release were created.
**Outcome:** `v0.1.6` is the released identity for the TalkBack casing and document-language
corrections. Existing external evidence waivers remain explicit; no unsupported human J1-J9,
low-tier device, participant, or native Safari claim was added.
**Insight:** No new release abstraction was needed; the existing consistency gate and
candidate-bound evidence ledger covered the patch.
**Promoted to Lessons Learned:** No.

### [2026-09-05] Direct UX and psychological audit of v0.1.6

**Context:** Owner requested current major problems and a prioritized remediation plan, explicitly
without subagents. Browser review began September 4.
**What happened:** Inspected main source and traversed isolated Chromium mobile journeys in
Romanian/light and English/dark, with complementary settings/theme and compact-width samples.
Reproduced stale session identity overwriting a prior record, rejection lost through revision,
empty revision drafts, a body completion button with no outcome, and journal exercise fields
stored but unavailable for full readback. Production somatic analysis returned no suggestions
for 64 of 183 exposed single-signal cases; no-suggestion is legitimate, silent completion is the
defect. Recorded grouped-result agency, missing educational contrasts, and visual hierarchy
concerns separately from measured behavior.
**Outcome:** Added `docs/ux-psychology-audit-2026-09-04.md` as evidence and updated the active plan
with ordered R1-R6 repairs and acceptance criteria. No product implementation, commit, push, or
release performed. Existing external evidence waivers remain unchanged.
**Verification:** Direct browser interactions, screenshots, source tracing, production analyzer
enumeration, and repository readback of synthetic four-field exercise data. No full test-suite,
physical speech, clinical, or participant validation claimed.
**Insight:** Completed migration and happy-path trust tests do not establish persistence correctness
on revision/exit paths or full readability of saved journal content.
**Promoted to Lessons Learned:** No; existing lifecycle and behavioral-contract lessons cover this.

### [2026-09-05] September R1-R6 implementation and verification

**Context:** Owner authorized implementation, comprehensive verification, and publication to live.
**Changes:** Fixed new quick-entry identity; retained workflow drafts and immediate fit corrections;
kept pending committed writes independent of new drafts and guarded stale exits. Added validated
observation-only body completion without changing scoring. Added full exercise readback and
individual deletion. Added explicit per-result acceptance, shared result derivation for summaries,
and unchanged emotion-name-only Google handoff. Added five bilingual learning contrasts/examples,
a reviewed bittersweetness definition, pre-choice meanings and compact Word Ladder navigation.
Moved introduction language choice to step one; opened guidance directly and retained its step
in browser history. Split the somatic selection guard from scoring to preserve lazy loading.
**Discovered during verification:** Returning to a method menu incorrectly restarted the guide;
fixed by recording its step. New drafts must not cancel already committed corrections; stale
completion callbacks must not close a new session. Browser launch failures with WebKit Abort trap
occurred under sandbox, before app load; rerun outside sandbox, not counted as product evidence.
**Verification so far:** Focused Chromium/WebKit new identity, rejection/revision, body observation,
gratitude-only AI handoff and EN/RO four-entry readback passed. All exposed 183 body combinations
are covered (64 empty). Complete product policy/unit/build/budget gate passed; full final browser,
PWA/performance and hosted publication checks still running. Visual RO/light 393x742 inspection
shows continuation plus three complete child choices. Final outcomes recorded after completion.
**Scope:** No backend, telemetry, new outbound behavior, scoring threshold or crisis-tier change.
No new native speech, physical device, participant or clinical-efficacy claim.

**Final local verification:** `npm run check` passed: 90 files / 710 tests, policy, lint, build,
and budgets (initial JS 149,037 gzip bytes / 150,000 limit). All 298 Chromium/WebKit journeys
passed against the unchanged production build, including EN/RO x light/dark and enlarged text.
Production offline/update preservation and route performance each passed. Development-backed
attempts were invalidated by Fast Refresh reloads, including a LanguageContext invalidation;
release CI now explicitly uses production preview. Native adapters and their selector contract
follow direct guidance and first-step language placement; no native execution is claimed.
The exact pushed candidate must pass hosted build, Pages deployment and public smoke before
publication is reported. Next work: bounded reviewed definitions, not a new architecture.
**Promoted to Lessons Learned:** Final browser verification needs an unchanged candidate.

**Publication follow-up:** Push surfaced new dependency advisories. Read-only triage found seven
underlying advisories in development-only `browserslist`, `fast-uri`, and `@humanfs/node`; npm
propagates them to 96 dependency entries. `npm audit --omit=dev` reports zero. Dependency
remediation now precedes optional content work in the remaining plan. No dependency changes or
automatic/forced audit fix were mixed into this UX pass.

### [2026-09-05] Remaining maintenance implementation plan

**Context:** Owner requested a complete prioritized remaining-work plan, not implementation.
**Changes:** Expanded the existing plan with bounded M1 dependency repair, M2 reachable vocabulary
group review, M3 language-bootstrap development-boundary cleanup, and per-batch publication gates.
Recorded completed hosted/live verification and separated optional tags from deployed main.
**Verified:** Existing hosted run is successful for `aefd2c0`; fresh full audit retains 96 propagated
entries from three root packages. Catalog inspection corrected the previous broad content shortlist:
Stressed/Tired/Bored/Overwhelmed already have reviewed definitions; variant IDs need separate review.
**Scope:** Documentation only. No dependencies, runtime code, scoring, network behavior or native
device state changed. No commit/push requested in this planning turn.
**Insight:** Prioritize missing reachable IDs and complete choice groups, not visible label names.
Existing catalog provenance/group-completeness lessons cover this; no new lesson promoted.

### [2026-09-05] M1 targeted dependency remediation

**Context:** Owner requested implementation of the recommended next lot, verification before
publication, and confirmation that live works.
**Changes:** Updated browserslist 4.28.1 -> 4.28.9, fast-uri 3.1.5 -> 3.1.7, and @humanfs/node
0.16.7 -> 0.16.8 within existing parent ranges. Included Browserslist data packages and humanfs
core/types required by those versions. No package.json, direct dependency, override, runtime or UI
change. Included the preceding planning documentation and marked M1 implemented.
**Verification so far:** Clean npm ci and full npm ls passed. Full and production-only npm audit
report zero, down from seven underlying advisories propagated to 96 entries. npm outdated checked
before/after; unrelated versions unchanged. Product check passed: 710 tests, policy, lint, build,
initial JS unchanged at 149,037 gzip bytes. Final browser/PWA/publication gates follow below.
**Environment:** npm cache writes required sandbox escalation; no cache ownership or global install
script policy changes. npm ci reported existing esbuild/fsevents install-script policy warnings;
the actual build passes. No advisory suppressions or forced audit fixes.

**Final pre-deploy checks:** 298 production Chromium/WebKit tests passed without retries; PWA
offline/update preservation, production performance and local deployed smoke passed. Final policy
checks passed. The candidate is ready for hosted verification; publication is reported only after
its own CI, Pages deployment and public smoke succeed. Existing dependency lessons cover this;
no new lesson required.

### [2026-09-05] M2 bounded Stressed meanings

**Context:** Owner requested the next implementation, pre-deploy verification and live confirmation.
**Changes:** Added five EN/RO reviewed definitions, completing the six-option Stressed group while
preserving Tense, all labels/IDs, guidance, scoring and safety gates. Added editorial scope/source
record and catalog/component/browser regressions. No new UI, i18n key, model call or dependency;
model-owned copy stays bilingual in the catalog rather than being duplicated in i18n JSON.
**TDD:** New group and bilingual component tests first failed on missing definitions. Source copy
then passed after adding explicit uncertainty to both burnout translations. Same-label Fearful
variant and unrelated incomplete groups remain untouched and fail closed for comparison.
**Focused verification:** 8 production Chromium/WebKit EN/RO x theme journeys passed, including
all meanings before choice, contrast, 200% text at 320x568, 393x742 screenshots, voluntary
comparison, Back restoration and selected-word-only Google query. Visual RO/dark and EN/light
inspection found readable, non-overlapping prose. No physical speech or participant evidence.
**Performance:** Initial JS is 149,914 gzip bytes / 150,000; future content needs an import-budget
review first. Full release gates and exact-revision publication checks follow before live claims.

**Final pre-deploy checks:** 714 unit/component tests and all 306 production Chromium/WebKit
journeys passed. PWA offline/update preservation, production performance, local deployed smoke,
lint, policy, type checking, build and asset budgets passed. No product changes during the final
browser matrix. Hosted CI/deploy/public smoke and the eight affected public-URL journeys must
pass on this commit before publication is reported as verified. Existing catalog provenance and
production-verification lessons apply; no new reusable lesson required.

### [2026-09-05] M3 language bootstrap and Fast Refresh boundary

**Context:** Owner requested implementation, verification, deployment and live confirmation.
M2 was published as `5049d28`; its hosted pipeline and eight affected live journeys passed.
**Reproduction:** Controlled in-memory provider edits caused Vite to invalidate `getInitialLanguage`
and reload the document. Extracting bootstrap alone exposed a second incompatible export,
`useLanguage`. Logs retained locally under `/tmp/emotid-m3-hmr-*.log`.
**Changes:** Separate bootstrap/type and stable context/hook owners from the provider, retaining
the public provider/hook API. No language precedence, synchronous DOM language, copy, storage,
safety, scoring or outbound behavior change. No new dependency or global state abstraction.
**Regression:** `test:language-refresh` uses Vite and Chromium without modifying source files;
it failed before either boundary repair and passes after both, preserving the document and Quick
selection. Added to CI separately from production tests. Nine unit cases cover bootstrap and
synchronous commits; eight browser cases cover EN/RO x themes and both engines with an opposite
browser locale, first-mutation language, runtime changes and reload persistence. The browser
fixture also accounts for existing localized loading headings, not just destination headings.
**Performance:** Initial JS 149,910 gzip bytes, four bytes below M2 and 90 below the unchanged
budget. No meaningful runtime speedup claimed. Further content needs import-graph review first.
**Scope:** No physical audio or participant validation; existing release waivers remain unchanged.
Final frozen-candidate verification and publication results follow. Existing production-freeze
and synchronous-language lessons apply; no duplicate lesson added.

**Final pre-deploy checks:** 723 unit/component tests, the development Fast Refresh regression,
and all 314 production Chromium/WebKit journeys passed. PWA lifecycle, production performance,
local deployed smoke, lint, policy, types, build and asset budgets passed. Product files remained
unchanged during final browser verification. Hosted CI, Pages, public smoke and the eight affected
live language journeys are required on the committed revision before claiming verified deployment.

### [2026-09-05] Initial catalog loading boundary

**Context:** Owner asked what the startup budget means, then requested the next implementation,
verification and live deployment. Explained gzip-byte limits, not account quotas or money.
M3 `934b81c` passed hosted CI/Pages/smoke and eight live language journeys.
**Finding:** Today eagerly imported session presentation and thereby the complete catalog even
without history. Quick's smaller curated source set remains intentionally eager.
**Changes:** RecentThread loads existing presentation helpers only when a recent session exists;
no duplicated catalog, labels or result policy. Preserved canonical label corrections and rejected
result framing. Localized loading/error copy; Quick remains usable independently of summary load.
**TDD/verification:** Dynamic-entry performance assertion failed against the preceding build.
Repaired boundary passes; 723 unit/component tests and language Fast Refresh pass. Eight focused
EN/RO x theme/browser rows cover cold-cache history, held/failed requests, selection preservation,
contrast and reopening with data intact. WebKit cached failed imports across reload, for both
abort and non-cacheable 503 simulations; new-page recovery passes. Copy names reopening explicitly.
Cold browser contexts retain IndexedDB via storageState, avoiding warmed-cache false positives.
**Performance:** Initial gzip JS 149,910 -> 142,050 (-7,860; 5.24%), entry 41,256, total assets
907,627. Limits unchanged. Offline precache transfer is not the static startup graph; no physical
timing or speech improvement claim. Final frozen release matrix and publication checks follow.

**Final pre-deploy checks:** 723 unit/component and 322 production browser tests passed, plus
language Fast Refresh, PWA offline/update lifecycle, performance and local deployed smoke.
Lint, policy, types, build, asset budgets and diff checks passed. Final EN/light and RO/dark
screenshots inspected, including 320px error reflow. Exact-commit hosted CI/Pages/public smoke and
affected live journeys remain mandatory before reporting publication as verified. No new lesson:
existing lazy-boundary, frozen-candidate and evidence-scope guidance applies.

### [2026-09-05] Bounded code-hygiene audit

**Request:** Identify next work, otherwise inspect for unnecessary/duplicated code and weak tests.
No runtime implementation or publication requested. Startup commit `7f824e0` previously passed
hosted CI/Pages/public smoke and all eight affected live journeys.
**Confirmed:** Today drops the history hook's loading/error state. A temporary app-level test with
a rejected history read reproduced the empty-history invitation and no error alert. The performance
gate protects a wrapper, not full catalog ownership: a temporary `import './models/catalog'` in
main built successfully and passed the gate at 148,907 gzip bytes. Both probes were removed; the
normal build and performance check restored the 142,050-byte baseline.
**Cleanup findings:** exportSessionsJSON has no production caller; only its own repository test
uses it, while the app uses the complete schema-v3 export. DimensionalField duplicates its toggle
and casts KeyboardEvent through unknown to MouseEvent. The active plan repeats completed history;
test-results/.last-run.json remains tracked generated state. These are scoped cleanup, not grounds
for a framework rewrite. No P0/P1 defect established in the inspected paths.
**Plan:** Today states -> actual module-boundary regression -> dead export/handler cleanup ->
plan/artifact hygiene, with targeted tests before full runtime release gates. Existing physical
and participant gaps remain separately deferred. No audit claim about every line or dependency.
**Verification:** One diagnostic Vitest reproduction passed (asserting the undesirable state);
mutated build/gate and restored build/gate executed. No full browser suite or live deployment for
this audit. Only plan/log remain changed; no duplicate lesson promoted.

### [2026-09-05] Code-hygiene corrective pass

**Request:** Implement the prioritized audit recommendations and babysit through live verification.
**TDD:** App-level EN/RO loading/error/empty tests failed before Today received the existing hook
states; four catalog graph cases first failed without the guard. Both now pass. A real temporary
eager catalog import in main now fails the build with the owning chunk; the probe was removed and
the normal build restored. The guard traverses static imports and Rollup module ownership, not
minified strings or a wrapper filename. Byte limits are unchanged.
**Behavior:** Today keeps Quick usable while distinguishing pending/failed/empty history; EN/RO
copy avoids implying deletion and explains reopening. Eight browser rows inject only synthetic
read failures, preserve data, check compact contrast/reflow and recover the original record.
**Cleanup:** Removed unused session-only export; repository/complete-export field coverage stays.
Affect shares one toggle, with local mouse/keyboard event handling and four Enter/Space selection,
deselection and propagation tests. Reduced the active plan to remaining work and references.
Stopped tracking only test-results/.last-run.json; existing ignored artifacts remain local.
**Verification so far:** 733 unit/component tests, focused browser matrix, language Fast Refresh,
lint/policy/types/build pass. Initial JS 142,134 gzip bytes / 150,000. Full frozen production matrix,
PWA/performance, exact-revision CI/deploy/public smoke and affected live journeys follow.
No scoring, crisis gating, storage schema, AI query or native-speech behavior change claimed.

**Final pre-deploy:** All 330 production browser tests, 733 unit/component tests, Fast Refresh,
PWA lifecycle, performance and local deployed smoke pass. Policy/lint/types/build/budgets pass;
the controlled eager-import mutation is rejected. RO/dark compact failure screenshot inspected.
Product stayed frozen for the final matrix. Exact-commit hosted checks and live affected journeys
are required before reporting publication; no new physical AT or participant evidence claimed.

### [2026-10-29] Graphify audit prerequisite check

**Request:** Create a graph and identify critical issues from it.
**Identity:** fabian20ro/emotid, HEAD 94e5cf766b1176966b61e21317eaf32ae144dad2;
checkout clean before this log entry. Graphify list_repositories and graph_stats returned
no_workspace (403); list_workspaces returned an empty accessible list. Indexed commit,
readiness and coverage are unknown, not empty or current. No rebuild endpoint available.
**Blocked:** Workspace/repository access must be configured in Graphify. The skill's named
Python fallback documentation/generator do not exist in this TypeScript checkout. No graph
created, no graph-derived critical findings asserted, no source/device/deployment changes.

### [2026-10-29] Local Graphify graph and bounded source audit

**Context:** User supplied `/Users/fabian/git/graphify`; use local checkout instead of hosted workspace.
**What happened:** Generated local AST graph using checkout 0a8cd4e, LLM backend disabled;
312 classified files, 1,561 nodes, 3,632 edges, 98 communities. Saved graph, HTML, source hashes,
bounded subgraph, regeneration script and report under ignored `.reports/graphify-audit/`.
Source-verified P2 findings: abort during database opening missed by saveSession; finite but
unrepresentable timestamps accepted by both persisted-record validators; privacy deletion dialog
missing explicit touch opener focus. No critical/P0 finding established. Graph limitations include
44 symbol-empty files and external-reference collisions; no runtime-coverage inference.
**Verification:** Four isolated defect-characterization tests pass (defects reproduced); ten existing
focused tests pass. Audit harness initially lacked Vitest globals required by shared setup; corrected.
**Outcome:** Local Graphify unblocks the audit without cloud workspace or model quotas. No app-source,
device, live, commit or push changes. Generated HTML loads its visualization library from unpkg.
**Promoted to Lessons Learned:** No; existing cancellation and explicit-focus lessons already apply.

### [2026-10-29] Fix three Graphify findings with regression-first verification

**Context:** User requested all three fixes in priority order, TDD, thorough checks, commit/push/PR.
**What happened:** Observed failing delayed-open cancellation regression, then added the transaction
callback abort check. Observed four invalid-date failures, then shared representable timestamp
validation across sessions and both exercise formats. Observed cancel/Escape/success focus failures
for a non-focused touch opener, then passed an explicit trigger ref to the existing focus trap.
Added EN/RO x light/dark browser cases for retained malformed records/load errors and all three
dialog exits. No copy, scoring, schema migration, crisis policy or outbound behavior changes.
Fast-forwarded the branch onto origin/main 13a5b11 (merged Vitest update); clean npm install used
a temporary cache after the default cache was unwritable. Browser launches required sandbox
escalation. New test JSON imports needed Node import attributes; corrected before final runs.
**Verification:** 750 unit/component tests; lint, policy, i18n, types, build and bundle budgets;
346 frozen-production Chromium/WebKit tests; PWA offline/update, performance, local deployment
smoke and language Fast Refresh all pass. Initial JS 142,154 gzip bytes / 150,000 budget.
Graph regenerated locally with source hashes and pre-fix snapshot retained under ignored reports.
**Remaining:** Full npm audit reports 14 toolchain vulnerabilities (5 high/4 moderate/5 low),
production-only audit zero. Separate dependency remediation is next; no force downgrade of PWA
plugin. Exact-commit PR CI, review/merge and subsequent Pages/public smoke remain publication gates.
No new physical-device, assistive-speech or participant evidence claimed; phone untouched.
**Promoted to Lessons Learned:** No; fixes enforce existing cancellation/focus principles.

### [2026-10-29] Remediate dependency advisories on the existing fixes PR

**Context:** User requested dependency remediation, thorough verification, commit/push and PR #9 update.
**What happened:** Updated Vite to 7.3.7 and the complete Vitest/coverage cohort to 4.1.12;
targeted compatible fixes for brace-expansion, fast-uri, serialize-javascript, source-map-js,
undici and zod. Lockfile includes their compatible transitive refresh; no runtime dependency or
framework-major changes. Checked outdated versions before/after and retained unrelated versions.
**Security:** Full clean-install audit reduced 14 entries (5 high/4 moderate/5 low) to four low
entries representing one unpatched deepmerge advisory. Production-only audit remains zero.
Inspected both resolver distributions: their only merge uses fixed internal defaults, while caller
options use object spread. Recorded exact chain, advisory, reachability and revisit conditions in
docs/dependency-security.md; rejected force-fix's unsupported PWA-plugin downgrade. No suppression.
**Verification:** Clean npm ci and npm ls pass; 750 tests both normally and with V8 coverage;
lint, types, bilingual/content/release policy, build and bundle budgets pass. All 346 production
Chromium/WebKit journeys pass, plus PWA offline/update, performance, local deployment smoke and
language Fast Refresh. No physical-device or live deployment claim. Dependencies frozen for checks.
**Remaining:** Exact-revision hosted checks/review/merge, Pages/public smoke, reconcile overlapping
dependency PRs; revisit deepmerge when patched or reachability changes. Existing external-evidence
deferrals unchanged. No new product feature phase required.
**Promoted to Lessons Learned:** No; synchronized dependency cohorts and full verification already documented.

### [2026-10-29] Merge verified fixes, reconcile dependency PRs, verify live

**Context:** User requested PR checks/fixes, merge, Pages/live verification and overlapping PR cleanup.
**Outcome:** PR #9 checks passed without further source changes; merged checked head b1fe7bb as
488f69b37c6561629f97f2ea162e430975641803. Merge and checked-head trees identical. Closed #7
(source-map-js 1.2.2) and #8 (Vite 7.3.7) as superseded after confirming merged versions; no open PRs.
Main CodeQL passed. Pages workflow 40793163507 passed: 750 unit tests, 346 production browser tests,
language refresh, PWA lifecycle, performance/budgets, deployment and deployed smoke. GitHub Pages
deployment 7400842466 reports success for the exact merge SHA and public /emotid/ URL.
**Independent live verification:** Chromium and WebKit deployed PWA smoke each passed, including
worker activation/control. Initial live storage/journal matrix: 19 passed, three WebKit failures
reported sw.js load failure around fixture navigation; data assertions passed. Worker-blocked
storage/journal rerun: all 22 passed, including EN/RO x light/dark date/focus cases in both engines.
Likely registration/navigation race; not a proven general startup failure or a silent clean retry.
Ignored live configurations retained under .reports/graphify-audit; no phone or user data touched.
**Remaining:** Make bounded hosted matrix repeatable, isolate fixture lifecycle and reproduce the
registration race before changing app behavior. Unpatched low deepmerge advisory and external
evidence deferrals unchanged. Plan/log updates retained locally; deployed source remains 488f69b.
**Promoted to Lessons Learned:** No; first observation, diagnosis requires bounded reproduction.

### [2026-10-29] Repeatable live regressions and WebKit registration probe

**Context:** User requested maintained live checks, race investigation, thorough verification,
commit/push/PR including pending publication docs.
**What changed:** Added an explicit-target, no-server Playwright configuration reusing 22 existing
storage/journal cases and two engine-specific deployed PWA cases. Workers blocked only for storage
fixtures, enabled for PWA; no retries/error filters. Added a manual read-only GitHub workflow with
failure artifacts, eight network-free configuration tests and PR/check integration. Included prior
publication log/plan updates; documented commands and evidence boundaries in release gates.
**Race:** Native register() instrumentation reproduced load rejection on immediate fixture navigation
in 4/5 WebKit attempts (repeated 4/5). Waiting for an activated worker still failed 5/5; waiting for
the actual current register() promise to resolve passed 5/5. Reopening found an active worker. No
persistent startup/data failure established; no production registration change or suppression.
**Verification:** Initial config tests failed before implementation, final eight pass. npm run check
passed (750 unit tests, lint/types, policy/i18n/release, build/budgets); final lint/config rerun passed.
72 public checks passed (three complete runs, zero retries) against deployed 488f69b; local production
matrix passed 24/24, including slash normalization. Existing offline/update lifecycle passed.
Workflow YAML parses; diff whitespace clean. No app/dependency/copy changes or device interaction.
**Remaining:** Exact-commit PR CI/review/merge; manually dispatch the new live workflow once present
on main. Keep the low unpatched deepmerge advisory and external evidence deferrals visible. Only
revisit registration ownership for an ordinary-route or settled-startup failure. No required feature
phase. Hosted outcomes belong to the PR/workflow rather than another moving status in the plan.
**Promoted to Lessons Learned:** Yes; distinguish storage fixture navigation from PWA lifecycle.

### [2026-10-29] Verify merged live-regression workflow on GitHub

**Context:** User merged PR #10; requested publication verification, manual live run and conclusions.
**Verification:** Main 362d8f577f109485b15bc7680559186b96a561f4 passed CodeQL and Pages workflow
40912026350, including 750 unit tests, 346 production browser tests and automatic deployed smoke.
Pages deployment 7418462722 reports success for that SHA. Dispatched live-regression.yml on main;
run 40930011042 passed eight configuration tests and all 24 live checks, zero retries. Retained
live-regression-report artifact 12922761471. Deployment SHA remained unchanged after the live run.
**Conclusion:** Publication gates closed; no new app defect or required feature phase. Keep the
bounded WebKit fixture finding distinct from a persistent startup issue. Residual low deepmerge
advisory and deferred external evidence unchanged. No code/device changes; this log entry remains
local, with durable verification evidence also posted on merged PR #10.
**Promoted to Lessons Learned:** No; confirms existing lifecycle separation and publication gates.

### [2026-11-06] Twelve-specialist audit with bounded browser verification

**Context:** User requested a comprehensive multidisciplinary audit using at least ten distinct agents,
report only. Preserved the pending publication-log entry. Source tree aa90634 matches main 362d8f5.
**Work:** Twelve independent agents: security, privacy, data integrity, architecture, psychology,
mobile UX, accessibility, performance, QA, operations, localization and code quality. Parent deduplicated
and checked findings; report docs/audit-2026-11-06.md contains severity, evidence class and remediation order.
**Verification:** npm run check passes including 750 unit tests and eight live-config tests. Sixteen
production screenshots across EN/RO x light/dark at 390x844: no shell horizontal overflow/pageerrors.
Browser reproductions confirm cross-tab deleted-record resurrection (0 -> 1), lost exercise draft,
native Back skipping reflection substates, deletion alert outside modal, inherited Yes after body
result change, support disappearing in exploration, and clipped 320x256 confirmation. Pending-dialog
focus escape tested by reproducing its disabled-control DOM state, not a real stalled transaction.
Initial probe navigation/selectors corrected; their timeouts excluded from product findings.
Current audit: 15 dev-toolchain entries (13 moderate, two low), three advisories; production audit zero.
**Outcome:** One P1 data-erasure defect; prioritized P2 state/safety-context/accessibility/tooling
findings plus P3 maintenance and explicitly unverified PWA/scaling risks. Earlier green smoke evidence
does not cover these new scenarios. No app/dependency changes, phone interaction, commit/push/deploy.
Artifacts under ignored .reports/audit-2026-11-06. Local audit preview stopped; agents closed.
**Next:** Regression-first deletion generation/atomicity/recovery work, then renewed agreement and
support continuity. Do not implement speculative redesign or equate synthetic agents with participants.
**Promoted to Lessons Learned:** No; findings are open fixes, not completed remediation lessons.

### [2026-11-07] Audit PR A: durable bulk erasure across tabs

**Context:** Implement the first audit PR with TDD, repeatable two-tab browser verification,
the pending audit/reporting changes, then commit, push and open a PR. No merge/deployment requested.
**Implementation:** Both existing databases upgrade in place to v2 with a separate lifecycle store.
Record writes check the page's erasure epoch atomically; collection clear rotates it in the same
transaction. BroadcastChannel/foreground checks accelerate UI invalidation but are not the guard.
Stale tabs unmount old workflows and show bilingual explicit reload recovery, retaining Support.
Reuse AppShell for focus/scroll/lazy-screen handling. Old v1 connections get a close-tabs/reload
upgrade path. Removed unused runtime idb-keyval; fake-indexeddb added only for transaction tests.
Delete-all waits for both stores to settle, resets the active draft even on partial failure, and
resets preferences only after complete success. Failed records remain intact; retryable error is
inside the confirmation. Successful clear removes stale error/loading states and late-load results.
**TDD / discoveries:** Observed red two-tab, history-error/late-load, failed-reset, in-dialog error,
optional-notification and live-discovery tests before fixes. Additional review caught missing focus
when opening Support from recovery; new browser assertion failed, then AppShell reuse fixed it.
Legacy save fixtures held all transaction completions, including new initialization reads: narrowed
to session writes without weakening assertions. New fault injection initially assumed cross-database
completion order; fixed independent flags. Blocked-upgrade fixture initially awaited transient Today;
now awaits recovery directly. These fixture failures were diagnosed, not hidden by automatic retries.
**Final verification:** npm run check passed: 764 unit/component tests, eight live-config tests,
lint/types, bilingual/policy/catalog/release checks, build and asset budgets. Frozen production matrix:
370/370 passed in Chromium/WebKit, zero retries. Includes 24 new erasure cases, EN/RO x light/dark,
two tabs with/without notifications, stale exercise drafts, partial clear/retry, settlement ordering,
legacy migration, focus, contrast and recovery screenshots. Corrupt-history recovery covered in the
existing four-variant storage matrix. Order-sensitive clear and blocked migration each passed 20
additional repetitions (10 per engine). PWA offline/update, language Fast Refresh and mobile
performance proxy passed. Expanded live configuration passed 48/48 against local production preview
(including both engine PWA smokes), not the public deployment. npm audit --omit=dev: zero findings;
15 existing dev-toolchain entries remain outside this PR. git diff --check clean. Preview stopped.
**Documentation:** Included pending publication/audit log entries and docs/audit-2026-11-06.md;
marked PR A implementation scope without rewriting historical findings. Updated remaining plan and
release gates; live regression workflow automatically picks up the extended shared config.
**Remaining:** Exact-revision PR CI/review/merge, then deployment/public smoke and the expanded live
matrix. DB v2 needs a v2-compatible forward fix, not rollback to old v1 code. Ordinary cross-tab
history synchronization and per-entry erasure were not expanded. R07 pending-focus/small-viewport
work and the rest of R15 remain. Next implementation: PR B, R02/R03 (renewed agreement and support
continuity), then the audit's C-G sequence. No phone, native accessibility or clinical pass claimed.
**Promoted to Lessons Learned:** Yes; durable epoch guard, advisory notification and partial-clear
settlement/upgrade recovery boundaries.

### [2026-11-07] Correct accidental upstream push without bypassing approval

**Incident:** First implementation commit 04f6df0 was accidentally pushed to main. I used a
source-only push refspec while the new branch still tracked origin/main and the user's global
push.default was upstream. I should have supplied the destination explicitly.
**Containment:** Cancelled Pages run 42306292629 during dependency installation. Build/upload/deploy
did not run; latest successful Pages deployment remained 7418462722 at 362d8f5. No production DB v2
migration occurred. Published the intended feature branch using an explicit HEAD:refs/heads/... refspec.
**Recovery:** Created local revert 19e366b and verified its complete tree equals 362d8f5. The safety
reviewer rejected directly pushing that revert to main; did not bypass the rejection. Asked for
approval and opened recovery PR #11 on codex/restore-pr-review instead. No force-push or remote merge.
Reapplied the verified implementation above the recovery commit for a stacked implementation PR;
source/tests/config exactly match tested 04f6df0, with only this incident log and Git lesson added.
**Required sequence:** Approve/merge recovery PR #11 first; retarget the implementation PR from
codex/restore-pr-review to main, require its normal CI/review, then merge and verify deployment/live.
Main remains at the accidental implementation commit until recovery is approved. Do not confuse
the cancelled run with a deployed candidate, or the recovery PR with the implementation PR.
**Promoted to Lessons Learned:** Yes; explicit push destination after branching from a remote ref.

### [2026-11-07] Authorized recovery completed; implementation PR targets main

**Authorization:** User explicitly approved pushing revert 19e366b to main, then presenting the
implementation as a PR. Non-force push completed; remote main verified at 19e366b. Its complete
tree equals pre-incident 362d8f5. GitHub automatically marked recovery PR #11 merged.
**PR:** Retargeted implementation PR #12 from the recovery branch to main; removed obsolete merge
ordering from its description. No implementation merge authorized or performed. This documentation
push triggers normal PR CI on the final head; CI results remain separate from local test evidence.
**Verification:** No product/test/config changes since fully tested 04f6df0. At recovery verification,
latest Pages deployment remained 7418462722 at 362d8f5; the revert's push workflow may redeploy the
same restored source. No candidate deployment or production DB migration claimed.
**Remaining:** Require PR #12 CI/review, then authorized merge, deployment/public smoke and the
expanded live matrix. Next implementation remains audit PR B (R02/R03).
**Promoted to Lessons Learned:** No; explicit-destination lesson already recorded.

### [2026-11-07] Publish PR A and verify the public storage boundary

**Context:** User approved the next sequence: verify PR #12 CI, merge, check deployment/live,
then implement audit PR B separately. No force-push or new direct feature push to main.
**Publication:** PR #12 CI run 42307934456 passed on a5d6f8d: 764 unit/component tests,
370 production browser cases with no flaky retries, PWA lifecycle and performance. CodeQL passed.
Merged the exact head with a merge commit, 1692aecf1e3db24c824e05367d1fcfcaf9884d96.
Its product tree equals the reviewed candidate. Main run 42310101921 passed build, 370 browser
cases, PWA, performance, Pages deployment and public deployed-smoke. Deployment 7613188198
reports success at the same SHA and https://fabian20ro.github.io/emotid/.
**Live verification:** Expanded live matrix passed 48/48 with no retries on the public site:
46 storage/journal cases and two service-worker-enabled PWA smokes, Chromium/WebKit, EN/RO x
themes. Includes two tabs, missed erasure notifications, stale drafts, partial failure/retry and
blocked v1 migration. Fresh isolated contexts and synthetic data only. The shared live test files
are unchanged from PR A; PR B's new reflection cases were not run against this older public code.
**Evidence:** Ignored .reports/pr-a-ci.log, pr-a-deploy.log and pr-a-public-live.log. Remote main
verified at 1692aec. This closes PR A publication, not the remaining audit findings. DB v2 requires
forward-compatible recovery; do not roll back to v1 code or erase personal data to recover.
**Promoted to Lessons Learned:** No; existing release-boundary and explicit-refspec lessons apply.

### [2026-11-07] Audit PR B: renewed agreement and continuous support

**Implementation:** R02/R03 only. Existing completion boundary compares result-ID sets before
carrying reflection answers. Changed sets clear global yes/partly/no; identical/reordered results
restore the exact answer. Retain applicable individual acceptances, but do not reinterpret the
loss of all accepted options as rejection of new suggestions. Align the draft and saved session,
preserving the original session identity. Reuse one support-banner definition across result,
exploration, next step and save-error branches; pending states retain it. No new thresholds,
gating, scoring, crisis copy, AI query semantics, dependencies or storage schema.
**TDD:** Three global-answer cases failed first. Additional tests caught changed yes-to-subset
answers on identical results and stale no after accepted options disappeared. All corrected at
the completion boundary. Support continuation failed for all four support tiers in both languages
before the UI fix; none-tier remains banner-free and tier-4 acknowledgment unchanged.
**Verification:** npm run check passed: 784 unit/component tests, eight live-config tests,
lint/types, policy/catalog/copy/i18n/release, build and budgets. Focused browser matrix 34/34,
then frozen full production matrix 394/394 in Chromium/WebKit, no retries. New 24 cases cover
body revision plus reload/Journal, EN/RO x themes, support through exploration/step/Back and
injected save failure, focus and reachable exit. All five completion routes retain support.
PWA offline/update, language Fast Refresh, performance proxy and local deployed-smoke each passed.
Initial JS gzip 143655/150000; entry gzip 42861/50000; assets 912354/960000 bytes. Release consistency
rechecked after plan edits; git diff --check clean. Initial Playwright discovery required the JSON
import type attribute in the new test; fixed before browser execution, not a product failure.
**Review:** Independent standards/architecture and spec/UX-safety reviews found no actionable
scoped issues. Inspected screenshots across all four language/theme combinations, including save
failure. Browser evidence only: no phone, native screen-reader speech or clinical pass claimed.
**Documentation / remaining:** Audit status updated; detailed PR C implementation sequence in
the maintenance plan. PR B requires its own hosted CI/review/merge and public verification; the
live pass above is PR A, not PR B. Next implementation: R04/R08 draft ownership and Back/Forward,
then D accessibility/dialogs, E tooling/dependencies/release, F localization/choice IDs, G bounded
maintenance and measurement-first PWA/history scaling. No new router/state framework needed.
**Promoted to Lessons Learned:** Yes; agreement scoped to evaluated identities, within the existing
explicit-commitment lesson. Local test servers stopped; artifacts ignored under .reports/pr-b-*.

### [2026-11-07] PR B publication verified; PR C started from merged main

**Context:** User merged PR #13, then requested the next phase with TDD. Fetched main and created
`codex/draft-navigation-continuity` without upstream tracking, based on `86b4d73`.
**Publication:** PR #13 merge `86b4d732a0bbcf02902937f673f11f15326b6721`; main workflow
`42313208033` completed successfully (build, deploy, deployed-smoke). Pages deployment `7613566186`
reports success at `https://fabian20ro.github.io/emotid/` for that same SHA.
**Additional public verification:** Existing reflection-revision and crisis-route journeys,
Chromium/WebKit, including EN/RO x themes: 34/34 passed. Storage-fixture projects block workers;
this pass is not a separate PWA lifecycle claim. Ignored log `.reports/pr-b-public-reflection.log`.
PR C's subsequent tests are against its local candidate, not this public release.

### [2026-11-07] Audit PR C: retained drafts and reflection history, TDD

**Request:** Continue R04/R08 with test-first implementation. Keep a separate feature branch/PR.
**Implementation:** `useChainDraft` owns exercise text and save state across route unmounts.
History navigation no longer clears text; pending saves lock edits; failure retains an editable
draft; explicit discard requires a bilingual confirmation. Successful save/new entry and full
privacy clear reset the draft. Exercise-only clear invalidates pending/saved confirmations but
preserves unrelated unsaved edits. The history hook also ignores acknowledgments from before clear.
Reflection result/exploration/step use existing typed history snapshots. Need/step/acknowledgment
stay with the check-in draft; explicit revision clears those optional choices. Stale session
destinations cannot show another session. Rejected/gated Forward destinations return to the real
result entry. Back leaves save failure without losing choices; later saving uses the edited
details. Finalization checks completion identity, not only the stable journal record ID.
No new router, global form framework, persistence schema, network behavior or scoring changes.

**TDD / review:** Observed red tests for history/unmount draft loss, discard, browser Back skipping
substeps, stale history reinsertion, collection-clear success state, rejected Forward, failure
navigation and late finalization of a same-session revision. Two read-only architecture reviews
identified the lifecycle cases; each was reproduced and addressed. A further test catches retry
after changing choices, not merely returning to an old failure screen.
Early RO exercise failures used the screen title instead of the Journal action; a new-entry test
used a nonexistent empty-Journal action after saving; one rejection test guessed "No" instead of
the actual "Not really" label. Corrected fixtures; those timeouts are not product-red evidence.
Visual review then found a new icon/text misalignment: geometry test failed at 21px, minimal
inline-flex fix passed. Final suites rerun after that fix; no product edits during final runs.

**Final candidate verification:**
- `npm run check`: 97 files / 797 tests; lint, types, policy, translations, build, budgets pass.
- Frozen production `E2E_PRODUCTION=true npm run test:e2e -- --reporter=line`: 426/426,
  Chromium/WebKit, no retries; includes EN/RO x themes and existing two-tab erasure matrix.
- New state/navigation regressions, tier-4 history restoration and direct no-bypass unit cases;
  screenshots inspected across all four language/theme variants. Icon alignment: 16/16 focused.
- PWA offline/update lifecycle 1/1; language Fast Refresh 1/1; performance proxy 1/1;
  local production deployed-smoke 1/1. Initial gzip JS 144,233 / 150,000 bytes.
- `git diff --check` clean. Local test ports 5173/4174/4175/4176 no longer listening.
  Logs ignored under `.reports/pr-c-*`; final full evidence uses `pr-c-verified-check.log`
  and `pr-c-verified-browser.log`, not the earlier pre-visual-fix run.

**Evidence limits:** Deferred browser acknowledgments occur after physical commit; not physical
transaction cancellation proof. Existing repository/two-tab transaction tests remain intact.
No native speech, physical phone, low-tier performance, human comprehension or clinical pass.
**Remaining:** Exact-head PR CI/review/merge, then Pages/public smoke and affected live journeys.
PR C is not live. Next implementation: PR D (R07/R09/R12 and keyboard part of R15), with a detailed
sequence in the maintenance plan. Then E tooling/dependencies/release, F content/stable choice IDs,
G bounded maintenance and measurement-first scaling. Shared modal focus/viewport handling is the
next small architecture improvement. Completion-identity lesson promoted; no bootstrap expansion.

### [2026-11-07] Audit PR D: dialog and keyboard accessibility, TDD

**Request / branch:** Continue the recommended R07/R09/R12 + keyboard R15 work test-first.
`codex/dialog-keyboard-accessibility` starts from PR C's `17db65e`, without upstream tracking.
PR #14 remains open; its exact-head build run `42319418901` and CodeQL `42319417448` passed.
No merge authorization received for #14. Publish D as a dependent draft, not directly to main;
retarget to main after C merges and require D's hosted checks before integration/publication.

**Implementation:** Shared `useFocusTrap`/`ModalShell` keeps focus on a focusable panel when all
actions become disabled/removed, cycles Tab/Shift+Tab, scrolls clipped targets into view and
restores the opener. Shared dialog geometry constrains content at 320x256. Privacy Escape now
respects pending deletion. Vocabulary prompts, completion and restart use the existing destination
focus helper after native activation. Journal accessible names reuse their visible localized date;
one formatter per render replaces per-row construction. No new framework, persistence changes,
scoring/gating changes, network behavior or dependencies.

**Red -> green:** Failing unit tests reproduced the empty-dialog escape, vocabulary focus loss and
indistinguishable Journal names in EN/RO. Browser red cases reproduced short-dialog clipping and
disabled-action focus loss. The bilingual matrix discovered an additional real defect: full clear
reset the application language, but success feedback retained the old translation. Store a feedback
key instead of localized text; assert the current document language and matching message.
All five confirmation types cover cancel/Escape/opener return; four destructive types cover pending,
real transaction abort with deferred notification, error and successful retry. Deferred notification
is not evidence of a physically blocked transaction. Existing transaction/two-tab tests remain intact.

**Keyboard environment:** Replacing programmatic target focus with sequential traversal exposed
macOS WebKit skipping native buttons. Two plain HTML buttons reproduced it independently of the
app; Option+Tab traversed them. The test helper uses that native gesture on macOS WebKit and Tab
elsewhere, without changing system preferences or injecting tabindex. Focused keyboard suite 32/32;
72 dialog cases passed across EN/RO x light/dark and Chromium/WebKit. Native speech not tested.

**Frozen candidate verification:**
- `npm run check`: 97 files / 801 tests, live-config tests, lint, types, bilingual/policy/release
  checks, build and budgets pass. Initial JS gzip 144353/150000; entry 43559/50000;
  production assets 914929/960000 bytes. Release consistency rechecked after plan edits.
- Full two-worker production browser run: 510/514; Chromium 257/257. Four WebKit tests timed out
  at initial `goto`, with blank pages, before application assertions. Screenshots/errors preserved.
  All 88 new browser cases passed. No product edit or timeout increase followed those failures.
- Five traced repetitions of each startup failure: 20/20. Complete WebKit production rerun with
  CI's single-worker setting, failure traces enabled and no retries: 257/257. Thus all 514 distinct
  browser cases passed on this candidate, but the initial parallel-run instability is not erased.
  Root cause unconfirmed; do not equate it with the older interrupted-registration rejection.
- PWA offline/update, language Fast Refresh, performance proxy and local deployed smoke: 1/1 each.
  The deployed-smoke command used local preview, not Pages. Normal mobile dialogs inspected after
  animation settlement in all four language/theme combinations; short and error states inspected.
- `git diff --check` clean; local test ports 5173/4174/4175/4176 stopped. Ignored evidence:
  `.reports/pr-d-final-check.log`, `pr-d-final-browser.log`, `pr-d-webkit-startup-repeat.log`,
  `pr-d-webkit-serial.log`, preserved startup traces/screenshots and supporting-gate logs.

**Remaining:** Review/merge C, retarget D to main, exact-head CI/review/merge, Pages/public smoke
and affected live journeys. Neither C nor D is claimed live. Next implementation E: retire the
invalid generator, release concurrency/action pinning, resettable PWA fixture and dependency
reassessment; detailed sequence in the maintenance plan. Then F content/stable choice IDs,
G bounded maintenance, measurement-first history/PWA work. Capture startup traces on recurrence.
No phone, native speech, human comprehension, low-tier performance or clinical pass claimed.
**Promoted to Lessons Learned:** No; existing native-activation focus guidance applies. New host
keyboard detail belongs to executable test helpers/release gates, not duplicated bootstrap rules.

### [2026-11-08] Audit PR E: safe tooling and publication, TDD

**Request / branch:** Continue the recommended sequence. `codex/tooling-release-hardening`,
explicit destination refspec; no direct main push. PR #14 merged at `eed7fb5`; exact-SHA main
workflow `42419891427` passed build, Pages and deployed smoke. Pages deployment `7628047718`
reports success for that SHA. Retargeted #15 to main, marked ready, and merged main ancestry into
its branch without source changes because retargeting alone did not start the main-filtered build.
Exact head `725b098` passed build `42420011039` and CodeQL `42420007905`; #15 then merged at
`b11f59d`. Its publication workflow is `42421939674`; final public evidence follows below.

**R13:** Retired the unsupported catalog writer with an explicit failing command and pointer to
the review tool. A temporary-fixture CLI test first reproduced the old successful overwrite,
then required refusal and byte-identical curated guidance/provenance, including reviewed-null
content. No real catalog was regenerated, and no supported caller remained.

**R16/R19:** Structured YAML contracts failed before the fixes: main publication was cancellable,
actions used mutable tags, and non-main manual runs could reach publishing steps. Main-only
guards now cover Pages setup/upload/deploy/smoke; only PRs cancel superseded active workflows.
An in-progress main workflow runs through smoke; older pending runs can still be superseded by
GitHub concurrency. Only the deploy job has write permissions. All action SHAs were resolved
from their existing upstream major tags; weekly Dependabot action updates added. Tests also
require the intentional PWA failure trace/report to upload on success, not only on failure.
The sole new dependency is dev-only `yaml@2.9.1`; lockfile inspection confirmed no other package
version changes. No product/runtime network behavior or application logic changes.

**R17:** The first repeated lifecycle passed and the second failed because the test server stayed
on v2. Each attempt now explicitly selects v1 through the loopback-only endpoint. Unknown versions
return 400; unsupported methods return 405 without mutation. A real Playwright retry injects one
failure after the v2 lifecycle finishes, then requires a full successful retry from v1. The outer
test checks failed/passed statuses, the exact injected error and the retained first trace; it does
not turn unrelated flakes into passes. CI archives only the scoped synthetic retry artifacts.
This changes test-fixture isolation, not application service-worker/update behavior.

**R18:** Full audit remains 15 dev-toolchain entries (13 moderate, 2 low) from three advisories;
production audit zero. Registry/owner inspection found no compatible patched chain. minimatch
fixes require 11.x while the current lint owners require 10.x; Workbox still requires glob 11.x
and uses its synchronous path; deepmerge has no published patch and the inspected resolver merges
constant defaults. Updated `docs/dependency-security.md` with primary sources, call paths and
reassessment triggers. No claim of patched dependencies; no forced downgrade, major override or
audit suppression. `npm outdated` before/after retained the distinction from unrelated updates.

**Local verification:**
- Clean `npm ci`, `npm ls --depth=0`, final `npm run check`: 97 files / 801 unit/component tests,
  five tooling contracts, live-config, policy, bilingual/catalog/release, lint/types/build all pass.
- Frozen production browser matrix: 514/514, one worker, no retries, retained failure traces.
  No recurrence of D's local parallel WebKit blank-start issue; this does not establish its cause.
- PWA lifecycle/endpoint cases repeated twice: 4/4. Retry harness: 1/1, containing one deliberate
  failure followed by a genuine pass. Language Fast Refresh, performance proxy and local deployed
  smoke: 1/1 each. Local smoke is not Pages evidence.
- Initial JS gzip 144353/150000; entry 43559/50000; assets 914929/960000 bytes, unchanged.
- After the browser matrix, only workflow evidence-upload contract/config and documentation were
  refined; tooling red/green and full check rerun. Product source/build inputs remained unchanged.
- Ignored evidence: `.reports/pr-e-*-red.log`, `pr-e-final-check.log`, `pr-e-browser.log`,
  `pr-e-pwa-final.log`, `pr-e-pwa-retry.log`, `.reports/pwa-retry.json`, first-attempt traces,
  language/performance/local-smoke logs and dated audit/outdated snapshots.

**Final C/D publication:** #14's deployed revision passed 32 affected draft/navigation journeys
on the public URL. #15 main workflow `42421939674` then passed build, deploy and deployed smoke
for `b11f59d1bd6ffe40c5ca09543058be11f84ddc0c`; CodeQL `42421939246` also passed.
Pages deployment `7628356448` reports success for that exact SHA. Repeated all 136 C/D public
journeys across Chromium/WebKit, with EN/RO x themes where parameterized: 136/136, no retries.
Used isolated synthetic contexts and blocked service workers for storage/dialog fixtures; this
matrix alone is not PWA evidence. The hosted deployed smoke separately enables service workers.
Evidence: `.reports/pr-c-public.log`, `pr-cd-public.log`, `pr-cd-live-results/` and hosted run IDs.
The maintained live regression matrix then passed 48/48, no retries: two-tab storage scenarios
with workers blocked plus distinct Chromium/WebKit PWA projects with workers enabled.
Evidence: `.reports/pr-d-live-regression.log`, `playwright-report/live/`, `test-results/live/`.
The latest Pages deployment remained `7628356448` / `b11f59d` after those checks. Local test ports
5173/4174/4175/4176 were stopped. `git diff --check` and release consistency checks passed.

**Remaining:** Review/merge E and verify its hosted publication controls on the exact revision.
Next F: stable need/next-step IDs using the existing need catalog, legacy text fallback, bounded
Romanian repelled/rejected distinction and count-aware Journal copy. Then G: stale documentation,
pure session policy, completion metadata ownership and unused breadcrumb removal. History scaling
and old-tab PWA lazy-chunk recovery remain measurement/reproduction-first, not rewrite mandates.
No physical device, native speech, human comprehension or clinical pass claimed.
**Promoted to Lessons Learned:** No; fixture reset and workflow policy are executable contracts;
dependency review triggers belong to their maintained security document.

## 2026-11-08 - Audit PR F: stable reflection choices and bilingual Journal copy

**Scope:** R10/R11/R24, based on merged #16 (`b765e60`), branch
`codex/reflection-choice-identity`. No scoring, crisis gating, Google query, dependency or
runtime network changes. Audit status and remaining plan updated; next implementation is G.

**TDD:** Recorded failing selection-state tests across language changes, missing model need IDs,
serializer identity loss, invalid identity acceptance, Journal localization, repelled/rejected
ambiguity and Romanian count grammar. Added validation for unknown/prototype/non-string IDs,
observation-only exclusions, rejection clearing, storage/export round trips and unchanged analytics
eligibility. Corrected test fixture assumptions against existing catalog entries and reviewed-null
guidance rather than changing the catalog to satisfy guessed expectations.

**Implementation:** Carry the existing reviewed need ID through every analyzer and Quick results.
Drafts store need/next-step IDs instead of translated strings. Persist optional IDs alongside original
localized snapshots; new Journal details resolve current-language labels, legacy strings remain
verbatim. No reverse matching of text, user-note translation, IndexedDB migration or export version
bump. The bounded Romanian label `Repulsie` distinguishes repelled from `Respins` (rejected), keeping
emotion IDs and provenance. Journal counts use native plural rules, including singular and Romanian
`20 de ...`; evidence thresholds unchanged.

**Verification:**
- Final `npm run check`: 99 files / 833 unit/component tests; tooling/live-config/policy/catalog/
  bilingual/release contracts, lint/types/build and performance budgets pass.
- Focused production browser cases: 24/24. Final frozen full production matrix: 538/538,
  one worker, no retries; Chromium/WebKit, with EN/RO x light/dark for the new journeys.
- Browser cases cover draft back/return, save, real Settings language changes, reload, Journal
  readback, original-language export snapshots, legacy text, empty/20-entry counts, intermediate
  repelled selection and rendered contrast. Representative screenshots visually inspected.
- Initial browser harness wrongly expected Settings during reflection. Stopped that run and fixed
  the journey to use actual Settings after completion; no product navigation change. Mid-draft
  language changes are proven by the real provider/component tests, not claimed as a browser UI path.
- PWA lifecycle/endpoint cases repeated twice: 4/4. Retry harness: 1/1, with the deliberate failure
  followed by a genuine retry pass. Language Fast Refresh, performance proxy and local deployed
  smoke: 1/1 each. Local smoke is not public deployment evidence.
- Initial JS gzip 144650/150000; entry 43856/50000; assets 916130/960000 bytes. No claimed speedup.
- Evidence: ignored `.reports/pr-f-*-red.log`, final-check/browser/PWA/retry/language/performance/
  local-smoke logs, `.reports/pr-f-focused-browser/` screenshots and initial harness traces.
  Only documentation changed after freezing product/test inputs for the final matrix.

**Predecessor publication:** #16 main workflow `42426486635` passed build/deploy/deployed-smoke;
CodeQL `42426486457` passed. Pages deployment `7628942966` succeeded for exact SHA
`b765e608491e7a8d5f1065ed67b2e9c637814a66`. The hosted `pwa-retry-evidence` artifact exists.
This verifies E's hosted controls, not publication of the unmerged F branch.

**Remaining:** Review/merge F, then exact-revision Pages/smoke and affected public journeys.
Next G: R14 stale docs; R21 catalog-free session policy; R22 completion metadata ownership;
R23 unused inferred breadcrumbs. Then R20 history measurements and a genuinely changed lazy-chunk
old-tab PWA reproduction. R18 remains documented upstream tooling risk. No physical-device,
native speech, human comprehension or clinical pass claimed.
**Promoted to Lessons Learned:** No; the new identity and copy contracts are executable tests.

## 2026-11-08 - Audit PR G: session policy and completion ownership

**Scope:** R14/R21-R23, `codex/session-policy-ownership`. Started on F's `17563c0` while GitHub
still reported #17 open; the user then merged it as `a9cb40d`. No direct main write or merge by
the agent. G's delta excludes F. No dependency version, user-facing copy, scoring, safety gating,
AI query, storage schema, export format or runtime network changes.

**R14:** Checked actual model/feature registries, somatic scorer and support evaluator. Removed
the nonexistent three-body-group grounding promise, corrected extension paths and visualization
owners, documented completion/policy ownership. No new psychological rule to satisfy stale docs.

**R21 TDD:** A real in-memory Vite build of analytics failed isolation: it included presentation
and the full catalog. Characterization tests pinned named, suggested, accepted, partial, rejected,
legacy and observation-only relationships, selected-result filtering/order and non-mutation.
Moved those unchanged functions into `session-policy.ts`; analytics, screens and recent summary
import the policy directly. Presentation retains canonical label resolution and headings. No facade.
The real bundle-isolation check now passes and runs in `test:tooling`/CI.

**R22 TDD:** The same isolation boundary failed for serialization loading safety rules/evaluator.
Added parity across all five routes and five tiers before changing serialization. `createSession`
now requires a `CheckInCompletion` and copies `crisisTier`/`outcome`; the existing completion builder
remains the classifier. Tests cover observation-only serialization, body extras, preserved revision
identity, transitions back to observation-only and clearing stale reflection metadata. Runtime
workflow already supplied the completion; only standalone test callers needed the stronger contract.

**R23:** Production reference search confirmed the inferred `breadcrumbPath` had no consumer.
Retargeted handler tests to explicit branch selections, proved them before removal, then removed
only the dead derived output and six obsolete/duplicated derivation tests. Retained the handler and
real Word Ladder path. Added component/browser coverage for Sad -> Vulnerable -> Helpless, a
multi-parent word, through saved/exported hierarchy provenance.

**Local verification:** Final `npm run check` passed: 101 files / 868 unit/component tests, seven
tooling contracts, live-config/policy/catalog/bilingual/release checks, lint/types/build and budgets.
Focused production browser journeys: 8/8, EN/RO x light/dark x Chromium/WebKit, one worker/no retries.
Screenshots inspected (RO dark WebKit, EN light Chromium). Initial JS gzip 144813/150000; entry
44019/50000; production assets 915602/960000 bytes. No claimed runtime speedup.
Full frozen production browser matrix: 546/546, one worker, no retries (21.4 minutes).
PWA lifecycle/endpoint cases repeated twice: 4/4. Retry harness: 1/1, containing the deliberate
first failure followed by a genuine successful retry. Language Fast Refresh, performance proxy
and local deployed smoke: 1/1 each. Local smoke is not public Pages evidence. Only docs changed
after the final code/test freeze. Release consistency and diff whitespace checks passed.

**Predecessor publication at commit preparation:** #17 merged as
`a9cb40dc14c655c5c26607ab5cf1c878baf14c1c`; exact-SHA CodeQL `42432205773` passed.
Pages workflow `42432206078` is still running production browser tests. Do not claim F is live
until that run and deployment are successful; G remains an unmerged PR candidate.

**Publication follow-up:** That workflow subsequently passed build/deploy/deployed-smoke.
Pages deployment `7629688683` succeeded for exact SHA `a9cb40d` and remained the latest deployment
after 24/24 F journeys passed on the public URL, EN/RO x themes x Chromium/WebKit, no retries.
Synthetic contexts blocked workers; the separate hosted smoke verifies worker activation/control.
Evidence: `.reports/pr-f-public-browser.log`, `.reports/pr-f-public-results/`, hosted run/deployment
IDs above. This closes F publication verification, not G publication. G is PR #18.

**Harness corrections:** The build-isolation probe belongs in the existing Node tooling suite:
Vitest's global DOM setup and jsdom typed-array realm are unsuitable for an in-process Vite build.
These startup failures were not product reds; retained red evidence shows actual unwanted modules.
A new workflow fixture lacked `emotionSignals` and was correctly rejected; replaced it with the
real somatic region. The initial browser assertion used Journal-list wording in Session Detail;
corrected the copy owner, not the UI. No application assertion was relaxed to hide a product failure.
Ignored evidence: `.reports/pr-g-isolation-red.log`, `pr-g-metadata-red.log`, final-check/focused/full
browser logs and `.reports/pr-g-focused-browser/`; initial browser failure artifacts retained.

**Remaining:** Review/merge G, exact-SHA publication/smoke and affected public journeys. Next R20:
deterministic 100/1000/5000-history measurements before choosing any optimization. Then reproduce
the genuinely changed lazy-chunk old-tab PWA scenario. R18 remains upstream tooling risk; unavailable
human/device evidence stays explicit. No native speech, comprehension or clinical pass claimed.
**Promoted to Lessons Learned:** No; ownership/isolation contracts belong in executable checks.

## 2026-11-08 - Audit R20: history measurements and isolated exercise rendering

**Request:** Continue after #18 merge; TDD, thorough verification, commit/push/new PR. No merge.
**Base:** `2571c3d77ad9fee9a8beef3623207bc4cc5c11a1`; branch `codex/history-scale-measurements`.

**Implemented:** Deterministic 100/1000/5000 session/exercise fixtures, mixed analytics eligibility,
loopback-only seeding before app mount and three-context production measurements. Chromium/WebKit,
EN/RO x light/dark; raw timings, DOM counts, optional approximate heap, browser/version metadata,
median/tail summaries. Existing CI performance command includes this suite without a new workflow.
Measured bottleneck: saved exercise rows reformatted/reconciled on each draft keystroke. Extracted
memoized `ChainEntryList`, primitive language prop, stable selection callback and one date formatter
per list render. No schema, storage, copy, dependency, safety, scoring or pagination changes.

**TDD:** Fixture/measurement contracts failed before their modules existed. Typing regression failed
with three saved-row date-format calls for three characters; now zero. Tests also protect changed
records/callbacks and language. Eight production-browser large-history cases protect ordering,
eligibility, exact detail, single deletion, draft retention, durable deletion and full export.
Baseline/after details and limitations: `docs/history-scale-measurements.md`.

**Measured:** 5000-record/store EN/light typing medians: Chromium 132.7 -> 23.7 ms; WebKit 250 ->
15 ms. These are event-to-two-frame desktop proxies, not INP/CPU/physical-device claims. Full
hydration and DOM remain (Journal 40099 nodes; exercise draft 20079); no maximum history size claim.

**Harness corrections:** Initial manual tracing conflicted with runner tracing. Fake clock replaced
the native performance object and hid heap reporting; excluded that probe and reran the baseline
without clock mocking. A new unit assertion assumed spaces between inline accessible-name fragments;
asserted title and detail separately instead. Native WebKit date punctuation differs from Node ICU;
the ordering test now formats expected fixture timestamps in the browser. One initial focused
browser run overlapped the check build's output replacement and lost startup; not accepted evidence.
Repeated all eight cases on a stable build: 8/8 passed. Extra strict harness typecheck found an
implicit sample-array type; made it explicit. No product assertion was relaxed to hide a failure.

**Verification so far:** `npm run check`: 891 tests /104 files, lint/types/policy/i18n/release/build/
budgets passed. Final lint and explicit strict TypeScript check of the new browser harness passed.
Frozen-candidate full browser matrix: 554/554 passed, one worker, no retries (22.8 minutes).
Final performance matrix: 25/25 passed (72 fresh history contexts plus startup). At 5000 records,
typing medians across language/theme combinations: Chromium 21.1-22.3 ms; WebKit 15-21 ms.
PWA lifecycle: 4/4 across two repetitions, no retries. Retry-isolation outer check: 1/1, requiring
the deliberate post-v2 failure followed by a real successful retry; first-failure trace retained.
Language Fast Refresh and local deployed smoke: 1/1 each. Release consistency rechecked after docs.
Representative Journal/draft screenshots
inspected across EN/RO and light/dark; no new clipping/overlap.

**Predecessor publication:** #18 exact-SHA workflow `42434646609` passed build/deploy/deployed-smoke;
CodeQL `42434645962` passed. Pages deployment `7629996522` succeeded for base SHA `2571c3d`.
Affected public journeys: 8/8 EN/RO x themes x Chromium/WebKit passed, no retries. The same
deployment remained latest afterward. Evidence: `.reports/r20-g-live.log` and
`.reports/r20-g-live-results/`; synthetic contexts blocked workers, separately from hosted smoke.
This closes G publication verification; R20 remains an unpublished PR candidate.

**Remaining:** Review/merge and exact-SHA publication of R20. Next: old-tab PWA reproduction with
genuinely different lazy-chunk hashes, online/offline and retained draft/data. Then bounded history
rendering; isolate hydration cost before proposing repository/index changes. R18 upstream risk and
unavailable native/human evidence unchanged. No native speech or participant pass claimed.
**Promoted to Lessons Learned:** No; benchmark limitations recorded beside the executable harness.

Ignored evidence: `.reports/r20-*-red.log`, `r20-check.log`, `r20-full-browser.log`,
`r20-full-browser-results/`, `r20-performance-final/`, `r20-pwa-retry-evidence/`,
`r20-pwa-retry.json`, supporting-gate logs and `r20-scale-initial/` (excluded harness failures).
Only documentation changed after the final code/test freeze. No native devices were accessed.

## 2026-11-08 - Retained-tab PWA update: reproduction and deferred activation

**Request:** After merging #19, reproduce the old-tab update with TDD; verify, commit, push and PR.
**Base:** `f44c91bffbb85f50c10e19ded51a8b05dd316786`; branch `codex/pwa-old-tab-update`.

**Confirmed:** v2 takeover leaves a v1 document running with its old import graph. The online
Words open requested the retired v1 chunk, received 404 and failed; controller changed once and
the old chunk was no longer cached. No persisted-data loss was demonstrated. The fixture asserts
real different dynamic chunk URLs and SHA-256 bytes, not just different version labels.

**TDD / fix:** Missing asset HTTP test failed (index HTML/200 instead of 404), then the test server
was corrected. The retained-tab behavior exposed the real takeover failure. Production change is
only standard deferred activation: prompt registration mode, explicit skipWaiting false and
clientsClaim true. No prompt UI/forced reload, custom worker, cache-clearing recovery or draft
coordination framework. Both app tabs keep A; B activates after the last app client closes.
The final polling contract also rejects the old auto-update policy in two negative-control cases;
that temporary mutation was restored before verification. Outage-control and CI-artifact contracts
were red before implementation, then green. Details/tradeoffs: `docs/pwa-old-tab-update.md`.

**Coverage:** Two app tabs, one out-of-scope lifecycle observer; saved check-in and editable draft,
unvisited old/new Words chunks, one-tab-close vs last-tab-close, exact exported sessions/preferences
and saved exercise. EN/RO x themes x Chromium/WebKit, online and origin socket outage. Seed once on
an inert document, not on every reopen. Per-attempt version/network reset; repeatable fixture HTTP
validation; JSON lifecycle/hash/cache/response evidence uploaded by CI even on success. First-failure
traces retained; existing Chromium native offline-emulation/reopen and deliberate retry remain.

**Harness findings:** Wrong initial screen ID and missing Back before Settings corrected. An async
waitForFunction predicate treated a Promise as truthy, advancing before worker installation; use
expect.poll around the awaited browser observation. Early offline observations were inconclusive,
not evidence of a safe completed takeover. Corrected gates use native worker lifecycle state.
WebKit setOffline rejected even a literal module returned by a minimal worker with no app/Workbox.
Six-row control: Chromium passed all three modes; WebKit passed online and origin outage, failed
emulated offline. The application matrix uses real loopback socket outage without suppressing app
errors. This does not claim native airplane-mode, installed iOS, physical performance or AT speech.

**Verification:** npm run check passed: 891 tests /104 files, lint/types/policy/i18n/release,
build and budgets. Explicit strict TypeScript check of PWA tests/config passed. First full PWA
matrix: 44/44 without retries; after strengthening seed-once/preference assertions, final matrix
again 44/44 without retries (two full repetitions, 32 retained-tab scenarios plus fixture/legacy
checks). Frozen production browser suite: 554/554 without retries. Performance/history-scale:
25/25. PWA retry isolation: 1/1 outer test, verifying the intentional first failure and successful
retry with retained trace. Language Fast Refresh and local worker-enabled deployed smoke: 1/1 each.
Final lint and diff whitespace check passed. Initial JS gzip 144816 bytes; entry 44022; production
assets 915867, all within existing budgets.

**Predecessor:** #19 merged; exact-SHA CodeQL run `42476456865` and Pages workflow `42476457330`
(build/deploy/deployed-smoke) passed. Deployment `7635638565` is for base SHA `f44c91b`.
Affected public R20 journeys: 14/14 without retries, Chromium/WebKit, EN/RO x themes and Journal
data/export/deletion with isolated small synthetic data. Deployment ID/SHA unchanged before/after;
no large public fixtures. New PWA policy is not live yet; PR review/CI/merge remain separate.

**Remaining:** Review/merge, exact-SHA publication/smoke and public regressions. Recommended next:
bounded history rendering with accessible page navigation, stable IDs, full export/aggregates and
R20 measurements. Profile hydration separately before any repository/index redesign. R18 and
unavailable native/human evidence remain explicit; no need to block this bounded fix on devices.
**Promoted:** Async browser polling lesson; lifecycle/fixture specifics remain in tests and report.

Ignored evidence: `.reports/pwa-old-*.log`, `.reports/pwa-old-*-red/`,
`.reports/pwa-old-policy-negative-control/`, `.reports/pwa-old-webkit-offline-emulation/`,
`.reports/pwa-offline-control.mjs` and `.log`; final matrix/full-browser/performance/retry/deployed
evidence directories and `.reports/pwa-r20-live.log`. Only documentation changed after the final
candidate freeze. No native devices accessed.

## 2026-11-08 - Accessible bounded history pages

**Request:** After #20, implement accessible pagination with TDD, thorough verification, commit,
push and PR. GitHub initially showed #20 open; user confirmed completion, fetch verified merge
`ab7bc149dc91cfe515cbf13134c537b822ef373f`. Branch `codex/accessible-history-pages` fast-forwarded
to that base before implementation. No merge or main push performed by the agent.

**Implementation:** Twenty rows per Journal/exercise list; common state bounds and controls,
first/previous/next/last and validated page jumps above/below the list. Focus returns to one range
summary after either control set changes the page. EN/RO copy, existing theme tokens and icons.
Journal page survives detail/back/tab navigation; exercise page survives detail/form changes.
Deleting the last page's final row clamps to the previous page; empty histories reset offsets.
Complete statistics/export, stable ID selection, draft persistence and memoized exercise formatting
remain. No repository/schema/scoring/safety changes, dependencies, telemetry or backend.

**TDD:** Journal rendered 41 rather than 20 rows; fixed. Exercise list did the same; fixed while
retaining the draft/selected record. Bottom navigation absent; added without a second focus owner.
Bulk exercise deletion left focus on the disappearing trigger/body; regression failed, then fixed
by handing focus to the screen heading after modal cleanup. The first timer was scheduled too early
and lost to trap restoration; the post-close layout effect passes. Existing cancel/failure focus
contracts remain. Report: `docs/history-pagination.md`.

**Browser coverage:** 5,000-record first/middle/last access, complete eligible aggregates, exact
export after durable deletion and retained unsaved draft; 41-record page boundaries, keyboard/direct
input, invalid page numbers, focus visibility, narrow/desktop screenshots, contrast, targets,
individual/bulk deletion and two-tab erasure. Chromium/WebKit, EN/RO x light/dark.
Initial harness errors excluded: expected Romanian after all preferences were reset to English;
used plain Tab instead of the repo's macOS WebKit Option+Tab helper. Corrected expectations and
platform helper, not application semantics. No filtered browser errors or skipped product cases.

**Verification:** npm run check passed: 896 tests /104 files, lint/types/policy/i18n/release,
build and size budgets. Strict E2E TypeScript check passed with DOM.Iterable. Final focused browser
matrix: 16/16 without retries after top/bottom and deletion-focus changes. Initial JS gzip 145111
bytes; entry 44317; production assets 919828, all within unchanged budgets. Full frozen production
browser suite: 562/562 without retries; performance: 25/25; PWA: 22/22 without retries; injected
PWA retry: 1/1 outer contract (expected failed/passed attempts with retained trace); language Fast
Refresh and local deployed smoke: 1/1 each. Narrow/desktop screenshots inspected; diff check passed.

**Measured:** At 5,000 records/store, Journal DOM 40,099 -> 309 nodes; exercise list 20,053 -> 183;
typing view 20,079 -> 209, both engines. EN/light Journal median: Chromium 406.4 -> 320.6ms,
WebKit 591 -> 329ms. Exercise list: 394.5 -> 317.3ms / 513 -> 321ms. Typing remains approximately
20-22ms; Chromium form-open median increased 11.3 -> 24.6ms. Three-context samples include existing
transitions and tracing; not INP, a randomized experiment, physical latency or a universal speedup.
Exact comparison/memory limits: `docs/history-pagination.md`. Hydration-to-ready remains unmeasured.

**Predecessor:** #20 merged; exact-SHA CodeQL run `42482145395` and Pages run `42482145409`
(build/deploy/deployed-smoke) passed. Additional public worker-enabled Chromium/WebKit smoke: 2/2.
Deployment `7636506504` remained on base SHA `ab7bc14` before/after. New pagination is not live;
review/merge/publication separate. No large fixtures seeded on the public URL.

**Remaining / next:** Verify publication after merge; then measure history hydration separately
from bounded rendering using native-clock loopback fixtures, before proposing storage/index changes.
Full hydration/aggregate scans remain; no maximum-history or low-tier-device guarantee. R18 upstream
tooling and unavailable native/human acceptance remain explicit. No physical devices accessed.
**Promoted:** Successful deletion needs a post-close focus destination after trap cleanup; added
beside the existing modal-focus lesson. Bounded specifics remain in executable contracts/report.

Ignored evidence: `.reports/history-pages-*.log`, `history-pages-first-browser/`,
`history-pages-tab-probe/`, `history-pages-final-focused/`, final full-browser/performance/PWA/retry/
deployed/live evidence directories. Earlier intermediate green runs are not
the final acceptance candidate; only documentation changes during the final verification freeze.

## 2026-11-08 - Full history hydration measurements, stacked on #21

**Request/base:** Measure complete history loading with TDD and browser verification; commit/push/PR.
GitHub still showed #21 OPEN at `0094cd3`; user explicitly requested PR stacking. New branch
`codex/history-hydration-measurements` starts at that commit; PR base is
`codex/accessible-history-pages`, not main. No parent merge, release or deployment performed.

**Implemented:** Test-only optimized build in `.history-hydration-build`, wrapping real repository,
guarded-read, validation and hook-commit boundaries. Independent first-Today/recent-summary frame
observations; fail-closed completeness/count/error/timing checks. Ordinary production is a paired
control and must have no probe. Loopback 0/100/1000/5000 records per store, EN/RO x themes x engines,
three repetitions per build, exact full exports and bounded Journal rows. No production source,
schema, scoring, safety, dependencies, telemetry or outbound behavior changed. CI retains hydration
artifacts and accepts codex-targeted stacked PRs; main-only publication guards are unchanged.

**TDD:** Missing probe/plugin imports first failed. Validation negative control with rejection
disabled produced 8 failing assertions; restored validation and focused suite passed 18/18.
Workflow contracts failed before hydration wiring and stacked-base support, then passed 7/7.
Browser controls hold each actual read or inject failure: Today presence cannot satisfy full
hydration, and errors cannot yield successful evidence. A test-helper syntax error, an interrupted
pre-final run and browser-test generic inference correction were excluded from acceptance. Strict
standalone TypeScript check of all hydration browser files passed. No product fix was needed.

**Verification:** npm run check passed: 914 tests /106 files, lint/types, policy, i18n, release,
build and unchanged budgets (initial gzip JS 145111 bytes; entry 44317; assets 919828). Final
hydration matrix 42/42, 32 complete JSON artifacts /192 measurement contexts; full production
browser suite 562/562; existing performance 25/25; PWA lifecycle 22/22, all without retries.
PWA retry outer contract 1/1 (intentional first failure and successful retry, retained trace);
language Fast Refresh 1/1; ordinary-build local deployed smoke 1/1. Candidate implementation and
tests stayed frozen throughout final browser verification; subsequent changes were documentation.

**Findings/decision:** At 5000/store, both-hook medians across language/theme combinations were
71.5-99.1ms Chromium /70-80ms WebKit on macOS arm64. Ordinary Today-ready medians 96.6-117.6ms /
102-113ms. Guarded read grew with count; validation/sort intervals were small in this favorable
ordered fixture. Not isolated I/O/CPU, cold hardware, randomized overhead, INP or low-tier evidence.
Keep current storage architecture; no demonstrated need for indexes/global state. Full methods,
environment, table and limitations: `docs/history-hydration.md`.

**Remaining/next:** Review/merge #21, retarget/recheck the child diff and CI, then merge the child
and verify exact-SHA publication/public regression. No large fixtures on Pages. R18 upstream
tooling risk remains; no new dependency assessment claimed. Long-note/shuffled chronology and
slower hardware are conditional follow-ups, not reasons for speculative refactoring. Existing
native/human evidence gaps remain unchanged. Existing readiness lessons apply; no duplicate added.

Ignored evidence: `.reports/hydration-*.log`, `hydration-final-evidence/`,
`hydration-full-browser-evidence/`, `hydration-performance-evidence/`, `hydration-pwa-evidence/`,
`hydration-pwa-retry-evidence/`, `hydration-deployed-local-evidence/`; earlier pilots are not final
acceptance. CI retains equivalent hydration artifacts for 14 days.

## 2026-11-09 - Verify merged stack; shorten PWA failure feedback

**Request/authorization:** Verify the merged stack, repair confirmed issues and report remaining
work. Initially #22 had merged only into #21's branch (`3fff3f6`); the user then merged #21 into
main (`8bb8f95`). Correction branch: `codex/stack-publication-repair`, based on that main revision.
User explicitly requested a PR only, not an agent merge. No direct main push or release.

**Publication:** Pages run `42532522584` passed build, deploy and deployed-smoke; CodeQL run
`42532522630` passed. Deployment `7643563238` points to
`8bb8f95be89acfeb7601c374cc9cd5a696413ab0`. Public Chromium/WebKit matrix: 48/48, EN/RO x light/dark,
with isolated synthetic storage fixtures and separate worker-enabled checks. Latest deployment
was rechecked and unchanged. No large-history fixtures or hydration probes were used on Pages.

**Confirmed CI issue:** Earlier #22 run `42512599319` failed after the broad browser suite:
PWA 20 passed, one failed and one flaky. WebKit EN/light/origin-offline failed all three attempts
when reopening v2 after activation; EN/dark passed on its third. Errors: connection terminated /
WebKit internal error. Main's subsequent green run does not resolve that intermittent failure.

**Bounded investigation:** Original focused EN/light case passed 10/10 on macOS and 10/10 in
Linux ARM64. Original full WebKit matrix repeated three times: 29/30; the failing offline Words
route had internal resource errors after v2 root loaded from the worker. Retaining an uncontrolled
observer until reopen did not fix it: 49/50, including the original navigation symptom despite
activated v2 and cached v2 index/Words assets. That change was reverted. Tiny literal-worker
controls passed 10/10 on each platform; Linux imported literal control 10/10, hand-written cache
50/50 and generated-Workbox cache 50/50. None is yet a minimized failing reproducer. An x86-64
emulated run hung after two successful iterations and was stopped; excluded from acceptance.
Linux runtime: official Playwright 1.62.1 noble image, Node 24.18.1, ARM64, WebKit 26.5.
The separate inline-Workbox experiment also failed: 48/50, EN/light and RO/light Words reopen.
It existed only in the disposable Linux workspace and is not part of the correction.
Root cause remains unconfirmed; do not conflate this with the older `setOffline` control failure.

**Retained correction/TDD:** New workflow-order regression failed before moving the PWA lifecycle,
retry checks and both artifact uploads ahead of the broad browser suite; 8/8 workflow contracts
pass afterward. Existing uploads must remain before the broad suite clears test output. No gate,
assertion, retry count or publication permission weakened. Product source, PWA policy, dependencies
and lifecycle test behavior unchanged. Removed stale pending-stack instructions from plan/audit;
the PWA report distinguishes fixed HTTP 404, offline emulation and unresolved origin-outage reopen.

**Final local candidate:** `npm run check` passed: 914 tests /106 files, lint/types, live config,
policy/i18n/release, production build and unchanged budgets (initial JS gzip 145111 bytes, entry
44317, assets 919828). Workflow contracts 8/8; final original-policy PWA matrix 22/22 without
retries on macOS. Those passes do not invalidate the intermittent Linux failures above. Only
workflow/test-contract/docs changes remain; no repeat of the full local browser/performance/
hydration matrices was needed for a non-product change. Their merged-main CI gates passed.
Final injected PWA retry: 1/1 outer contract, requiring its intentional first failure followed
by success and retained trace. Diff/whitespace checks passed. Owned diagnostic containers removed.

**Next:** Review the correction PR; user owns merge. Minimize the actual failing fixture on native
Linux x86-64, preserving traces and comparing navigation/module failures separately. No speculative
worker change, storage rewrite or index work. R18 advisory risk and external native/human evidence
gaps remain unchanged. No physical devices accessed. Existing evidence/workflow lessons apply;
no duplicate lesson added.

Ignored evidence: `.reports/stack-*.log`, `stack-ci-pwa-artifacts/`, `stack-linux-red-evidence/`,
`stack-linux-observer-evidence/`, `stack-linux-inline-evidence/`, `stack-live-evidence/`,
`stack-final-pwa-evidence/`; rejected experiment evidence is diagnostic,
not final-candidate acceptance. Minimal control script: `.reports/pwa-context-control.mjs`.

## 2026-11-09 - Native Linux x86-64 WebKit reduction (PR #24)

**Request/base:** Verify #23, reduce the WebKit failure on native Linux x86-64, use TDD for a
demonstrated fix, verify and prepare a PR without merging. #23 was already user-merged at
`d6683a1`; its CI passed 914 unit tests, 562 browser cases, 22 PWA, 25 performance and 42 hydration,
without reported flaky cases. Main Pages/deployed-smoke `42538771309` and CodeQL `42538771437`
passed. Branch `codex/webkit-offline-repro`; draft PR #24. No agent merge or main push.

**Native RED:** Read-only Ubuntu 24.04 x64 diagnostic workflow, no QEMU. At `19945c0`, run
`42542133823` reproduced 9/40 failures in the unchanged app offline-update flow (31 passed).
Both navigation termination and lazy-route internal errors recur. Tiny paired controls passed
80/80: desktop/mobile x hand-written cache/Workbox, two versions, actual origin socket outage.

**Reduction:** At `f66757d`, run `42543105194`, tiny controls using the application's no-cache
response header failed 2/80; 256 KiB payload controls failed 3/80. All five were reopening failures
in the hand-written cache worker, on desktop and mobile, despite activated v2 and cached v2 assets.
This reproduces without React, Workbox, journaling or large payloads. Reduced real-app import-only
flow passed 50/50; original UI flow passed 12/12 in that round. These green samples do not negate
the original 9/40 failures. Initial local reduced-test export-name typo (`default` vs named export)
was corrected before push and is excluded from bug evidence.

**Rejected header mitigation:** HTTP-header contract first failed on no-cache, then passed with
no-store. Local check passed 914 tests /106 files and all policy/build/budget gates; local PWA
26/26 without retries. However native no-store controls at `7f73f80`, run `42543983473`, failed
4/200: both profiles and both worker implementations. Therefore no-store is not a demonstrated
fix. Removed the candidate server change and its speculative header requirement. Existing product
worker policy and retry counts stay unchanged. The chunked-response Mac-only control passed 40/40;
it does not establish a framing cause and is not retained as a mitigation.

**Next experiment:** Compare locked Playwright 1.62.1 with 1.65.0 on native Linux using identical
fixtures and the original no-cache policy. Comparison installs are confined to CI node_modules;
manifest/lockfile cleanliness is asserted. Runtime changes are not accepted without the original
full flow passing as well as minimal controls. Final results will be recorded before closing this
iteration; this entry is not an acceptance claim.

Evidence: `.reports/reopen-native-baseline/`, `reopen-native-reduced-controls/`,
`reopen-native-reduced-all/`, `reopen-native-nostore-controls/`, `reopen-*.log`; hosted artifacts
retain JSON and first-failure traces for 14 days. No physical-device or human speech evidence added.

**Runtime comparison completed:** Native run `42545231387` at `9753b00`, same source/headers:
Playwright 1.62.1 / WebKit 26.5 failed 4/200 minimal controls and 2/40 original app cases;
Playwright 1.65.0 / WebKit 27.2 passed 200/200 controls and 40/40 original cases, all without
retries. Import-only real-app reduction passed 50/50 under each runtime; removed that redundant
diagnostic, retaining the reproducing minimal probe and original UI/data-preservation regression.
The no-store experiment's full/reduced app samples had passed 40/40 and 50/50, but its 4/200
minimal failures reject it as a general fix. Exact upstream browser change not bisected.

**Retained fix:** Upgrade the three Playwright packages to 1.65.0. Production source, worker policy,
server cache headers and original lifecycle assertions unchanged. Replace temporary dual-runtime
CI installs with npm-ci/lockfile-only native controls and original-flow repetitions; dependency
changes trigger this read-only job. Contract first RED, then 9/9 GREEN. Tighten the local probe's
Workbox filename route. Reconcile investigation, active plan, audit and quality gates.
Local upgraded runtime: `npm run check` passed 914 tests /106 files and existing policy/build/budget
gates; full production browser matrix 562/562 without retries. Further final checks/CI follow below.
Reusable intermittent-failure lesson promoted after repeated rejected mitigations across iterations.

Evidence: `.reports/reopen-runtime-comparison.log`, `reopen-native-locked-controls/`,
`reopen-native-latest-controls/`, `reopen-runtime-check.log`, `reopen-runtime-browser.log`,
`reopen-locked-contract-{red,green}.log`. Old cohort's overall workflow failure is intentional RED
evidence, not a passing workflow. New cohort succeeded independently. PR #24 remains unmerged.

**Final local verification:** On the retained runtime/fixtures, check passed again (914 tests /
106 files plus lint/types/policy/i18n/release/build/budgets). Production browser 562/562, PWA
22/22, performance 25/25, hydration 42/42, local deployed smoke 1/1, language Fast Refresh 1/1;
ordinary browser suites used zero retries. PWA injected-retry outer contract 1/1: exactly the
intentional failed attempt, then success, first trace retained. Strict standalone PWA TypeScript
check and dependency-tree validation passed. Initial sandboxed PWA invocation could not launch
native browsers (Mach permission denial); authorized execution passed and is the acceptance run.
The temporary import-only test had also matched the retry wrapper's grep and made its exact-one
case assertion fail in the earlier CI; removing that redundant diagnostic restores the contract.

**Native final-runtime repetition:** `9485bcc`, workflow `42547014192`, succeeded with lockfile-only
install: another 200/200 minimal controls plus 40/40 unchanged app offline-update cases, zero
retries, native Linux x64 / WebKit 27.2. This is separate from the initial paired-runtime sample.
CodeQL passed. General PR CI remains a separate exact-head gate; final status is linked from PR
#24 rather than retroactively asserting a pass before the run completes. No merge/deploy requested
or performed. Documentation-only closeout does not change the tested runtime or application.

**Audit/remaining:** Normal npm audit still reports 15 dev-tooling entries (13 moderate, 2 low),
same three advisories, zero production entries. A restricted-cache audit returned incomplete
empty-range metadata and 18 propagated entries; authorized registry/cache access restored the
consistent 15-entry result. No security patch claim. Next: user review/merge, then exact-main
deployment/smoke and opt-in live matrix. Reopen browser diagnosis only on recurrence with retained
evidence; native/human gaps and supported upstream dependency remediation remain separate.
No storage rewrite justified. Local evidence: `.reports/reopen-final-runtime-*.log`,
`reopen-final-native-evidence/`, `reopen-final-native.log`, `reopen-audit-authorized.json`.

## 2026-11-10 - PR #24 post-merge deployment and live verification

**Request/revision:** User merged #24; verify deployment, smoke and live regressions, repair only
demonstrated failures, no automatic merge. GitHub and refreshed refs confirm main at
`30ad4e4052cc9e74185aad41be636b684e545c80`; its tree matches the verified PR head `302b2a2`.
Separate local branch `codex/post-24-live-verification`. No application changes, new commit/push,
PR, merge or deployment performed. Local documentation only: close the completed publication step
and point remaining priorities to the maintenance plan. Existing evidence lessons apply; no duplicate.

**Published boundary:** [Main workflow 42639065845](https://github.com/fabian20ro/emotid/actions/runs/42639065845)
passed build, deploy and hosted smoke at that exact SHA. Existing main-build logs confirm 914 tests /
106 files, 562 browser, 22 PWA, 25 performance and 42 hydration cases, with no ordinary flaky result;
the deployed smoke passed 1/1. These are inspected hosted results, not a new local full-suite run.
Latest Pages deployment `7658829833` is successful at the same SHA and public URL.
Downloaded that workflow's Pages artifact and compared SHA-256 for every public file against fresh
cache-busted requests: **45/45 byte-identical**, including index, manifest, worker, all JS/CSS and
icons. Revision query values alone are not treated as deployment proof.

**Fresh live verification:** Public target `https://fabian20ro.github.io/emotid/`; isolated synthetic
contexts, Chromium/WebKit, EN/RO x light/dark. Local Mac **48/48** and
[hosted Linux workflow 42711722852](https://github.com/fabian20ro/emotid/actions/runs/42711722852)
**48/48**, no retries or filtered errors. Covers storage/journal/export/reset, two-tab erasure,
pending/partial clear, blocked upgrade recovery, focus and separate PWA/asset/lazy-route checks.
Live target/discovery contracts 8/8; release consistency passed. Main still points to the same SHA
after verification. No product defect discovered, so no speculative fix or remediation PR.

**Evidence/remaining:** `.reports/post24-deployment.log`, `post24-pages-artifact/`,
`post24-artifact-check.{mjs,json}`, `post24-live-local.log`, `post24-live-hosted.log`,
`post24-live-hosted-evidence/`, `post24-live-config.log`, `post24-release-consistency.log`;
local Playwright report under `playwright-report/live/`. Next recommended work: bounded R18
dependency reassessment for compatible upstream fixes; the prior 15-entry dev-only audit is a
dated snapshot, not re-audited here. Native Safari/airplane-mode/human AT evidence remains distinct.
No physical device accessed; no additional storage architecture or product refactor justified.

## 2026-11-14 - Compatible R18 dependency remediation

Fresh full/production audits of `30ad4e4`: 14 development entries (12 moderate, 2 low), zero
production. Three underlying advisories, unchanged since the previous review. Checked installed
paths, npm outdated, same-major registry releases, engine and peer ranges. No other open PR
overlapped at review time.

Raised only the direct ESLint dev dependency, 10.8.0 to 10.15.0, and regenerated its required
lockfile closure. ESLint and config-array now resolve minimatch 11.0.8 without an override.
After: 12 development entries (10 moderate, 2 low), zero production. No forced update,
downgrade, peer bypass, production change or unrelated package refresh. The remaining owner
ranges and reassessment triggers are documented in `docs/dependency-security.md`.

Clean `npm ci --strict-peer-deps` and full `npm ls --all` passed. `npm run check` passed:
914 unit tests in 106 files, lint/types/policy/i18n/release/build/budgets. Local Chromium PWA
smoke 1/1 without retries. All 45 files in the deployed #24 Pages artifact match the local
production output byte-for-byte. No new live or physical acceptance claimed. Included pending
post-#24 documentation. User retains merge control; hosted checks belong to the PR revision.

## 2026-12-13 - Compatible Dependabot remediation after #25

Independent of #29/#30, based on main 1f54887. Dependabot reported eight development
alerts. Updated cross-spawn first (critical and two high Windows advisories), terser and
minimatch 11 within existing ranges. Updated typescript-eslint to 8.75.0 to remove its
minimatch 10 path. Includes the target versions of #26 and #28. No new overrides or
manifest changes. Dependabot jobs 49155372936 and 49155372890 confirmed the Workbox
constraints. Full npm audit went from 12 to 4 entries (moderate only, exit 1), production
zero. See docs/dependency-security.md for remaining paths and reassessment conditions.

Clean strict-peer install, full npm ls, npm run check (914 tests), local deployed smoke,
language refresh, 562 production browser tests without retries, performance 25/25 and
hydration 42/42 passed. PWA 22/22 without retries plus deliberate retry isolation passed
in a temporary copy using the same installed dependencies and port 14174 because another
project owned 4174. No merge, live deployment or physical acceptance.

### 2026-12-13 - Refresh #29 after #31

Integrated main da3e17d into the PR branch. Retained both log entries and kept the
original A section at the end so the stacked B journal entry still applies cleanly.

## 2026-12-13 - Live two-tab review

GitHub main 30ad4e4, #25 still open. Public site, isolated fresh Chromium and WebKit contexts,
360x640, EN, synthetic data, workers blocked. Both engines reproduced both issues:

1. Open A and B. Save a quick reflection in B, leave the fit question open. Reload A, delete that
   reflection in Journal. IndexedDB count 0. Choose Yes in B: count 1. Reload A: confirmed entry
   reappears. Single-record deletion, not the existing clear-all regression.
2. Open A and B. Disable saving in A. B reads false from localStorage but completing a new quick
   check-in still reports saved; reload A and the entry is in Journal.

Review only; no product edits. Next: retain failing two-tab regressions, separate creation from
conditional updates, then enforce the current saving preference before writes.

### A - Single deletion across tabs

Base 1f54887 (#25 merged). Four production Playwright cases failed before the fix, Chromium
and WebKit with and without notifications. Session writes distinguish first commit from edits;
the existence check and write share one IndexedDB transaction. Missing edits stop the stale tab
via existing recovery. No database migration or new metadata. First-save retry remains possible.
915 unit tests passed, policy/config/lint passed; fixed a TypeScript request union and verified
build/budgets. Production deletion, draft, revision and persistence suites: 84/84, no retries.
Live discovery now includes the four cases; run against Pages only after publication.

### B - Cross-tab privacy preferences

Stacked on A (af2aa7f). Eight failing production Playwright cases before the fix: stale
saving and Google link activation on Chromium/WebKit, with and without notifications.
Unit regressions reproduced delayed writes, retroactive saves and misreported private edits.
Resync controls on return and interaction. Check preferences before saving and at IDB put,
and gate external link activation without changing the query. A private edit stays private
for this reflection; a previously saved version remains in Journal. Missing preferences
default on, unreadable preferences fail closed. No rollback of an already issued IDB put:
localStorage and IndexedDB are not atomic together. Failed preference write feedback and
post-merge Pages checks remain separate. npm run check passed (920 tests, 106 files).
Live discovery: 64 cases including 12 new two-tab privacy checks.
Local production Playwright: 126/126 without retries across data erasure, persistence,
revision, consent, journal, storage boundaries and draft lifecycle (Chromium/WebKit).

### [2026-12-14] Pages incident - HTTP 200 with empty resources

Main 174f492 deployed with successful smoke (49163575258). Live 49171000596: 53/64;
10 of 11 failures included a zero-length JS response, one slow load. Repeat 49172746208:
0/64. Local fresh browser traces also showed empty vendor React, entry JS and CSS
(ETag "6b1f1811-0", cache-vie6368-VIE MISS then cache-vie6377-VIE HIT for entry/CSS).
The Pages artifact contains complete files. Later GETs still returned 200 with zero bytes
for CSS, manifest and sw.js. This is not a successful live acceptance.

Both browsers installed an empty module before the fix. Verify JS/CSS integrity on install,
avoid old unchecked cache keys, keep a working worker offline, and provide bilingual startup
recovery when scripts fail. No retry loop, cache wipe or deployment. Local npm run check
920 tests, startup/language 12/12, production matrix 64/64, tightened smoke 2/2,
PWA lifecycle 24/24 and retry isolation passed (temporary copy on 14174; 4174 occupied).
These changes do not fix the origin or recover an empty HTML response.

Follow-up: #33 merged before #34; #36 carries the remaining D delta to main.
Reconciled #35 with e473abb; npm run check and local deployed smoke passed.
Before the new deployment both live engines failed at startup again: empty HTML,
WebKit request 96D8:75298:292489:31EE6A:6B1F2226, ETag "6b1f1811-0".

### C - Unconfirmed privacy preferences

Based on 174f492. Three red hook tests and two red Chromium journeys reproduced missing
write feedback. Re-read the requested value, stay off locally while unconfirmed and
offer a scoped retry with focus return in Settings and onboarding. A matching write in
another tab resolves the warning. No browser-wide opt-out claimed after failed writes.

Six audit CLI tests initially timed out. VITEST_MAX_WORKERS=4 npm run check passed
(923 tests, 107 files). Initial WebKit timeouts opening Settings also affected old tests;
stopped the stalled combined run. Final production Playwright runs, one worker, no retries:
9/9 new Chromium, 9/9 new WebKit and 66/66 related regressions. EN/RO, both themes,
two tabs, simulated quota failures, independent retry and IndexedDB counts. Local only;
no change to Pages or live test selection.

### [2026-12-14] D - Let a chosen word stand on its own

Quick and Word Ladder: show chosen words once, put Done and Explore before optional fit,
and keep rejection distinct from a generated suggestion in Today, Journal and details.
Shared route predicate, unchanged save/eligibility, AI and crisis rules. Updated Quick
heading assertions in Safari adapters; no native device run claimed.

Red component and browser cases for direct choices and rejection. D alone on 174f492:
926 unit tests, 594/594 production browser cases with no retries. Stacked on green #33
to preserve both log entries: npm run check (929 tests), 600/612 initial browser pass,
12 WebKit click timeouts all passed separately with one worker and original timeouts.
Visual check at 320x568 EN/light and RO/dark. Live verification belongs to main, not D.

### [2026-12-14] E - Journal evidence and time windows

Based on a3a503a. Red tests: exact seven-day cutoff, unmatched selection, and unclear
time span in the mobile summary. Use contributing entry counts from each aggregate.
Show neutral occurrences, classified words and entries separately from all-time vocabulary.
Mixed evidence and removal covered. No persistence or crisis changes.
Check passed. Replaced manifest seed navigation after dev WebKit loaded English in RO
cases; isolated dev matrix 16/16, lint and full production Playwright 624/624, no retries.

### [2026-12-14] F - Reflection suggestions and fit scope

Main e8640db (#37): Pages and smoke 49290847714 passed. Live regression
49298721066 and independent Mac run both 64/64. F is not part of those live results.
Red: repeated words in three component cases and missing selection scope in Playwright.
Show each suggestion once. Keep match strength as the checkbox description. Distinguish
all words from a checked subset without changing persistence, crisis gates or AI handoff.
Fixed selected hint contrast (4.14:1 before). Tier-4 focus and keyboard checks, EN/RO
light/dark at 320px, npm run check (933 tests), lint, production Playwright 632/632
without retries. No native screen reader or physical device verification.

### [2026-12-14] G - Journal aggregation cleanup

Base 0031118. Three red summary contract cases. Replaced four-week, milestone,
per-model and sensation breakdowns with a single traversal for displayed metrics.
Preserved independent body observations, retained words and seven-day evidence.
Compared visible data with the old bundle: 40/40 matched (10 fixture sizes up to
5,000, four dates). At 5,000, median calculation time 0.31 to 0.10 ms locally
(11 batches of 100; synthetic input, not a page load measurement).
Migrated relevant assertions to the summary boundary, removed tests for unused
outputs. npm run check: 916 tests, isolation and budgets passed. Production Playwright
632/632 without retries including threshold changes after deletion and reload.

### [2026-12-14] CI - Pin the browser environment

Base 7cc62e8. Main 49315859211 spent about 34 minutes installing OS dependencies;
live 49332373078 timed out before tests on attempt one. Replace per-job browser and
apt installs with the official Noble image matching locked Playwright 1.65.0. Keep
publication outside the container, deadlines unchanged. New workflow contract red
then green, npm run check (916 tests). See release-quality-gates for update steps.

### [2026-12-15] Post-A-G audit and first pinned main deployment

978b955: Pages 49415943663 and smoke passed. Live 49423231968 and independent
Mac run both 64/64. Local synthetic browser probes reproduced ambiguous next-step
persistence, multi-word partial AI link contents, home saving copy and focus return.
See docs/audit-2026-12-15.md for reproduction and proposed contracts. No app changes.

### [2026-12-15] Pages CI routing

Manual timings, required hydration contract, two production shards, exact-tree
merge smoke and docs policy path. Missing merge evidence defaults to full.
Local check: 921 unit, 10 hydration contract, 26 production smoke. Shard
discovery: 326 + 326 = 652, identical to unsharded. See release-quality-gates.

### [2026-12-15] Explicit next-step confirmation

Red: four component cases and Chromium reproduced implicit saving after Back.
Only Keep passes the draft step to finish. Explicit skip copy in EN/RO; preserve
the chosen need, draft navigation and retry payload. No migration of old records.
npm run check (921 tests), focused production browsers 20/20, full production
Playwright 652/652 without retries. Covers reload, saving off and 320px layouts.

### [2026-12-15] Explicit words for Google AI Mode

Based on d16071d. Red: three component cases and a Chromium partial-fit repro.
With multiple suggestions, partial agreement alone no longer enables a link.
Preview the actual words before the link and in its accessible description.
Single-result partial, global yes, selected subsets, existing query and opt-out
remain intact. npm run check (924 tests), 12 focused production browser cases
including two-tab opt-out with/without notifications, full Playwright 660/660
without retries. Checked href locally without opening Google.

### [2026-12-16] Post-merge Pages verification

#43 exact-tree route 49747676038 passed in 3m59s. #42 changed base:
49747780314 ran both shards (14m47s, 14m50s), 19m28s including queue.
Both deployments and hosted smokes passed. c53283c: npm run check passed,
45/45 artifact files matched local dist and live bytes. Local Playwright
against Pages: 64/64 live plus 8/8 Google preview cases (temporary live
configuration, EN/RO light/dark, Chromium/WebKit, Google requests blocked).

### [2026-12-16] Saving preference and step return

Red: Chromium reproduced missing saving-off status and lost opener focus.
Home and empty Journal now describe the preference, not a failed save.
Step return focuses the opener without changing initial heading or support
handling. Production Chromium/WebKit: 16 focused cases at 320px plus 70
navigation, privacy and persistence regressions passed. Existing history
tested with saving both on and off. No storage or crisis policy changes.

### [2026-12-17] Romanian body suggestion labels

#44 deployment and smoke passed (49899813604). Red: session heading and
Chromium reproduced mixed case. Format Romanian body results at presentation
only, including recent and saved entries. Keep Google preview and query,
catalog, stored results, named routes and English unchanged. npm run check:
926 unit tests. Production Chromium/WebKit: 8 Google/label journeys including
reload plus 46 related regressions passed. No external Google navigation.

### [2026-12-17] Live Google preview regressions

#45 main f2524fa, deployment and smoke 50004532862 passed. Discovery red
(0/8 previews), then green (72 in five files). Shared production/live
Google spec, service workers blocked, no Google navigation. npm run check
passed. Local production 48/48; full discovery 334 + 334 with eight previews.
Local Playwright against Pages 72/72 in 8.8 minutes, no retries. No scheduled
or automatic workflow added. No product changes.

### [2026-12-17] Compatible Vite and semver remediation

Main b952aa1 (#46) deploy/smoke 50013322450 passed. Dependabot #33/#29/#26
still require incompatible glob/minimatch versions on the Workbox path.
Fresh npm audit also found critical Vite and moderate semver issues. Targeted
lockfile update: Vite 7.3.8, semver 6.3.2 and 7.8.6. No forced downgrade.
Full audit 6 to 4 moderate remaining; production zero before and after.
Strict clean install, npm ls --all, targeted outdated before/after, npm run
check (926 tests), language refresh, PWA 24/24 and local deployed smoke passed.
All 47 files from the #46 Pages artifact matched the updated local build.
See docs/dependency-security.md for advisory ranges and reassessment triggers.

### [2026-12-17] #47 public verification and reassessment

Main 33a9941: 50075372324 deploy and smoke passed. 47/47 public file hashes
matched the artifact. Live 71/72: Chromium Settings chunk HTTP 503 before
export. Isolated 3/3, fresh full run 72/72, no automatic retries. Original
trace in test-results/live; hashes in .reports/live-50075372324.json.
Additional synthetic probes in both engines: see docs/audit-2026-12-17.md
for recovery, reset, consent, attribution and journal issues. No product edits.

### [2026-12-17] #48 Settings recovery

Red: transient and persistent 503 both returned Home. Navigation marker tests
and Settings diagnostics also failed before implementation. Retry now resumes
Settings once using the existing tab history; Back avoids a reload. Warn about
unsaved changes. No draft persistence, automatic retries or worker changes.
The live storage tests now surface HTTP status and asset path on Settings errors.

Local: 928 unit tests, strict TypeScript for changed Playwright specs, production
102 navigation/storage/startup cases and 28 targeted cases (overlap on Google
opt-out). Includes 20 recovery/diagnostic cases in Chromium and WebKit. Hosted
deployment and live checks of the change require merge; no CDN fix claimed.

### [2026-12-17] #49 Verify preference reset after journal deletion

#48 deploy and smoke passed; 47/47 hosted files matched the Pages artifact.
A WebKit worker loaded a new #49 expectation mid-run against #48. Isolated
#48 journal rerun: 3/3. Use a pinned checkout for concurrent live tests.

Red: reset discarded both opt-outs and could not report incomplete cleanup.
Separate database deletion from verified preference cleanup. Retry only the
latter. Preserve privacy keys without writes, including when writes are blocked.
EN/RO confirmation and feedback; no changes to new-install defaults.

Green: npm run check (934 unit tests), strict TypeScript for changed browser
specs, 166 production Playwright cases across Chromium and WebKit. Includes 16
two-tab reset cases with and without notifications, EN/RO, light/dark, real
reload without reseeding, IndexedDB and localStorage assertions.

### [2026-12-17] #50 Neutral support messages

#49 deployed at 0144fd5; hosted smoke passed. Red: eight component cases
and two browser cases reproduced attribution of word choices. Changed EN/RO
messages only, not tier detection, links, focus or acknowledgment. Checked
unchecked body suggestions and direct choices. Explicit fit remains separate.

Green: npm run check (942 unit tests), strict TypeScript for the modified spec,
116 production Playwright cases across Chromium and WebKit. Isolate pinned
live worktrees outside the lint root (see lessons).

### [2026-12-17] #51 Separate word selection from explicit fit

#50 e7cac74 deployed; smoke and 72/72 pinned live regressions passed.
Red: checkbox changes inferred fit, including after revision; Playwright
observed an unsolicited pressed button. Rejection also lost its scope.
Keep selected words independent, clear stale answers and never carry rejected
choices into a changed result set. Preserve historical data; hide ambiguous
automatic answers at presentation only. New scoped answers record explicitFit.

Green: npm run check (956 unit tests), strict TypeScript for changed specs,
160 production Playwright cases and a 48-case revision rerun (8 additional
saving-off cases). Includes EN/RO, both themes, Chromium/WebKit, reload,
exact Google query and cross-tab opt-out. No schema migration.

### [2026-12-18] #52 Discreet exercise summaries

#51 5a81266 deployed; smoke and 72/72 pinned live checks passed.
Red: component tests and a 780-character Playwright note exposed private
text in list buttons. Remove previews from Journal and exercise lists;
show localized actions, dates and list positions. Keep all fields in detail.
Lowercase Romanian frequency labels only at display time.

Green: npm run check (957 unit tests), strict TypeScript for changed specs,
138 production Playwright cases plus 2 partial deletion retries, Chromium and
WebKit. Includes 320px, enlarged text, keyboard, 5,000 exercises and export.
Follow-up: synthetic multi-word named entries can show a singular relationship
label. Check real named routes before changing copy in #53.

CI follow-up: both browser shards timed out on a draft-navigation locator
that still used private note text. Locate the action instead and verify the
saved note in detail after discarding a different draft. All 36 additional
navigation cases passed locally, plus strict TypeScript and lint.

### [2026-12-18] #53 Automatic reflections and manual exercise saves

#52 b19f6d3 deployed; hosted smoke and 72/72 pinned live checks passed.
Red: missing saving disclosures and real Words route showing singular
“Cuvânt ales” for Fericit + Trist. Clarify automatic saving in EN/RO;
describe explicit local exercise saves before submission. Keep preference
failure announcements, storage behavior and statistics unchanged. Share
plural summary logic between Today and Journal.

Green: npm run check (957 unit tests), strict TypeScript for changed specs,
192 production Chromium/WebKit cases. New coverage: 320px, both languages
and themes, second tab without reseeding, IndexedDB before save and after
reload, and two named words through the actual route.

---

### [2026-12-18] PR #53 local demo

Recorded 312542e in Chromium. Verified the manual save notice and reopened the exercise with automatic saving off. Local draft only, pending approval.

---

### [2026-12-18] PR #53 demo publication

After approval, attached the draft to GitHub comment 7824739112. Verified inline playback in Chromium.

### [2026-12-18] #54 Seed Playwright preferences once

#53 3a1923a deployed; smoke and 72/72 pinned live regressions passed.
Red: four Chromium cases reproduced overwritten settings after reload,
including opt-out during onboarding and reset with notifications suppressed.
Dispose only the preference script after startup. Peer tabs navigate without
seeding. Reuse the same startup in localization and onboarding tests.
No product change.

Green: npm run check (957 unit tests), strict TypeScript for changed specs,
192 production Chromium/WebKit cases and 72/72 live cases with the new tests.

### [2026-12-18] Post-restart dependency recheck

#54 still draft, checks green; main still 3a1923a. Dependabot #26, #29
and #33 remain dev-only under vite-plugin-pwa. Latest workbox-build
7.4.1 requires glob ^11.0.1. No compatible fix in npm audit dry run;
skipped forced plugin downgrade. npm audit --omit=dev: 0 findings.

### [2026-12-18] #54 publication and maintenance review

Main 50d3dca: [Pages and deployed smoke](https://github.com/fabian20ro/emotid/actions/runs/50190784089)
and CodeQL passed. Public matrix 72/72 in 4.6 minutes, one worker, no retries.
Local check: 957 tests passed; policy rechecked after documentation cleanup.
Reviewed compact quick flow in Chromium/WebKit, EN/RO, both themes.

Separate live probes in both engines: after single deletion in another tab,
the original tab reopened a reflection and synthetic exercise text despite
empty corresponding stores. Not a stale write. See [review](docs/audit-2026-12-18.md).
Simplified plan, setup and recovery docs. No runtime fix in this iteration.

### Single deletion across tabs after #54

Red: four Chromium scenarios kept deleted details readable; two storage
tests required revision reconciliation and rollback. Single deletes now
commit a revision with the removal. Check keys before detail access and
filter cached histories on revision changes without invalidating unrelated drafts.

Green: npm run check (960 unit tests; initial JS 146,980 bytes gzip),
10 hydration contracts, 108 targeted production Playwright cases and a
separate final 12-case single-deletion run including focus and missed events
(overlapping coverage, Chromium/WebKit, zero retries). Strict spec type check
and lint passed. No changes to the hosted live matrix. Publication pending.

### [2026-12-18] #55 publication and privacy disclosures

Main 8c6e547: [Pages and deployed smoke](https://github.com/fabian20ro/emotid/actions/runs/50262984816)
and CodeQL passed. Live matrix 72/72 (4.7 min); separately 10/10 single
deletion cases on Pages, excluding injected read failure. No retries.

Red: missing Google and export descriptions in component tests; Chromium
RO/dark reproduced the missing switch description and 11px helper copy.
Associate both controls with visible EN/RO explanations, keep error priority,
and increase switch explanations to 0.875rem. No export or search logic change.
Local check: 962 unit tests, strict privacy spec type check, release consistency
and 82 production Chromium/WebKit cases without retries. Verified one download
and no HTTP requests during export. Browser semantics, not native speech.

### [2026-12-18] Optional fit and offline guidance

Main #56 3d5df56: [Pages and deployed smoke](https://github.com/fabian20ro/emotid/actions/runs/50294633589)
and CodeQL passed. Public matrix 72/72 in 4.7 min, no retries. Separately
verified Google and export description associations in eight live browser,
language and theme combinations at 320px.

Red: Chromium RO/dark reproduced the universal offline promise and the
instruction to choose a positive fit. Revised EN/RO text only; no changes
to support, fit eligibility, consent, query templates or navigation.
Green: npm run check (962 unit tests), strict TypeScript for the new spec,
132 local production browser cases and 24 PWA cases without retries.
Checked compact RO/dark rendering. New EN/RO x theme tests cover connection
changes on Support and Back focus with all three answers still unselected.
After publication run optional-guidance separately from the live matrix.

### [2026-12-18] #57 publication and four-role review

Main bb238d1: [Pages and deployed smoke](https://github.com/fabian20ro/emotid/actions/runs/50329546329)
and CodeQL passed. Public matrix 72/72 in 4.7 min plus optional-guidance
16/16 without retries. Four agents independently proposed two changes each,
then rated all eight. Verified the 32 scores and [review](docs/cross-review-57.md)
against live and loopback probes. No product changes.

### [2026-12-18] Group-level partial fit (review B)

Red: EN/RO detail tests and RO dark Chromium showed partial fit applied to
unselected suggestions. Compact review also exposed silent three-word
truncation; a failing heading test captured the missing remainder count.
Presentation now separates the original suggestions from the group answer
and marks omitted words in Today and Journal. Named routes, single results,
selected IDs and unknown legacy routes keep their previous meaning.
No data rewrite, analytics, Google or safety policy change.

Local check: 969 unit tests and 147,182 initial gzip JS bytes. Strict spec
type check passed. Inspected Today, Journal and detail at 320px in RO dark.
Final local production Playwright: 126/126 Chromium and WebKit cases without
retries, including 16 group-fit cases (zero/one selection, EN/RO, both themes).
After deployment run group-fit separately from the standard live matrix.

### [2026-12-18] Word Ladder confirmation (review E)

#58 deployed at 5a6e42e. CodeQL, Pages smoke, 72 live regressions and
16 separate live group-fit cases passed.
Red: Chromium and WebKit announced only Sad for four answers. Revisiting
Happy also hid Sad in the component test. Both actions now derive their
label and completion from the same ordered selection, preserving the
traversed path and replacing a repeated ID once. The journal preview
silently omitted the fourth word; a failing heading test led to reusing
the +N convention for non-rejected Word Ladder summaries. No storage change.

Local check: 970 unit tests, policy, build and performance gates passed.
Strict spec type check passed. Inspected RO dark Chromium at 320px with
four words and separately with two long phrases plus Vulnerabil.
Production Playwright: 284/284 targeted cases without retries, including
eight confirmation cases (EN/RO, both themes, Chromium/WebKit, 320/393px)
also run in isolation. After deployment repeat the confirmation cases on
Pages in addition to the live matrix.

### [2026-12-18] Body Compass observation and keyboard flow (review H, A)

Red: Chest / Pressure / Mild offered to keep an observation with saving off.
Both browser engines also lost focus after area selection; component tests
covered losing focus on Back. Use the existing Continue without saving
action label, neutral EN/RO guidance and the shared visible-focus helper.
Continuing opens Reflection; leaving returns to the route chooser. Keyboard
tests cover the next option, Back and returning to an edited signal.

A second red case: enable saving in another tab after private completion,
then go Back and review the same signals. The label incorrectly offered
to keep a still-private observation. Use the effective reflection state on
revision. Both engines verified zero records after finishing. No changes
to scoring, persistence or crisis policy. RO dark at 320px exposed touching
actions; separated them and rechecked the heading, controls and exit.

Final local check: 972 unit tests, policy, build and performance passed.
Strict type checks for both specs; 808/808 production Playwright cases
without retries, including 26 new Chromium/WebKit cases. Baseline #59
(329dfd0): CodeQL, Pages smoke, 72 live regressions and 8 separate Word
Ladder confirmations passed. After deployment repeat the live matrix and
the Body observation choices and private two-tab tests separately.

### [2026-12-18] Private Today preview (review D)

Red: the latest reflection was displayed without a choice even with saving
off. Today now waits for an explicit keyboard or pointer action. No date,
word or relationship in the collapsed DOM. Hide on page exit, background,
remount and a different latest ID. Journal access remains independent.

Red in Chromium and WebKit: with notifications suppressed, deleting from
another tab during a held presentation import still exposed the cached word
when the import resolved. Check the durable key after the import, not in
parallel. Also covered closing while pending, failed key lookup and a failed
chunk. No schema, account, preference, analytics or network service added.

The hydration marker now waits for the collapsed control, not disclosure.
Inspected RO dark 320px and EN light WebKit. Prepared G (#62) in the active
plan; its answer semantics are unchanged in this PR.

Local: 972 unit tests and project gates, strict spec checks, 10 hydration
contracts and 8 Google preview cases in live configuration on loopback.
First full run exposed four stale implicit-preview expectations. Updated
the rejected-choice journey; final production run 820/820 without retries.
Baseline #60 (faeef87): CodeQL, Pages smoke, 72 live regressions and 26
Body Compass cases passed from the deployed revision. After merge repeat
the matrix and Today privacy checks; keep chunk interception local.

### [2026-12-18] Reversible fit answers (review G)

Red: four component cases and both mobile engines kept the same answer
pressed after a second activation. Derive the next answer once in chooseFit;
the draft and immediate save use the same value. Withdrawing does not
deselect words or restore a need or step discarded by rejection.

Checked EN/RO, both themes, keyboard and touch, none/one/all words, Today
after reveal, Journal after reload, patterns, Google gating and saving off.
Delayed acknowledgment and failed-write retry tests reload before Done so
a later write cannot mask a stale answer. Inspected RO dark 320px focus.
No new persisted state, policy changes or query changes.

Baseline #61 (58a2737): CodeQL, Pages smoke, 72 live regressions and 8
Today privacy checks passed. Local gates passed, including strict checks
of changed specs, 980 unit tests and 850/850 production Playwright cases
without retries. After merge repeat the live matrix and withdraw-fit;
keep delayed/failing write injection local.

### [2026-12-18] Recover after a failed IndexedDB open (review C)

Red: both repositories reused a rejected opening promise. Chromium and
WebKit on isolated #62 still reported a failed save after storage recovered.
Concurrent callers now share one attempt; the next operation can reopen
after failure. Metadata setup exceptions and aborts close the connection.
Blocked upgrades and invalidated tabs remain closed to further operations.

Second red: even after a successful retry, Today still reported unavailable
history. Reuse the initial read after a successful write in error state.
Only a complete successful read clears that error. Tested late reads after
clear, missed opt-out, stale writes and failed rereads. No schema change,
automatic retry loop or data reset.

Verification: project gates, strict spec type check, 994 unit tests,
10 hydration contracts and 860/860 production Playwright tests without
retries. Both engines also preserved a previous reflection alongside the
new one before reload. Baseline #62 (414991a): CodeQL, Pages smoke,
72 live regressions and 26 withdrawal checks passed.

### [2026-12-18] Post-#63 live verification and independent review

Pages deployment 8674564717 matched 3cce62d. CodeQL, Pages and deployed
smoke passed. Live Playwright: 72/72 in 4.7 min, Chromium and WebKit,
no retries. Production build and 10 local storage-open recovery cases passed.

Four AI roles proposed eight changes and independently scored all eight.
See [cross-review-63](docs/cross-review-63.md) for scores, scope and test plans.
Separate local probes in both engines reproduced an unsaved revision in
Journal and stale text during delayed deletion reconciliation. Start with
confirmed history, then gate disclosure on reconciliation. No runtime changes.

### [2026-12-18] Keep pending and failed revisions out of history (review E)

Red: Chromium and WebKit showed Sad instead of Happy after the second
write failed and the user backed out. Removed the active-session overlay
from App. Journal, details and Today now read the same confirmed records.
The editor still owns its retry. Tests cover failure and retry across
reload, one row only, and updating an open list on delayed acknowledgment.

Passed: npm run check (994 unit tests), strict spec type check, 10 hydration
contracts and 180 targeted production Playwright cases across both engines
without retries. Review B (missed deletion on journal entry) remains next.

### [2026-12-18] Verify each history source before Journal disclosure (review B)

Red in Chromium and WebKit: after missed peer deletion, a held read still
exposed the reflection and, separately, the dated exercise button. Reused
the existing checks per navigation and store. Hide pending summaries and
rows without blocking the other source. No polling or database changes.

Playwright controls read completion in two tabs, including missed events,
late results across visits and a failed check. Existing notification and
draft cases retained. Passed npm run check (994 unit tests), strict spec
type check, 10 hydration contracts and 190 targeted production Playwright
cases with zero retries. Next: review H and D, clarity at completion.

### [2026-12-19] Clarify private completion and pending needs (review H and D)

Red: Chromium still offered Keep this step with saving off in all four
language/theme combinations. Quick and map tests found no accessible
description of the need on return. Private steps now have one exit without
saving. When saving is enabled, the chosen need is visible and removable
beside Done, which regains focus. No new state or storage format.

Passed npm run check (997 unit tests), strict draft-navigation type check,
242 targeted production Playwright cases without retries, including RO/EN
light/dark in Chromium and WebKit, keyboard removal, contrast and reload.
Inspected 320px RO dark and EN light captures. Next: accessible map axes.

### [2026-12-19] Offer native sliders alongside the affect map (review A)

Red: no slider alternative. Both modes now share placement, suggestions
and explicit word selection. The draft keeps the mode across revision.
Midpoint is explicit. Slider changes do not scroll focus away. Playwright
found disabled primary text at 3.94:1 on light; darkened the shared ink.

Passed npm run check (998 unit tests), strict slider spec type check and
206 targeted production Playwright cases with zero retries. Checked RO/EN
light/dark in Chromium and WebKit; inspected 320px RO dark and EN light.
No physical speech or gesture claims. Baseline #66 Pages smoke and CodeQL
passed. Next: equal presentation of multiple meanings.

### [2026-12-19] Give multiple meanings equal visibility (review G)

Red: both word orders and a missing first description failed. Multiple
results now offer independent, initially closed native disclosures for
available descriptions. Single meanings stay visible during exploration.
Needs and body context remain distinct. No change to storage or Google.

Passed npm run check (1001 unit tests), strict word-ladder spec type check,
250 targeted production Playwright cases without retries, including both
orders on Chromium and WebKit in RO/EN light/dark at 320px. Inspected RO
dark and EN light captures. Baseline #67 Pages smoke and CodeQL passed.
Next: exercise detail Back/Forward, page and focus restoration.

### [2026-12-19] Restore exercise detail navigation (review F)

Red in both engines: browser Back skipped the exercise list. A second red
showed page drift after paging elsewhere before Forward. Store only the ID
for detail navigation, verify before disclosure, derive the page from the
verified record and return focus by ID. Preserved pagination summary focus.

Passed npm run check (1001 unit tests), strict exercise spec type check,
328 targeted production Playwright cases without retries. RO/EN light/dark,
320px, both Back controls, Forward, draft retention and 5000 exercises.
Two-tab tests monitor transient disclosure after deletion with and without
notifications. Next: verify release and reassess after the review cycle.

### [2026-12-19] Verify #69 and reassess priorities

Pages 50484203587 published 9c715f6; deployed smoke and CodeQL passed.
72 live regressions passed, plus 52 local production Playwright cases
(exercise readback, pagination and single deletion). Four AI reviewers
proposed and scored eight changes. Independently probed each in Chromium
and WebKit. See docs/cross-review-69.md. Next: keep private drafts private
before first completion, then protect retries across a full data clear.

### [2026-12-19] Keep private starts private (review B)

Red: workflow test and six Chromium two-tab cases reproduced reactivation
before first completion. Bind privacy at route entry or first quick choice,
retain it across changes, and still check opt-outs at write time. EN/RO
status describes this reflection rather than the current global preference.

Passed npm run check (1003 unit tests), strict TypeScript for changed specs,
language refresh, 10 hydration checks and 284 targeted production Playwright
cases without retries. Includes 24 two-tab cases with/without notifications,
words, body and quick (quick in RO/EN light/dark). Checked zero records,
then one for a fresh reflection. Next: review E, retry after erasure.

### [2026-12-19] Guard first-open recovery after erasure (review E)

Red: both repositories and Chromium accepted a pre-clear draft after the
first open failed and a second tab cleared data without notifications.
Snapshot a per-database clear UUID before opening. On recovery, require
the IndexedDB epoch to be pristine or match that snapshot. Only mirror
committed clears. Missing or stale proof after a previous clear can require
reload even without a new deletion. The prompt describes that uncertainty;
exercise errors now use localized copy instead of browser exceptions.

Passed npm run check (1008 unit tests), strict TypeScript for the changed
spec and 242 targeted production Playwright cases without retries, including
both databases, a fresh save after reload and ordinary retry without erasure.
Next: Plutchik target overlap and interpretation parity (H and A).

Release process: #70 was pushed directly by mistake; user accepted that
exception only. #71 uses a no-track branch and explicit destination refspec.

### [2026-12-19] Separate Plutchik targets and preview all meanings (review H and A)

PR #70 merged at 62649d4. Pages run 50511134871 and its smoke passed;
72/72 live regressions passed from an isolated checkout of that SHA.

Red: Chromium and WebKit overlapped four button pairs at 320/360px.
Trust + sadness preview omitted sentimentality. Switch to a two-column
grid below 336px of available content, space the wheel positions, keep
the same buttons and order. List all meanings equally in both languages.
Contrast and full visibility checks caught muted preview text and edge
clipping. Reduced-motion resizing exposed transient target overlap.

Passed npm run check (1009 tests), strict TypeScript for changed specs,
204 targeted production Playwright cases without retries, 10 repeated
resize cases and a keyboard probe of all 28 pairs per engine.
Next: optional private quick reflection (review D).

### [2026-12-19] Offer one quick reflection without saving (review D)

Red: missing action in both languages and four Chromium language/theme cases.
Reuse the private check-in path only for this choice; show both actions
together after selection unless saving is already off for this reflection.
No new preference or dialog.

Passed npm run check (1012 unit tests), strict TypeScript for changed specs
and 978 production Playwright tests without retries. RO/EN light/dark at
320px, touch and keyboard, support, previous history after reload, zero
session writes through feedback and need selection, unchanged second-tab
preference and one write on the next ordinary check-in. Next: review F,
finishing an explicit map placement without choosing a label.

### [2026-12-19] Keep an explicit map placement without a word (review F)

#72 at 0c8333b: Pages 50531355949, deployed smoke and 72/72 live cases passed.
Red: workflow refused explicit center; mobile action absent. Reuse the primary
action for a placement until a word is selected. No inferred results, fit or
pattern contribution. The deployed decoder rejected a new outcome discriminator
but accepted the additive coordinates. Older tabs need a refresh for the summary.

Passed npm run check (1013 tests), strict TypeScript for the spec, and 206/206
targeted production Playwright cases without retries. Both engines, EN/RO,
light/dark: keyboard, touch, private mode, disclosure, journal detail and export.
Next: review G, explain what happens to unsaved exercise text during deletion.

### [2026-12-19] Explain exercise deletion and focus save confirmation (reviews G and C)

#73 at b65d6ff: Pages 50536831117, deployed smoke and 72/72 live regressions passed.
Red: missing draft disclosure, focus on body after saving in Chromium and WebKit.
Explain retained unsaved text only for exercise collection deletion, never for a
pending save or discard. Keep existing deletion semantics. Focus the described
Saved heading on success only if focus was lost; no duplicate live region.

Passed npm run check (1013 tests), strict TypeScript for the changed spec and
332 targeted production Playwright tests without retries. EN/RO light/dark at
320px, Enter to save, visible focus, Tab to Done, cancel, preserved text and
delayed acknowledgment with an open dialog. Unit coverage includes failed deletion.

### [2026-12-20] Recheck Workbox advisories after #74

Pages run 50612048615 published 8122446. Deployed smoke and 72/72 isolated
live regressions passed. Clean npm ci, npm ls, npm run check (1013 tests),
24 PWA cases, retry isolation, local deployed smoke, language Fast Refresh
and 25 performance cases passed.

Dependabot #33/#29/#26 remain open. npm audit: zero production, four moderate
full-tree entries. Neither audit fix nor targeted update dry runs found a
compatible fix for the affected copies. See docs/dependency-security.md.

### [2026-12-20] Interdisciplinary review after #75

Docs-only 0077f5c skipped deployment as expected (50618143639). Pages still
served 8122446; 72/72 fresh live regressions passed, including PWA smoke.
Four independent AI reviewers scored eight proposals. Local browser probes,
evidence limits and implementation sequence: docs/cross-review-75.md.
First: preview the existing Google query exactly, without changing its content.

### [2026-12-20] Preview the exact Google question and lock pending steps (H and D)

Red: three unit failures and four Playwright failures across Chromium/WebKit.
Read the visible and accessible preview from the existing URL. Compared both
localized prompt pairs and the URL builder with 0077f5c: unchanged. Disable step
options during submission; on failure the user can return and edit again.

Passed npm run check (1014 tests), strict TypeScript for changed specs and
346 targeted production Playwright cases without retries. EN/RO × light/dark,
320px previews, no requests to Google before activation, partial fit, delayed
write acknowledgment and journal readback after reload. Next: cross-tab revisions.

### [2026-12-20] Revalidate corrected journal records across tabs (review A)

#76 at 6f28156: Pages 50627760706, deployed smoke and 72/72 fresh live cases passed.
Red: stale detail after rejection on both engines with and without notifications.
Separate transactional edit marker, validated row refresh, fallback for missed
edits. Only patch existing records. No schema change or broadcast of journal data.
Extra tests caught a retained ID after deletion and unnecessary local rereads.

Passed npm run check (1020 tests), strict TypeScript for both changed specs,
322 targeted production Playwright cases plus 10 hydration checks without retries.
Two tabs, EN/RO × light/dark, summary threshold, Today, old clients, reordered
reads, rollback and a single edit without full reload at 5000 sessions.
Next: decide how explicit partial answers contribute to summaries (review C).

### [2026-12-20] Keep explicit partial fits out of word summaries (review C)

#77 at 9feb27f: Pages 50675372542, deployed smoke and 72/72 live regressions passed.
Red: two unit tests plus Chromium and WebKit counted a checked partial word
as the third eligible entry. Use the existing relationship classification
for vocabulary and weekly valence. Preserve individual words, body observations
and legacy checkbox-derived answers. No stored data or external links changed.

The first browser test incorrectly expected numeric valence from body suggestions.
Check the two thresholds independently, including classified history fixtures.
Passed npm run check (1021 tests), strict TypeScript for the spec, and 180
production Playwright cases without retries, EN/RO × light/dark on both engines.
Next: restore focus in the journal and word ladder (review B/G).

### [2026-12-20] Restore Journal and Word Ladder focus (review B/G)

#78 at 7fa6505: Pages 50678343464, deployed smoke and 72/72 live regressions passed.
Red: one unit and six browser cases reproduced lost focus and a stale page.
Resolve the verified session ID once after revalidation. Both Back paths restore
the row; missing rows retain heading focus. Explicit word choices transfer lost
focus to Continue without submitting. Respect the scrollable content bounds.
Controlled delayed exercise reads exposed a second race in both engines:
choose the page independently and reveal a still-focused row after layout changes.

Passed npm run check (1023 tests), strict TypeScript for changed specs, eight
controlled race runs and 312 production Playwright cases without retries.
Next: partial export when preferences are inaccessible (review F).

### [2026-12-21] Export journal when preferences are unavailable (review F)

#79 at 4473818: Pages 50683217221 and deployed smoke passed. Live 71/72:
BodyRegionMap module returned HTTP 503 before Google preview. Direct recheck
returned JavaScript with HTTP 200; independent full rerun passed 72/72.

Red: three unit and four browser failures. Blocked storage getter prevented
downloads; failed reads silently supplied defaults. Snapshot preferences once
or mark them unavailable in JSON and EN/RO feedback. Both validated journal
stores remain required. Normal v3 files retain their shape.

Passed npm run check (1026 tests), strict TypeScript for the new spec and
228 production Playwright cases without retries, including same-tab recovery.
Next: verify deployment, then reassess Google eligibility copy (review E).

### [2026-12-21] Cross-review after #80

Pages 50687715254 deployed 8486557, smoke and 72/72 live regressions passed
without retries. Four independent perspectives, eight proposals, 32 scores.
Local probes confirmed a blocked body route after one simulated 503, a late
download after Back and, in both engines, a clipped recent reflection.
See docs/cross-review-80.md. Next: journal intent in exploration (C/G).

### [2026-12-21] Journal intent in exploration (review C/G)

Red: two unit failures and six browser failures. Share the pending need,
removal and accessible Done action across result and exploration. Lock choices
while saving; omit the journal preview for private reflections. Explain what
checking a word means in EN/RO without altering Google eligibility or queries.

Passed npm run check (1027 tests), strict TypeScript for changed specs and
470 production Playwright cases without retries. Both engines, EN/RO, both
themes, reload, private flows and Google preview. Checked 320px rendering.
Next: isolate BodyRegionMap failures and preserve the textual route (review A).

### [2026-12-21] Body map recovery (review A)

Pages 50692899122 deployed af5cecd; smoke and 72/72 live regressions passed.
Ten Playwright cases reproduced the route failure on an isolated map 503.
Recover locally with the existing list, a localized status and preserved
signals and keyboard focus. No retry loop. The original 503 cause is unknown.

Passed npm run check (1027 tests), strict specs, 152 production browser
cases and 24 PWA cases without retries, including offline map activation.
Back and reopen at 320px in both engines: one request, no overflow.
Next: prevent delayed exports after leaving the screen (review F).

### [2026-12-21] Cancel pending exports on exit (review F)

Pages 50696839482 deployed 9b02877; smoke and 72/72 live regressions passed.
Red: missing warning in the unit test and four late download attempts after
browser or in-app Back. Tie the export signal to Privacy, announce the rule
in EN/RO and check cancellation before creating a Blob. Reads may finish;
downloads already handed to the browser are unaffected.

Passed npm run check (1028 tests), strict specs and 332 production browser
cases without retries. Both engines, both themes, both languages, re-entry
with outstanding reads and exactly one fresh complete or partial download.
Next: vocabulary progress and recent reflection visibility (review B/D).

### [2026-12-21] Vocabulary progress and recent reflection visibility (review B/D)

Pages 50701499010 deployed 7bb51cb; smoke and 72/72 live regressions passed.
Red: one unit and four browser failures. Both engines showed a missing step
description and 64px of clipping. Reuse visible progress as the bar name
and prompt description. Reveal the revalidated preview with nearest scrolling
only when clipped below main and focus and scroll have not moved.

Passed npm run check (1028 tests), strict specs and 194 production browser
cases without retries. Both engines, EN/RO, both themes, restart, touch,
keyboard, delayed reads and privacy regressions. Screen reader audio untested.
Next: review partial-fit Google wording without changing the query (E).

### [2026-12-21] Partial-fit Google wording (review E)

Pages 50795042719 deployed 851ee8b; smoke and 72/72 live regressions passed.
Red: one unit and eight browser failures for missing context. Explain the
standard first-person wording only after Partly, in the existing description.
No query, eligibility or warning changes. Keep new scenarios in a separate
spec to preserve the bounded live matrix.

Passed npm run check (1028 tests), strict spec types and 184 production
Playwright cases without retries. Both engines, EN/RO, both themes, 320px
screenshots and exact URL checks before and after switching to Yes.
Next: prototype optional need provenance for multiple emotions (review H).

### [2026-12-21] Optional need sources (review H)

Pages 50800900029 deployed 5b1342d; smoke and 72/72 live regressions passed.
Red: a unit test and both browser engines lacked the disclosure. On request,
show the current words associated with each suggested need for multi-result
exploration only. No new associations, preselection or persistence changes.

Passed npm run check (1029 tests), strict specs and 314 production browser
cases without retries. Both engines, EN/RO, both themes, 320px screenshots,
shared and distinct sources, filtering and Happy + Sad attribution.
Next: verify deployment, then reassess compatible dependency fixes and review.

### [2026-12-21] Cross-review after #86

Pages 50825223290 deployed c93af76. Smoke and 72/72 live regressions passed
without retries. No compatible fixes for three moderate development alerts;
production audit clean. Four independent reviewers, 32 votes and local
browser probes in docs/cross-review-86.md. Next: map hit testing and focus.

### [2026-12-21] Affect map targets and focus (review B/E)

Red: clearing lost keyboard focus; pointer tests missed Excited and found
only two distinct centers for three suggestions around Content and Relief.
Paint expanded targets below markers, offset coincident dots only in the
view, ignore crosshair hits and focus the active placement control on clear.

Passed npm run check (1030 tests), strict specs and 318 production cases
without retries after correcting the keyboard focus test. Both engines,
EN/RO, both themes, mouse, touch and keyboard. Additional local hit-test
probe: 114/114 centers per engine. Next: lock edits during finalization (D).

### [2026-12-21] Lock reflection edits during finalization (review D)

Pages 50832337631 deployed db74590; smoke and 72/72 live regressions passed.
Red: a unit test and ten browser cases found enabled controls during finish.
Disable the word and fit fieldsets only during finalization, including retry.
Keep automatic saves editable and unlock after a failed finish on return.

Passed npm run check (1032 tests), strict spec types and 324 production
Playwright cases without retries. Both engines, EN/RO, both themes, delayed
acknowledgments, failed writes, retry, write counts and journal reload.
Next: clarify group fit responses for unchecked suggestions (review G).

### [2026-12-21] Explicit group fit answers (review G)

Pages 50843735338 deployed d6342eb; smoke and 72/72 live regressions passed.
Red: one unit test and eight browser cases failed on missing group labels.
Use All / Some / None only for multiple unchecked suggestions. Some does
not select individual words, count them as confirmed or enable Google.

Passed npm run check (1033 tests), strict spec types and 392 production
Playwright cases without retries. Both engines, EN/RO, both themes, 320px
layout, journal reload, summary thresholds, withdrawal and Google preview.
Next: clarify pending needs and unconfirmed steps before finishing (C + H).

### [2026-12-21] Reflection finish preview (C + H)

Pages 50859856043 deployed 2b7077d; smoke and 72/72 live regressions passed.
Red: three unit failures and two browser failures before adding previews.
Share the removable journal need across all exits. After Back, describe
the omitted step and offer review without saving it implicitly. Keep
private sessions free of journal promises. No persistence changes.

Initial JS exceeded the gzip budget by 46 bytes. Load export with privacy
instead of startup: 149771/150000 bytes, thresholds unchanged.
Passed npm run check (1034 tests), strict spec types and 340 production
Playwright cases without retries, Chromium/WebKit, EN/RO, both themes.
Covered keyboard focus, 320px, private mode, reload, retries and export.
Next: reconcile newly committed sessions across tabs (F).

### [2026-12-21] Cross-tab session creation (F)

Pages 50866624362 deployed 1266699; smoke and 72/72 live regressions passed.
Red: empty peer journal in both engines with and without notifications.
Unit tests also reproduced missed hydration and out-of-order local completion;
both browsers confirmed the ordering bug before the final correction.
Extend the existing atomic edit marker to creations. Merge confirmed rows
by identity and timestamp, ignore superseded reads, retain edit-only handling
for ordinary updates. No polling, schema migration or session text in messages.

Passed npm run check (1036 tests), strict changed spec types, initial JS
149880 bytes gzip. Production Playwright 310/310 plus 48/48; one initial
WebKit debugger parent error with three workers, then 3/3 isolated and
48/48 with two workers. Six new cases repeated 36/36 with one worker.
Next: refresh seven-day evidence on expiry, foreground and peer arrivals (A).

### [2026-12-21] PR #91 save recovery test correction

Both CI shards and both local browsers reproduced J6 failing at base save:
the second global put now writes lifecycle metadata. Share a session-only,
one-shot fault across Playwright, Android and iOS. Other counted session
faults already filter by store. No application changes.
Passed npm run check (1036 tests), strict spec types, 186/186 production
browser tests and the Android J6 adapter in mobile Chromium EN/RO.

### [2026-12-22] Rolling journal evidence (review A)

Pages 50914994379 deployed 30e3df0; smoke and 72/72 live regressions passed.
Red: a frozen journal clock kept expired counts and excluded a newly synced
map entry in Chromium and WebKit. Unit test reproduced first expiry at 1 ms.
Calculate the next valence boundary during aggregation. Refresh on that
boundary, session changes, visibility return and pageshow. No polling.
Keep vocabulary and body observations all-time and the three-entry minimum.

Passed npm run check (1038 tests), strict spec types, 190/190 production
Playwright cases and 32/32 single-worker repeats, EN/RO light/dark.
Next: restore initial JS headroom (149876/150000 gzip bytes).

### [2026-12-22] #94 Startup JS headroom

Pages 51050141430 deployed #93 (3ccdb5b); smoke and 72/72 live cases passed.
Red: guard missed a shared Motion import; 8/8 production onboarding/map
cases requested vendor-motion. Keep MotionConfig local to lazy BubbleField.
Use CSS entrances only with no motion preference for onboarding, suggestions
and confirmations. Guard static imports; retain offline precaching.

Before -> after, unchanged budgets (bytes): initial gzip 149876 -> 109360,
entry gzip 49082 -> 49014, production assets 951972 -> 950640.
Five production mobile-performance runs per revision (Chromium proxy, SW
blocked): startup decoded bytes 525420 -> 403016, JS requests 4 -> 3.
Median ms: startup 56 -> 51, Body 46 -> 47, Affect 332 -> 332, Words
49 -> 49, Plutchik 330 -> 330. No Motion request on these paths after.
Timings diagnostic only, not a physical-device speed claim.
Passed npm run check (1039 unit tests) and strict Playwright spec types.

### [2026-12-22] Dependency review after #94

Pages 51079253125 deployed 1533dc9. Smoke and 72/72 live cases passed.
npm found one high beyond the two open Dependabot alerts. Update only
jsdom's parse5 to 8.1.1 and its entities to 9.0.0. High cleared; four
moderate npm entries remain on Workbox. Production zero. No forced fix.
Passed npm ci, npm ls --all, npm run check (1039 unit), 36/36 production
Playwright smoke, lazy routes and startup cases without retries.
Initial JS unchanged at 109360 gzip bytes. See docs/dependency-security.md.

### [2026-12-22] Cross-review after #95

Pages 51093503949 deployed b64e19c. Smoke and 72/72 live regressions passed.
Four independent AI reviews and eight proposals scored by all four.
Checked all eight on the local production build in Chromium and WebKit.
See docs/cross-review-95.md. Map ranked first; prioritize the stale export
after concurrent deletion, reproduced with and without notifications.
No product changes.

### [2026-12-22] #96 Guard export against concurrent deletion

Red: both browsers reported success after peer deletion in either collection,
including missed notifications. Reset without notifications also escaped.
Capture the deletion marker with each collection, then recheck both markers
and epochs after serialization. Abort before serialization on navigation.
Single deletion allows explicit retry; reset retains the reload boundary.
These are independent databases, not an atomic lock through download.

Passed npm run check (1043 unit), strict spec types, 226/226 production
Playwright cases, 24/24 single-worker repeats without retries. Original
opposite-collection delay probe: zero downloads in Chromium and WebKit.
Next: map overlap resolution (review F).

### [2026-12-23] #97 Nearest displayed map target (review F)

Pages 51187627746 deployed 719f01d; smoke and 72/72 live cases passed.
Red: two scaled overlap unit cases and all 16 browser variants failed.
At SVG (413,83) the last painted hit area selected elated over Excited.
Resolve transparent hits by displayed distance, first in map order on
ties. Preserve visible dot activation, placement, radii and suggestion ranking.
Passed npm run check (1046 unit), strict spec types, 254/254 production
Playwright cases and 32/32 single-worker repeats without retries, covering
mouse, touch, Tab, Space and Enter in RO/EN light/dark on both engines.
Next: distinguish Plutchik inputs from the suggested blend in Journal (C).

### [2026-12-23] #98 Original Plutchik choices in Journal (review C)

Pages 51196469395 deployed 422befd. Smoke and 72/72 live cases passed.
Red: a rejected blend unit case and all 16 browser variants omitted inputs.
Show bilingual saved selections in order before the interpretation when
Plutchik results do not already list them. Preserve rejection and legacy
labels. No schema, export or analytics changes.
Passed npm run check (1051 unit), strict spec types, 270/270 production
Playwright cases and 32/32 single-worker repeats without retries, covering
accepted and rejected blends, reload and language changes RO/EN light/dark.
Next: align browser Back with Body Compass steps (review H).

### [2026-12-23] #99 Body Compass step history (review H)

Pages 51295104025 deployed 227d53e. Smoke and 72/72 live cases passed.
Red: Back from intensity exited the route in all eight browser variants.
Validate step names in navigation snapshots; keep region and sensation in
the in-memory draft only. Browser and header Back share history. Re-enter
the region picker on commit or discard to prune stale Forward entries.
Both engines also reproduced a blank step after removing a signal under
edit. Prune that branch while preserving unrelated drafts.
Passed npm run check (1052 unit), strict spec types, 344/344 production
Playwright cases and 40/40 single-worker repeats without retries.
Next: preserve compatible pending steps between Yes and Partly (review D).

### [2026-12-23] #100 Preserve pending steps across fit corrections (review D)

Pages 51328489913 deployed f4d54bf (#99). Smoke and 72/72 live cases passed.
Two unit and 16 browser cases reproduced the missing warning before the fix.
Keep the draft only between Yes and Partly with unchanged words. Rejection,
withdrawal and word changes clear it. Only explicit confirmation saves it.
Passed npm run check (1057 unit), strict spec types, 428/428 production
Playwright cases and 32/32 single-worker repeats without retries.
Next: restore category focus on returning to the root of Word Ladder (review B).

### [2026-12-23] #101 Return focus to the Word Ladder category (review B)

Pages 51355205110 deployed 61ec0bc (#100). Smoke and 72/72 live cases passed.
Two unit and eight browser failures reproduced lost or misdirected focus.
Back one level now focuses the category just exited after its button mounts.
Entry, forward navigation, selection and completion keep their existing behavior.
Passed npm run check (1058 unit), strict spec types, 230/230 production
Playwright cases and 24/24 serial repeats without retries.
Next: synchronize journal exercises across tabs despite missed notifications (review A).

### [2026-12-23] #102 Synchronize journal exercises across tabs (review A)

Pages 51364762756 deployed ef0722a (#101). Smoke and 72/72 live cases passed.
One IndexedDB test exposed overwrites; four browser cases reproduced missing
exercises. The only writer generates a fresh UUID. Use guarded creation and
the existing decoded history subscription, including missed revision recovery.
Verified ordering, deduplication and a stale read arriving after deletion.
Passed npm run check (1059 unit), strict spec types, 338/338 production
Playwright cases and 18/18 serial repeats without retries.
Next: reassess remaining dependency alerts for compatible fixes.

### [2026-12-23] Dependency review after #102

Pages 51378356062 deployed 2c2d332. Smoke and 72/72 live cases passed.
Dependabot #26 and #29 remain open. npm audit: four moderate entries,
zero production. Checked npm outdated, installed paths, dry-run fix and
upstream ranges: no compatible fix; even vite-plugin-pwa 2.0.0 still
uses the affected Workbox path. No dependency changes. Policy checks passed.
Next: interdisciplinary review; revisit alerts on a compatible upstream fix.

### [2026-12-23] Interdisciplinary review after #103

Four independent AI roles proposed two items each and scored all eight.
Reproduced all eight on the local production build of 1d4e302 in mobile
Chromium and WebKit. Confirmed F in RO dark after reload with a control.
See docs/cross-review-103.md. No application changes.
Next: F, prevent rejected suggestions returning as personal choices.

### [2026-12-23] #104 Respect rejected suggestions (review F)

Two unit failures and ten browser failures reproduced silent reacceptance
and inflated vocabulary counts; eight multi-select controls passed before
the fix. Editing a rejected set now starts fresh. Explicit withdrawal keeps
checked words. Original suggestions and historical records remain intact.
Passed npm run check (1062 unit), strict spec types, 464/464 production
Playwright cases and 36/36 serial repeats without retries.
Next: Word Ladder removal and duplicate choices (review H + C).

### [2026-12-23] #105 Word Ladder choices independent of navigation (review H + C)

Pages 51422173244 deployed f79fca2 (#104). Smoke and 72/72 live cases passed.
Four unit and 16 browser failures reproduced lost navigation, restored
removals and duplicate leaves. Back restores only the explored level.
Removing a word keeps the branch; repeating a leaf keeps its first path and order.
Passed npm run check (1065 unit), strict spec types, 438/438 production
Playwright cases and 32/32 serial repeats without retries.
Next: map marker keyboard handling and Plutchik removal focus (review G + A).

### [2026-12-23] #106 Map and Plutchik keyboard controls (review G + A)

Pages 51434995793 deployed 49e0a1d (#105). Smoke and 72/72 live cases passed.
Five unit and 16 browser failures reproduced arrow propagation, missing
removal labels, 40px targets and lost focus. Only the map handles placement
arrows. Plutchik summary removal returns focus to the matching wheel option.
Shared localized removal labels and 44px minimum summary button height.
Passed npm run check (1070 unit), strict spec types, 522/522 production
Playwright cases and 54/54 serial repeats without retries.
Next: avoid redirecting after a late session deletion (review E).

### [2026-12-23] #107 Preserve navigation after delayed deletion (review E)

Pages 51447033363 deployed 8113db2 (#106). Smoke and 72/72 live cases passed.
Four Playwright cases reproduced a late delete acknowledgment replacing
a different open session with Journal. Removed the unconditional redirect;
the existing verified-destination check handles a missing active session.
Checked browser history, return focus and the remaining entry after reload.
Passed npm run check (1070 unit), strict spec types, 486/486 production
Playwright cases and 20/20 serial repeats without retries.
Next: show the observed body signals alongside suggestion context (review D).

### [2026-12-24] #108 Show observed body signals in context (review D)

Pages 51458787503 deployed f7f338c (#107). Smoke and 72/72 live cases passed.
One unit and eight browser failures reproduced missing sensation and intensity.
Show complete signals once before possible needs. Share the journal list;
region lookup stays outside the reflection dependency graph.
Verified edits, multiple regions and journal parity after reload in EN/RO,
light/dark. Passed 1071 unit tests in isolated forks after threaded timeouts
and exit 139, lint, policies, live config, strict spec types, build, budgets,
434/434 production Playwright cases and 24/24 serial repeats without retries.
Next: invalidate stale exercise save confirmation after cross-tab deletion (review B).

### [2026-12-24] #109 Withdraw stale exercise confirmation (review B)

Pages 51468406210 deployed 7ae3f7c (#108). Smoke and 72/72 live cases passed.
Unit and four two-tab browser failures reproduced a stale success message.
Keep the saved ID until readable history excludes it. Preserve unrelated
drafts, loading/error states and user focus. Tested normal notifications
and suppressed delivery followed by an explicit pageshow.
WebKit interrupted sw.js on fixture navigation; isolated storage-boundary
tests from SW registration without filtering page errors.
Passed npm run check (1073 unit), strict spec types, 396/396 production
Playwright cases and 36/36 serial repeats without retries.
Next: recheck compatible dependency fixes and reassess after deployment.

### [2026-12-24] Dependency review after #109

Pages 51479164583 deployed 030f34e. Smoke and 72/72 live cases passed.
Dependabot #26 and #29 remain open on the Workbox path. Production audit
clean; full audit four moderate entries. Neither targeted update nor audit
dry run found an in-range fix. No manifest, lockfile or override changes.
Next: reassess the app; revisit dependencies when supported fixes ship.

### [2026-12-24] Interdisciplinary review after #110

Main 9c65d16. Four independent AI roles, deduplicated proposals and mutual
scoring. Reproduced eight observations locally in mobile Chromium/WebKit;
see docs/cross-review-110.md for controls, limits and implementation order.
Next: prevent saving map inputs entered while automatic saving was off,
including missed notifications and re-enabling in another tab.

### [2026-12-24] #111 Keep mid-draft opt-outs private (review C)

Two workflow tests and 16 mobile browser cases reproduced retroactive saving
or an incorrect save action. Check privacy on draft edits as well as writes.
Protect earlier saved versions, skip display-only changes and refresh before
slider input. Covered map, words, body, Plutchik and quick entry with and
without notifications, Back, reload and a fresh enabled check-in.
Passed npm run check (1075 unit), strict spec types, 600 production browser
cases and 48 serial repeats without retries.
Next: withdraw stale reflection confirmation after cross-tab deletion (G).

### [2026-12-24] #112 Withdraw deleted reflection confirmation (review G)

Pages 51592780148 deployed 3fe7f7f (#111). Smoke and 72/72 live cases passed.
One unit and eight browser failures reproduced stale success after deletion.
Four more cases exposed lost focus when a step action disappeared.
Only readable history excluding a previously acknowledged ID ends saving
for this check-in. Keep the view and edits private. Without reconciliation
the transaction guard still blocks stale writes. Verified both paths.
Passed npm run check (1076 unit), strict spec types, 514 production browser
cases and 48 serial repeats without retries.
Next: clarify rejected selections and preserve pending steps (review F + D).

### [2026-12-24] #113 Clarify rejected choices and retain pending steps (F + D)

Pages 51608078161 deployed 662dc44 (#112). Smoke and 72/72 live cases passed.
Three unit and 12 Chromium failures reproduced the misleading legend and lost
step. Label checked words as previous only while rejected. First yes/partly
keeps a pending step without committing it; rejection, withdrawal and changed
words still clear it. Verified journal after reload, EN/RO and light/dark.
Passed npm run check (1079 unit), strict spec types, 522 production browser
cases and 64 serial repeats without retries. Entry gzip 49843 -> 49864 bytes
(limit 50000); initial gzip 110189 -> 110210; assets 955709 -> 955784.
Next: show complete body signals on the observation-only result (review H).

### [2026-12-24] #114 Show complete body observations without a label (review H)

Pages 51620417174 deployed bc3cc28 (#113). Smoke and 72/72 live cases passed.
One unit and 12 Chromium failures reproduced region-only feedback.
Share the localized complete-signal mapping with exploration and reuse
BodySignalList. Verified edits, one and two regions, saving off, parity
with journal after reload and narrow EN/RO light/dark layouts.
Passed npm run check (1080 unit), strict spec types, 570 production browser
cases and 48 serial repeats without retries. Entry gzip 49864 -> 49875 bytes
(limit 50000); initial gzip 110210 -> 110221; assets 955784 -> 955750.
Next: Word Ladder removal focus and accessible clarification (review A + B).

### [2026-12-24] #115 Word Ladder keyboard removal and accessible clarification (A + B)

Pages 51629553825 deployed 1340b84 (#114). Smoke and 72/72 live cases passed.
Red: 6 unit and 16 browser failures. Removal now focuses the next or previous
control, then the original category or Continue inside an open branch. Clear
returns to the root category. Bad alone references its visible EN/RO clarification.
Passed npm run check (1082 unit), strict spec types, 552 production browser
cases and 48 serial repeats without retries. Entry gzip 49875 -> 49874 bytes
(limit 50000); initial gzip 110221 -> 110220; assets 955750 -> 956119.
Next: align vocabulary practice introduction with actual feedback (review E).

### [2026-12-24] #116 Vocabulary practice introduction (E)

Pages 51669285916 deployed 51908f1 (#115). Smoke and 72/72 live cases passed.
Red: 2 unit and 8 browser failures on the old promise of a new explanation.
EN/RO now invite comparison and name the unsure option. No logic change.
Verified meaning and example before selection, switching words, unsure feedback
and step 2 without a carried answer at 320x568 in both themes and engines.
Passed npm run check (1084 unit), strict spec types, 248 production browser
cases and 24 serial repeats without retries. Entry gzip 49874 -> 49863 bytes
(limit 50000); initial gzip 110220 -> 110209; assets 956119 -> 956092.
Next: verify deployment, then reassess dependency alerts separately.

### [2026-12-25] Dependency reassessment after #116

Pages 51686727001 deployed 2049ae9; deployed smoke and 72/72 live cases passed.
Dependabot #26 and #29 remain open (moderate, development). Full npm audit:
four moderate entries, production-only zero. Checked npm outdated, installed
and locked trees, registry ranges and both documented dry runs. No compatible
fix; no force, overrides, unrelated upgrades or dependency changes.
npm ls --depth=0 and npm run check passed (1084 unit; entry gzip 49863 bytes).
Next: recheck the Workbox chain on a compatible upstream release or backport.

### [2026-12-25] Cross-review after #117

Four independent AI reviewers, eight proposals and 32 scores after local
production Playwright probes on Chromium and WebKit at 320x568. See
[ranking, evidence and limitations](docs/cross-review-117.md).
Plan item 119 (A + G) selected first; B remains separate.

### [2026-12-25] Body Compass focus and intensity (review A + G)

Red: 2 unit and 24 browser failures. Focus follows the no-suggestion heading
and returns to analysis on revision. Mark intensity only for matching saved
area and sensation. No storage, Google query or navigation schema changes.
Passed npm run check (1086 unit), strict spec types, 456 production browser
cases and 48 serial repeats without retries. Includes EN/RO light/dark,
Back/Forward, cancellation, journal reload, large history and Google previews.
Entry gzip 49863 -> 49869 bytes; initial gzip 110209 -> 110215; total assets
956092 -> 956438. Next: verify deployment, then reassess B separately.

### [2026-12-25] Descriptive Plutchik wording (review B)

Pages 51776393264 deployed 89f0656 (#118); smoke and 72/72 live cases passed.
Red: 1 unit and 16 browser failures. Changed only the EN/RO catalog labels
for joy + disgust. Stable dyad ID, historical rows untouched, Google templates
and udm=50 unchanged. Tested both orders, language switch, summary, detail,
reload and stored data equality. Checked narrow EN light and RO dark captures.
An initial Word Ladder timeout passed in isolation and on the complete rerun
(VITEST_MAX_WORKERS=4 npm run check, 1087 tests). Strict spec types passed,
318 production browser cases and 48 serial repeats passed without retries.
Entry gzip 49869 -> 49874, initial gzip 110215 -> 110220, assets 956438 -> 956469.
Next: verify deployment, then align guided arrival Back/Forward (F).

### [2026-12-25] Guided arrival Back/Forward (review F)

Pages 51783593922 deployed c84bda2 (#119); smoke and all 72 live cases passed.
Red: guide restoration unit and 16 browser failures, then a duplicate-step
unit caught history.go(0). The common navigation stack now owns each step.
Return to the existing method list when available. No route data in URLs.
Passed npm run check (1089 unit), strict spec types and 48 serial guide repeats.
One Chromium EN dark body detail timeout at four workers did not recur in
24 isolated repeats or the 566-case two-worker run, all without retries.
Entry gzip 49874 -> 49937, initial gzip 110220 -> 110283, assets 956469 -> 956664.
Next: verify deployment, then preserve overflow counts on rejected words (C).

### [2026-12-25] Cross-review after #120

Pages 51804663959 succeeded for a803baa. Four AI roles scored eight new
proposals and three carryovers (44 ratings). Local production Chromium and
WebKit probes, entry gzip simulation and precache inspection documented in
[cross-review-120](docs/cross-review-120.md). No product changes.
Next: Journal answer fidelity and rejected selection counts (B + I).

### [2026-12-25] Journal group answers and rejected word counts (B + I)

Red: 8 unit and 32 production browser failures, then one negative control
caught over-marking. Reuse explicitFit for new unchecked group answers only
in addition to checked answers. Preserve unmarked historical wording and
automatic-fit suppression. Format +N before the rejection template.
Passed npm run check (1099 unit), strict spec types, 504 production Playwright
cases and 40 serial repeats without retries, including EN/RO light/dark,
old records, reload, Google previews, history scale and pattern eligibility.
Entry gzip 49937 -> 49994, initial gzip 110283 -> 110340, assets 956664 -> 956781.
Next: verify deployment, then move practice contrasts out of the entry (C).

### [2026-12-25] #122 Practice contrasts (review C)

Verified #121 (739aa74): Pages 51814961141, deployed smoke and 72/72 live.
Two red startup dictionary tests. Moved all 20 unchanged strings into the
existing lazy practice module; retained translation and copy checks.
Entry gzip 49994 -> 48226, initial gzip 110340 -> 108572, practice gzip
1954 -> 3932 (+210 combined), assets 956781 -> 956756. Same 49 precache
entries: less startup JS, not a smaller compressed offline install.
Passed npm run check (1101 tests), strict spec types, 52 production browser
and 24 PWA cases without retries, including five steps EN/RO light/dark
and first offline practice access after v2 activation in Chromium/WebKit.

### [2026-12-25] #123 Reflection continuity (review D + H)

Verified #122 (ba9544b): Pages 51821638403, deployed smoke and 72/72 live.
Red on #122: four unit and 24 browser cases. Retain the chosen need only
while a checked source remains. Withdrawing Yes/Partly keeps a pending
step without committing it; rejection or changed words still clear it.
Passed 1105 unit tests, strict types for changed tests and 424 production
Playwright cases without retries (Chromium/WebKit, EN/RO light/dark),
including confirmation vs omission, private completion and Journal reload.
Entry gzip 48226 -> 48224, initial 108572 -> 108570, assets 956756 -> 956799.

### [2026-12-25] #124 Keyboard focus after removal and export (A + F)

Verified #123 (f5532c0): Pages 51830647055, deployed smoke and 72/72 live.
Red: 4 unit and 19/20 browser cases. Return to the corresponding suggestion
or current placement control. Keep the pending export button focusable,
guard duplicate activation and never reclaim focus after navigation.
Passed npm run check (1108 tests), strict Playwright spec types, 244 production
browser cases and 40 serial repeats without retries (Chromium/WebKit,
EN/RO light/dark). Entry gzip 48224 -> 48231, initial 108570 -> 108577,
assets 956799 -> 957047. No budget changes.

### [2026-12-25] Cross-review after #124

Pages 51840782005 (91ba5d0), deployed smoke and 72/72 live regressions passed.
Four AI reviewers scored 12 proposals. Local browser probes and code checks
in docs/cross-review-124.md. B and I tied at 9/10. Analysis only.

### [2026-12-25] #125 Descriptive Plutchik blend and map disclosure (B + I)

Red on #124: 2 unit and 24 browser cases. Preserve the aggression ID and
describe anger mixed with anticipation in both languages. Canonical display
updates past entries without rewriting storage. Google preview and URL use
the new name in the unchanged template with udm=50. Explain word-only capture
only with a point, selected words and saving enabled. Shared scroll margin
keeps the action fully visible at 320x568. No history schema changes.
Passed npm run check (1111 tests), strict Playwright spec types, 374 production
cases and 64 serial repeats without retries, Chromium/WebKit EN/RO light/dark.
Entry gzip 48231 -> 48280, initial 108577 -> 108626, assets 957047 -> 957387.

### [2026-12-26] #126 Journal vocabulary aliases (review C)

Verified #125 (80263f1): Pages 51852577037, deployed smoke and 72/72 live.
Red: 2 unit and 8 browser failures. Group only the approved Overwhelmed
and Disappointed paths before ranking. Keep every eligible occurrence,
original IDs, hierarchy paths, entry totals, valence and history intact.
Passed npm run check (1113 tests), strict Playwright types, 290 production
cases and 16 serial repeats without retries, Chromium/WebKit EN/RO light/dark.
Entry gzip 48280 -> 48268, initial 108626 -> 108614, assets 957387 -> 957524.

### [2026-12-26] Cross-review after #126

Main 3b05545: Pages 51893081018 and smoke green; 72/72 live (4.6m).
Four agents proposed independently, then each scored all 12 items;
see docs/cross-review-126.md for evidence and scores. Reproduced stale
export after peer edit, canceled touch placement and ambiguous selection
changes. Recommend K + D first. No product changes.

### [2026-12-26] #127 Separate rejected choices and explain All (K + D)

Show rejected words as a summary with fresh checkboxes. Explicit withdrawal
restores the original checks. Explain All before a checkbox narrows scope.
No storage, Google query or eligibility changes. At 320x568 the header hid
the first All hint; moved it beside the fit answers and tested its bounds.
Red: 4 unit + 16 browser failures. Green: npm run check (1114 tests),
strict spec types, 484 production Playwright cases without retries, including
EN/RO light/dark, Chromium/WebKit, reload, history, export and Google consent.
Entry gzip 48268 -> 48347, initial 108614 -> 108693, assets 957524 -> 958058.

### [2026-12-26] #128 Map scroll, drag and marker focus (B + I)

#127 c5bb105: Pages 51901932057 and smoke green, 72/72 live.
Red: 3 unit and 17 browser failures. Touch waits for a confirmed tap.
Keyboard removal returns focus to the map only if the marker disappears.
Mouse testing found an 83px shift under the pointer in Chromium; suppress
suggestion scrolling for drag updates. No placement or history format changes.
Passed npm run check (1117 tests), strict spec types, 357 production browser
cases and 51 focused repeats without retries, EN/RO light/dark. Native CDP
scroll Chromium only; both engines cover synthetic cancel, tap, mouse and keys.
Entry gzip 48347 -> 48352, initial 108693 -> 108698, assets 958058 -> 958198.

### [2026-12-26] #129 Reject exports superseded by peer writes (A)

#128 d5bb27f: Pages 51909327814 and smoke green, 72/72 live.
Capture the persisted edit revision with each collection and compare it
alongside the deletion marker during post-serialization verification.
No extra row scan, migration or cross-database atomicity guarantee.
Red: 4 unit + 12 browser failures. Passed npm run check (1121 tests),
strict spec types, 308 production Playwright cases and 36 focused repeats
without retries. Two tabs, Chromium/WebKit, notifications on/off: edit,
new reflection and exercise block stale download; retry exports current data.
Entry gzip 48352 -> 48372, initial 108698 -> 108718, assets 958198 -> 958276.

### [2026-12-26] #130 Neutral body suggestions and step feedback (C + E)

#129 f6b9096: Pages 51930732167 and smoke green, 72/72 live.
Remove comparative labels from single and multiple results, including
accessible descriptions. No scoring, ordering, storage or safety changes.
When editing words clears a pending step, explain why and reuse the step
button. Cover replacement, browser Forward, focus and journal reload.
Red: 3 unit + 16 browser failures. Passed npm run check (1121 tests),
strict spec types and 542 production Playwright cases without retries,
EN/RO light/dark, Chromium/WebKit. Checked RO dark WebKit at 320x568.
Entry gzip 48372 -> 48392, initial 108718 -> 108738, assets 958276 -> 958070.

### [2026-12-26] #131 Exercise retry focus and optional descriptions (F + J)

#130 5fb4240: Pages 51937823670 and smoke green, 72/72 live.
Restore lost focus on saving -> error only; preserve focus moved to Back.
Associate the three optional descriptions without renaming the fields.
Red: 2 unit + 16 browser failures. Passed npm run check (1123 tests),
strict spec types, 320 production Playwright cases and 48 focused repeats
without retries, Chromium/WebKit EN/RO light/dark. Delayed IndexedDB abort,
retained draft, Enter retry, one stored record. No screen reader audio test.
Entry gzip 48392 -> 48414, initial 108738 -> 108760, assets 958070 -> 958247.

### [2026-12-26] Cross-review after #131

Main ea2c5b7: Pages 51944867956 and smoke green, 72/72 live.
Dependabot #26/#29 moderate on the development Workbox path; npm audit
four moderate entries, production zero. Dry runs found no compatible fix.
Four agents proposed independently and scored 12 items; local Playwright
checks in docs/cross-review-131.md. Recommend C + I first. No app changes.

### [2026-12-26] #132 Body revision focus and picker mode (C + I)

Scope agreed: #132, #133 and #134 only. Change the sensations focuses
Edit for the active signal or the first observation. Returning from a
previous edit no longer steals focus from the empty result or Edit.
Keep the chosen picker in the current draft only, not the map failure.
Red: 3 unit + 24 browser failures. Passed npm run check (1125 tests),
strict spec types, lint and 446 production Playwright cases without retries
in Chromium/WebKit EN/RO light/dark, including Tab, Enter, map 503,
new check-in reset, rejected answers, history and saving off.
Entry gzip 48414 -> 48417, initial 108760 -> 108763, assets 958247 -> 958365.

### [2026-12-26] #133 J: respect explicit word removal

#132 deployment and PWA smoke passed, 72/72 live regressions.
Track removed branch IDs only in the current draft. Exploring a removed
branch still offers its children and other answers, but not an implicit
answer. Choosing the breadcrumb explicitly restores it. Focus falls back
to the first child when neither a selection nor Continue remains.
Red: 1 unit and 8 browser failures. Green: npm run check (1126 tests),
strict spec types, 424 production Playwright cases without retries
(Chromium/WebKit EN/RO light/dark), including focus, reload, journal
and exported selection/result IDs and hierarchy.
Entry gzip 48417 -> 48402, initial 108763 -> 108748, assets 958365 -> 958560.

### [2026-12-26] #134 A + B: individual answers and summary counts

#133 deployment and PWA smoke passed, 72/72 live regressions.
Individual No/Nu now matches the rejection outcome. Preserve the wording
of old answers via an optional marker on new individual refusals only.
Group wording, answer IDs, eligibility and Google query unchanged.
Today and Journal show +N whenever a results list exceeds three items.
Red: 4 unit and 24 browser failures, then an inferred empty-selection
case. Updated one remaining historical regex for a new answer.
Green: npm run check (1127 tests), lint, strict spec types, 624 production
Playwright cases without retries (Chromium/WebKit EN/RO light/dark).
Entry gzip 48402 -> 48471, initial 108748 -> 108817, assets 958560 -> 958763.

### [2026-12-26] Post-#134 interdisciplinary review

60c77ca Pages, deployed smoke, CodeQL and 72/72 live regressions passed.
Four independent reviewers and cross-votes: docs/cross-review-134.md.
Isolated Vite experiment omitting WHEEL visualization: 958763 -> 829250
raw bytes; 120/120 route tests and Chromium offline Words probe passed.
No application changes. Prioritize draft recovery, size, accessibility.

### [2026-12-26] #135 F + E: recover unsaved exercise drafts

Expose only draft status to Journal. Offer explicit resume with or without
saved exercises. Show a failed save in the form, exercise list and Journal
without disclosing text or moving focus away from the active control.
Red: 1 unit and 24 browser failures. Green: npm run check (1128 tests),
lint, strict spec types and 520 production Playwright cases without retries
(Chromium/WebKit EN/RO light/dark). Abort entries writes and delay the
acknowledgment until navigation; verify export excludes unsaved text,
retry saves once, pending success, discard, erasure and multi-tab deletion.
Entry gzip 48471 -> 48519, initial 108817 -> 108865, assets 958763 -> 959158.
Follow-up: reproduced old-tab update timeout on the former empty-state
selector. Assert explicit resume after navigation. All 24 PWA cases passed
without retries, including online/offline draft recovery in both engines.

### [2026-12-27] #136 G: retire the unused generic wheel visualization

#135 e590da4 Pages and smoke passed, 72/72 live regressions.
Keep the WHEEL model and Word Ladder route. Remove BubbleField, its
layout, unused size calculations, dedicated tests and Framer Motion.
Reject motion modules in lazy chunks too. Guard the manifest and activated
cache. PWA_PREVIOUS_BUILD can supply an earlier v1 production build.
Red: two unit tests and the PWA fixture. Green: npm run check (1079
tests), strict PWA spec types, lint, 491 production Playwright passes
(one Chromium-only CDP test skipped on WebKit), 24 standard PWA tests,
retry isolation, 22 old-tab checks using the actual #135 build as v1
(EN/RO, light/dark, Chromium/WebKit, online and origin outage).
Raw assets 959158 -> 825815 bytes; unique precache URLs 45 -> 43,
their raw file bytes 935971 -> 802962. Entry gzip 48519 -> 48458,
initial gzip 108865 -> 108804. No budget changes.

### [2026-12-27] #137 C + D: map focus and language names

#136 3441fd9 Pages and deployed smoke passed, 72/72 live regressions.
Return focus to the map only when deselection removes the focused marker.
Mark English and Romanian onboarding buttons with their own language.
Red: 2 unit and 16 browser failures. Green: npm run check (1081 tests),
strict spec types, 309 Playwright passes without retries (Chromium/WebKit
EN/RO light/dark, one CDP-only case skipped on WebKit). Covered synthetic
click, Enter, Space, arrow navigation, language switches and reload.
Language metadata verified, not device speech. Entry gzip 48458 -> 48468,
initial 108804 -> 108814, assets 825815 -> 825914.

### [2026-12-27] Post-#137 interdisciplinary review

b81920f Pages and PWA smoke passed, 72/72 live regressions in 4.7 min.
Four reviewers scored eight new proposals and A/B/H from the prior review.
Local Chromium/WebKit probes, including injected storage failures, in
docs/cross-review-137.md. Priorities: private revision, pending exercise
deletion, observation-only body route subject to safety parity. No app edits.

### [2026-12-27] #138 G: private quick revision

Red: Chromium and WebKit attempted one session put after private quick
reselection, with and without peer notifications. Reused the picker in
a private reflection view; a new private session resets the rejected fit
without changing the saving preference. Back and public revision stay
independent. Explicit exit returns to Today without saving.

Passed npm run check (1081 tests), strict spec TypeScript, 588 production
Playwright cases without retries, including 24 new EN/RO light/dark cases.
Two tabs: saving off/on, repeated changes, zero private puts, IndexedDB
counts, JSON export only of the next independent choice. Back/Forward,
cancel and public history covered. Gzip entry 48468 -> 48562/50000 B,
initial 108814 -> 108908/150000 B, assets 825914 -> 826794/960000 B.

### [2026-12-27] #139 J: exercise deletion waits for save

#138 04ad693 Pages and deployed smoke passed; 72/72 live cases in 4.6m.
Red: stale collection clear accepted, confirmation enabled, four browser
failures during delayed IndexedDB success/abort. Guard the trigger,
confirmation and draft operation; only reset acknowledged saved drafts.
Single-entry removal and Privacy reset unchanged. Verified alert, retained
fields, focus, deletion after settlement and one record after retry.

Passed npm run check (1083 tests), strict spec TypeScript, 278 production
Playwright cases and 48 focused repeats without retries (Chromium/WebKit,
EN/RO light/dark). Gzip entry 48562 -> 48558/50000 B, initial 108908 ->
108904/150000 B, assets 826794 -> 826858/960000 B.

### [2026-12-27] #140 C: sensations without suggested words

#139 6155b7b Pages and deployed smoke passed; 72/72 live cases in 4.7m.
TDD: three missing policy cases, then six browser failures before UI.
Share the current completion tier calculation for any result set; offer
the shortcut only for nonempty suggestions at tier none. Checked 183
singles and 15300 distinct-region pairs, synthetic tiers 3/4, and actual
tier 1/2 prompts after edits. Reuse body-observation; no schema change.

Passed npm run check (1086 tests), strict spec TypeScript, 624 production
Playwright cases without retries, including direct touch and keyboard
revision, saving off/on, reload and JSON export (EN/RO light/dark).
Gzip entry 48558 -> 48602/50000 B, initial 108904 -> 108948/150000 B,
assets 826858 -> 827174/960000 B.

### [2026-12-27] Post-#140 five-role review

Added privacy by design. Five independent AI reviewers, 10 proposals,
8 carryovers, 90 ratings. Local Playwright probes on the 7764adc tree:
Chest touch selects Arms in 8/8 variants; two further rear overlaps.
Simulated closed DB, failed reads/writes and partial preference reset.
See docs/cross-review-140.md for evidence, limits and implementation order.
Performance budgets passed. No runtime edits or deployment.

### [2026-12-27] #141 U1: separate body map targets

Red: three intersecting label pairs, Chest touch opened Arms, and labels
intercepted limb centers. Space label columns outside the silhouette,
enlarge hit areas and let pointers pass through connectors.
Passed npm run check (1088 tests), strict spec TypeScript, 446 production
Playwright cases without retries, including 16 Chromium/WebKit combinations
of EN/RO, light/dark, 320x568 and 393x742. Touch edges, mouse centers,
keyboard focus/activation, both sides, limb hits and retained list selection.
Gzip entry 48602 -> 48615/50000 B, initial 108948 -> 108961/150000 B,
assets 827174 -> 827193/960000 B.

### [2026-12-27] #142 R1: recover closed IndexedDB connections

#141 86345f9 Pages and deployed smoke passed; 72/72 live cases in 4.8m.
Red: closed handles failed the next retry on both stores and engines.
Reopen on demand, retaining peer edit/deletion markers. Distinguish an
initial database from a recreated one using local lifecycle metadata until
the first clear replaces that identity with the clear epoch. No automatic
write replay, database version bump or changes to exported records.

Passed VITEST_MAX_WORKERS=2 npm run check (1098 tests; two unrelated UI
timeouts at default parallelism), strict spec TypeScript, 446 production
Playwright cases without retries. Includes 16 two-tab cases with/without
notifications, simulated close at write time, explicit retry and peer clear.
Unit tests force-close and recreate databases; not a physical eviction test.
Gzip entry 48615 -> 48722/50000 B, initial 108961 -> 109068/150000 B,
assets 827193 -> 827439/960000 B.

### [2026-12-27] #143 K + U2: retry journal reads and retain save focus

#142 fe5a2b3 Pages and deployed smoke passed; 72/72 live cases in 4.7m.
Red: no collection retry; keyboard focus lost on repeated save failure.
K: reload reflections or exercises independently, preserving the exercise
draft. Recheck durable markers before publishing recovery reads, including
a delayed result after peer erasure with notifications suppressed.
U2: focus the persistent status on explicit retry, never on completion.

Passed VITEST_MAX_WORKERS=2 npm run check (1100 tests), strict TypeScript
for both specs and 366 production Playwright cases without retries
(Chromium/WebKit, EN/RO, light/dark). Simulated read errors, quota errors
and delayed acknowledgment. Gzip entry 48722 -> 48803/50000 B, initial
109068 -> 109149/150000 B, assets 827439 -> 827947/960000 B.

### [2026-12-28] #144 V1: hide journal content on background

#143 d7353be Pages and deployed smoke passed; 72/72 live cases in 4.5m.
Red: journal rows remained in the DOM during pagehide. Share the Today
disclosure rule, removing content synchronously on pagehide or hidden
visibility, not blur. One explicit reveal after backgrounding, none on
first visit. Keep pagination, detail and draft; close destructive dialogs.
Not authentication or a guarantee about OS task-switcher snapshots.

Passed VITEST_MAX_WORKERS=2 npm run check (1102 tests), strict TypeScript
for the spec, 458 production Playwright cases without retries, including
EN/RO x light/dark on Chromium and WebKit. Default Playwright can keep
both tabs visible; also verified a real hidden transition and return focus
in headed Chromium via CDP with noDefaults and an isolated profile.
Gzip entry 48803 -> 49067/50000 B, initial 109149 -> 109413/150000 B,
assets 827947 -> 827893/960000 B.

### [2026-12-28] #145 I: show saving opt-out during reflection

#144 c05e1c1 Pages and deployed smoke passed; 72/72 live cases in 4.6m.
Red: missing earlier-version notice in exploration and step, lost focus
when the keep action vanished. Reuse changesNotSaved only for captured
reflections with saving disabled. Removed and private remain distinct.
Keep active choices focused; recover lost focus on the status.

Passed VITEST_MAX_WORKERS=2 npm run check (1106 tests), strict spec
TypeScript and 628 production Playwright cases without retries. Includes
40 new two-tab cases (EN/RO x light/dark, Chromium/WebKit): immediate
notice with notifications, next interaction without them, one session
write and unchanged exported sessions after reload.
Gzip entry 49067 -> 49058/50000 B, initial 109413 -> 109404/150000 B,
assets 827893 -> 827928/960000 B.

### [2026-12-28] #146: compatible dependency majors and audit

#145 0ee4550 Pages and deployed smoke passed; 72/72 live cases in 4.6m.
Dependabot #26/#29 remain open: PWA 2 still uses workbox-build 7.4.1
requiring glob ^11.0.1 (11.1.0 -> minimatch 10.2.6). Production audit
clean; four moderate npm entries in the development chain. No compatible
audit fix; rejected forced PWA downgrade and out-of-range overrides.

Updated Vite 8, React plugin 6, PWA 2, TypeScript 6, Node types 26,
jsdom 29 and Lucide 1. Kept Node support: newer jsdom, jest-dom and
Vitest raise its floor; TypeScript 7 exceeds typescript-eslint peers.
Strict npm ci and npm ls passed. npm run check (1106 tests), PWA 24/24,
retry isolation, hydration 10/10, local deployed smoke, 388 production
Playwright cases without retries passed. Rolldown splits more startup
files: entry gzip 49058 -> 30907/50000 B but total initial JS gzip
109404 -> 108555/150000 B; assets 827928 -> 826707/960000 B.

### [2026-12-29] #147: isolate hydration preview from merge smoke

Main f2a0d6f (#146), run 52396987200: hydration passed, then Vite 8
refused smoke startup because it detected the control preview on 4178.
Pages stayed on #145. Reproduced the lock conflict across distinct ports.
Use a distinct control preview mode for unchanged dist and request SIGTERM
for both hydration servers. Keep strict ports and duplicate-process checks.
Local: 72 regression cases on unpublished #146, hydration 10/10 alongside
a production preview, npm run check (1106 tests), then hydration 10/10
followed by production smoke 26/26 without retries. Verify Pages after merge.

### [2026-12-29] #148 R3 + R4: journal detail verification and history

#147 24e8d8e Pages and deployed smoke passed; 72/72 live cases in 4.8m.
Included the retrospective #146 council report. Red: a superseded detail
read closed an existing record; a missing session produced two consecutive
Journal destinations. Retry only an active detail once within its epoch.
Return to the Journal parent when present, otherwise replace the detail.

Passed npm run check (1116 tests, two workers), 466 production Playwright
cases and 36 focused repeats without retries, Chromium/WebKit, two tabs
with and without notifications. Strict spec/navigation TypeScript passed;
standalone guarded-store.test.ts has the same five diagnostics as main
(fake-indexeddb forceCloseDatabase declaration and mock receivers).
Entry gzip 30976/50000 B, initial 108624/150000 B, assets 826891/960000 B.

### [2026-12-29] #149 C4: clear affect words without submitting

Verified #148 Pages deployment + smoke and 72/72 live regressions.
Safety probe across 38 labels: distressed, depressed and apathetic each
yield tier 1, together tier 2; an observation alone yields none. No direct
completion shortcut. Clear all words, retain placement and focus the
existing observation action. No change to support logic or Google.

Red/green: missing action and repeat-tap overlap at scroll end (320x568).
Passed npm run check (1118 tests), strict changed-spec TypeScript, 369
production Playwright cases (one CDP-only skip on WebKit), 16 repeat-tap
checks, no retries. EN/RO light/dark, private mode, journal, export,
reselection with support. Entry gzip 30980/50000 B, initial 108647/150000 B,
assets 827219/960000 B.

### [2026-12-29] #150 V4 + R2: global deletion and partial preference reset

Verified #149 Pages deployment, smoke and 72/72 live regressions.
Reproduced missing exercise draft warning and lost retry after cancellation.
Pass only draft presence to the confirmation. Keep incomplete preference
reset independent of export feedback while Privacy is open. Retry resets
preferences only and reports that result, not a second deletion.

Passed npm run check (1121 tests), strict spec TypeScript, 320 production
Playwright cases without retries, EN/RO light/dark, Chromium/WebKit.
Injected removeItem failure, verified opt-outs across tabs with/without
notifications, cancellation, export and unchanged IndexedDB clear count.
Unit coverage includes repeated failure and failed export.
Entry gzip 30993/50000 B, initial 108723/150000 B, assets 827812/960000 B.

### [2026-12-29] #151 F: isolate modal backgrounds

Verified #150 Pages deployment, smoke and 72/72 live regressions.
Reproduced background focus escape in Chromium and WebKit before the fix.
ModalShell makes the app root inert while mounted, leaving the body portal
interactive and preserving pre-existing inert on cleanup. Kept the shared
focus trap and opener restoration. No native screen reader claims.

Passed npm run check (1123 tests), strict changed-spec TypeScript and
340 production Playwright cases without retries. Five confirmation flows,
EN/RO light/dark, touch, Tab/Shift+Tab, Escape, short viewport, pending
erasure, failure/retry and focus restoration. StrictMode unmount tested.
Entry gzip 30987/50000 B, initial 108717/150000 B, assets 827974/960000 B.

### [2026-12-29] #152 P4: stable Body Compass ties

Verified #151 Pages deployment, smoke and 72/72 live regressions.
Reproduced order-dependent hands/tension + chest/warmth suggestions and
throat/pressure + chest/lightness support. Sum a copy in region ID order.
At equal scores across the four-word cutoff, retain support words first;
display by score then stable ID. No weights, thresholds or stored rows changed.

Compared 30600 ordered catalog pairs with the previous ranking: identical
score vectors, no lower support tiers, 11 higher. Tested all reversed pairs,
six three-region permutations, absolute/relative thresholds and legacy export.
Passed npm run check (1137 tests), strict changed-spec TypeScript, 376
production Playwright cases without retries, EN/RO light/dark Chromium/WebKit.
Entry gzip 30990/50000 B, initial 108720/150000 B, assets 828194/960000 B.

### [2026-12-30] #153 P3: reflect on sadness and anger without assuming envy

Verified #152 Pages deployment, smoke and 72/72 live regressions.
Reproduced missing choice in both input orders. Offer the two original
words via existing single-emotion analysis alongside the optional envy
interpretation. No changes to the catalog, history schema or Google query.

Passed npm run check (1139 tests), strict Playwright spec TypeScript and
346 production browser cases without retries, Chromium/WebKit, EN/RO
light/dark. Checked rejection, revision without inherited agreement, exact
single/multiple Google previews, journal after reload and exported records.
Entry gzip 30981/50000 B, initial 108770/150000 B, assets 828665/960000 B.

### [2026-12-30] #154 V3 + P2: revoked drags and optional grounding steps

Verified #153 Pages deployment, smoke and 72/72 live regressions.
Reproduced stale Google URL transfer to a local drop target without tab
notifications. Cancel dragstart at the link before refreshing preference
state in bubble phase. Capture refresh could remove the handler too soon.
Unchanged query. EN/RO grounding now offers skipping or stopping before
the list, without changing support gates.

Passed npm run check (1142 tests), strict changed-spec TypeScript, 280
production Playwright cases without retries plus 10 native drag repeats
in Chromium/WebKit. Checked keyboard and touch at 320px, both themes.
Entry gzip 31010/50000 B, initial 108791/150000 B, assets 828787/960000 B.

### [2026-12-30] #155: compatible minimatch remediation

#154 c125559 Pages and deployed smoke passed; 72/72 live regressions.
Updated three lint-tool minimatch copies 11.0.13 -> 11.0.31 for
GHSA-p9q2-3w37-w9wr, plus required brace-expansion and nonrecursive-glob-match.
No direct dependency changes, overrides or forced downgrades.

Dependabot #26/#29 remain open. Latest workbox-build 7.4.1 requires
glob ^11.0.1; glob 11.1.0 requires minimatch ^10.1.1 (latest 10.2.6).
Full npm audit still reports four moderate development entries in this
chain, including GHSA-3g3m-2fjr-6pw4. Production audit clean.

Strict npm ci, npm ls, npm run check (1142 tests), 24 PWA and 110
production Playwright cases passed without retries. Asset sizes unchanged.

### [2026-12-30] #155 post-merge interdisciplinary review

3eecc8d Pages and deployed smoke passed; 72/72 live regressions.
Five AI reviewers proposed and scored 24 items including carryovers
and two experiments. See docs/cross-review-155.md for weighted and equal
rankings, synthetic browser probes, 25 performance cases, four hydration
cases and the local 38-case worker comparison. No runtime or CI changes.

### [2026-12-30] #156 schema 3 export and stored tier validation

V5: reproduced unexpected nested fields in downloads before projecting
decoded history and preferences. Kept legacy and current exercises, choice
snapshots, placement, body extras and numeric scores. No database rewrite.
V6: reproduced array coercion; require literal tier strings. Mixed invalid
history fails closed without partial download. Exercises remain available;
retry succeeds after external fixture correction, not automatic repair.

Both regressions red then green in Vitest and Chromium/WebKit. npm run
check (1145 tests), strict export spec typecheck, 134 production browser
cases without retries including 5000 rows per store and concurrent exports.
Entry/initial gzip 31014/108795 bytes; production assets 830428 bytes.

### [2026-12-30] #157 production shard parallelism

#156 (61e5d1e) deployed, smoke and 72/72 live passed. Single-worker Linux
pilot exposed a WebKit export retry: restoring the longer idle hint could
clip the focused button. Reproduced at the scrollport edge in both engines
and both languages/themes. Reserve hint height and focus outline clearance.

79e5ef1, pinned Playwright image, Node 24, Linux arm64 Docker (4 CPUs),
production build, CI settings, JSON reporter. Pilot 126 cases passed at
both worker counts. Full shards run sequentially in isolation; order AB,
BA, AB. Each run: identical 1974 project/test IDs, 1973 passes, only the
expected WebKit CDP skip, no retries. Seconds per shard:

| Pair | A: 1 worker | B: 2 workers |
| --- | --- | --- |
| 1 | 2345.0 / 2317.7 | 1235.0 / 1175.8 |
| 2 | 2366.4 / 2309.6 | 1230.0 / 1178.7 |
| 3 | 2375.1 / 2305.8 | 1224.7 / 1176.0 |

Median slower shard 2366.4 to 1230 s; median sum 4676 to 2408.7 s.
Not hosted billing or end-to-end times. Peak cgroup anonymous memory
(500 ms samples) 2760 to 4130 MiB. Across 67 specs the largest aggregate
test durations were reflection-localization (383 to 390 s mean) and
reflection-persistence (376 to 381 s). Gain comes from overlap.
Only production shards override CI workers. Revert the override and its
contract if hosted memory pressure or additional retries emerge.

### [2026-12-31] #158 vocabulary practice (A + P6 + C6)

#157 ca0da79 deployed, PWA smoke and 72/72 live regressions passed.
Separate no match from uncertainty and word choices without storing answers.
Neutral feedback updates one persistent status; label the final step explicitly.
At 320 px the sticky action covered a keyboard-focused alternative in both
engines. Let the action flow normally while keyboard focus is on options.

Red/green component and browser tests. npm run check (1145 tests; gzip
30995 entry, 108810 initial, assets 830721 bytes), strict spec typecheck,
46 production Playwright cases passed without retries, including touch,
Tab, completion and restart in EN/RO light/dark. DOM checks, not audio.

### [2026-12-31] #159 exercise origin and historical fit (U4 + P5)

#158 fab0b13 deployed, PWA smoke and 72/72 live regressions passed.
Use the existing chain destination for form/list switches (replace, no
extra Back step). Restore the opener or fall back to the heading after
deletion. Preserve the draft. Keep older "Not really" distinct from
categorical, group and inferred answers in summaries, rows and details.
No change to eligibility, storage or export.

Red/green Vitest and browser reproductions. npm run check (1148 tests,
31004 entry / 108838 initial gzip, 830983 asset bytes), strict spec
typecheck and 316 production Chromium/WebKit cases without retries.
EN/RO light/dark, Back/Forward, 5000 rows per store, export equality,
two tabs with and without notifications.

### [2026-12-31] #160 observation-only exercises (D + U5)

#159 9b5bcb0 deployed, PWA smoke and 72/72 live regressions passed.
Share eligibility between draft submission and the button: a nonblank
situation or observation suffices. Explain whitespace and optional-only
input after blur. Keep explicit save, private list labels and v2 records.

Red/green Vitest and browser reproductions. npm run check (1150 tests,
31024 entry / 108894 initial gzip, 831456 asset bytes), strict spec
typecheck and 400 production Chromium/WebKit cases without retries.
EN/RO light/dark, manual save with autosave off, reload, detail, schema 3
download, failed writes, deletion and large history.

### [2026-12-31] #161 first exercise open

#160 1e51d0a deployed, smoke and 72/72 live passed. Reproduce locally:
after npm run build, npm run test:performance:run -- -g "exercise first open".
Playwright mobile proxies on macOS, 393x742, RO/dark, SW blocked, loopback,
five fresh contexts per cell, click to DOM target + two frames (not INP).
Median ms, baseline / final repeat 1 / final repeat 2:

| Target | Chromium | WebKit |
| --- | --- | --- |
| Empty journal to form | 332 / 49 / 49 | 317 / 34 / 23 |
| 100 per store to exercise list | 332 / 49 / 49 | 317 / 27 / 36 |

Baseline module response 4-20 ms; exercise transaction end medians 2-17 ms.
Visible loading status 20/20 first opens before, 0/20 in each final run.
Loading via effect avoids the Suspense retry delay. Retain the loaded module
only: the first prototype remounted loading on return (Chromium 49 vs 33 ms).
Final return medians 32-33 ms Chromium, 22-24 ms WebKit. No extra request,
no intent prefetch or change to data reads. Timing diagnostic, not CI SLA.

Red/green loading and return probes. npm run check (1150 tests, +94 bytes
initial gzip to 108988, entry 31118, assets 831694), strict spec typecheck,
29 performance, 24 PWA (first offline load and old-tab update), 326 production
browser cases without retries, including delayed/error imports and Back.

## 2026-12-31 - #162 Word Ladder comparison (C1 + C5)

#161 Pages deploy and PWA smoke passed. Live 72/72 in isolated output after
local Playwright cleanup interrupted one trace in the first run.

Red: no earlier source, no duplicate feedback. Derive reviewed sibling groups
from each saved path; comparison is passive until explicit replacement.
Keep position, other paths and both choices if the target is already selected.
Return focus to Continue. No persistence or model data changes.

Green: npm run check (1152 tests, initial gzip 109057, entry 31118, assets
832958 bytes), strict spec typecheck, 102 production Word Ladder cases
(Chromium/WebKit, EN/RO, light/dark, no retries), 37 focused tests including
explicit reselection after replacement.

## Review after #162 - 600c9b0

Pages and PWA smoke green, 72/72 live without retries (4.6 min).
Five independent pairs of proposals and cross-votes on 13 items. Local RO dark
Chromium/WebKit probes reproduced misplaced exercise validation, lost quick
selection, repeated settings navigation and external drag placement.
See [review and delivery order](docs/cross-review-162.md). No product changes.

## 2027-01-01 - #163 Shared exercise validation (U7)

Red: the alert belonged to the optional response label; both eligible
textareas still described the initial prompt. Replace that prompt with one
shared alert until either eligible value is meaningful. Preserve optional
descriptions, focus, draft eligibility and storage behavior.

Green: npm run check (1152 tests, initial gzip 109050 B, entry 31111 B,
assets 832945 B), strict spec typecheck and lint, 102/102 production
draft-lifecycle cases without retries. Chromium/WebKit, EN/RO, light/dark,
keyboard/touch: contrast, accessible descriptions, no premature write,
one save and both values in the correct fields after reload. Automated
checks only, not a physical screen reader session.

## 2027-01-01 - #164 Quick return and Settings navigation (C7 + C8)

#163 d18b3ab Pages deployment and PWA smoke green, 72/72 live without retry.
C7 red: lost selection after Settings, missed opt-out/re-enable, and private
choice replaced before the return check finished. Preserve only in tab memory,
guard restoration with the existing history check, forget on exit or erase.
Re-enabling via this version writes and verifies an opaque saving revision
first; older clients that only write the boolean cannot signal a missed cycle.
C8 red: duplicate Settings shortcut on child screens. Hide it on Privacy and
Support, keep normal Back, heading focus and recovery access.

Green: npm run check (1154 tests, 109328 B initial gzip, 31308 B entry,
833757 B assets), strict spec typecheck. Production Playwright 92/92 C7,
212/212 combined including overlapping Quick tests, no retries. Chromium
and WebKit, two tabs with notifications on/off, IndexedDB and JSON export,
local/peer clear, reload, abandonment, recovery, EN/RO focus and navigation.

## 2027-01-01 - #165 Affect Map drag origin (U3)

#164 9d58ff3 Pages and deployed PWA smoke green, 72/72 live without retry.
Red: a pressed mouse entering from 6 px outside created a point in Chromium
and WebKit. Track only a primary-button drag begun inside the map; stop on
release, leave, cancellation or lost capture. Keep native touch scrolling,
tap, keyboard, marker behavior and all model weights unchanged.

Green: npm run check (1158 tests; initial gzip 109341 B, entry 31321 B,
assets 834009 B), strict spec typecheck, production Playwright 173 passed,
one WebKit skip for CDP-only scroll. Chromium native scroll, no placement
and subsequent tap passed 10 additional repetitions without retries.

## 2027-01-01 - #166 Single meanings and scale endpoints (P8 + B)

#165 177ddc5 Pages and PWA smoke green, 72/72 live without retry.
Red in both engines: a single interpretation had no word in its title;
one and five arrow steps read the same. Name only the chosen result in
the localized heading. Keep missing descriptions absent and multiple
meanings independent. Distinguish exact endpoints only in describePlacement;
neutral range, scoring, weights and persisted coordinates unchanged.

Green: npm run check (1166 tests; initial gzip 109454 B, entry 31347 B,
assets 834541 B), strict spec typecheck. EN/RO light/dark on Chromium and
WebKit: 16 new cases passed, included in 369 production passes without
retries, one WebKit skip for CDP-only scroll. Checked selection changes,
sliders, keyboard, reflection, Today, journal, reload and numeric export.

## 2027-01-01 - #167 Previous practice step (C2)

#166 54958cf Pages and PWA smoke green, 72/72 live without retry.
Red: no previous-step action in Vitest or either browser. Keep one answer
per step in memory, replacing only the edited slot. Progress follows the
current position, never visit count. Header Back exits; restart and exit
clear choices. Wait for initial prompt focus before keyboard traversal.

Green: npm run check (1167 tests; initial gzip 109465 B, entry 31346 B,
assets 834771 B), strict spec typecheck, 62 production Playwright passes
and 48 additional repetitions without retries. Chromium/WebKit, EN/RO,
light/dark at 320 px: touch, keyboard, focus, edits, forward answers,
unanswered steps, completion, restart and re-entry.

## 2027-01-01 - #168 Recheck missed edits and export settings (R7 + V8)

#167 41d992a Pages and PWA smoke green, 72/72 live without retry.
Red: a failed update hid a peer correction after a concurrent history
check consumed its revision. Simulated a same-ID writer in real IndexedDB;
stale display, not data loss. Recheck the skipped ID after failure.
Changing saving during final export verification downloaded the old value.
Recheck available settings before returning JSON; keep partial exports when
initially unavailable. No atomic snapshot across separate storage APIs.

Green: npm run check (1168 tests; initial gzip 109516 B, entry 31387 B,
assets 834992 B), strict spec typecheck, 400 production Playwright passes
plus 24 repetitions without retries. Chromium/WebKit, two tabs with and
without notifications; blocked stale download and verified fresh retry.

## 2027-01-01 - #169 First Today action versus full history (R8)

#168 82e76c3 Pages and deployed PWA passed, 72/72 live without retry.
Red: no independent first-action timestamp. Green: frame hit test, disabled
and covered controls excluded, map opens by touch with either read held.
16 Playwright contracts and 24 benchmark cases (144 fresh contexts, 0/100/5000
per store, both engines, EN/RO × light/dark). Strict hydration typecheck and
npm run check passed (1168 tests, unchanged budgets).

At 5000/store first action medians 41/45.5 ms versus recent 191.4/102.5 ms
(Chromium/WebKit). Keep current reads; no production changes. Method,
limits and full results in docs/history-hydration.md.

## 2027-01-01 - #170 Dependabot review after #169

#169 714194f Pages and PWA smoke passed; 72/72 live without retry.
Three moderate development alerts remain: glob #38 and minimatch #26/#29.
vite-plugin-pwa 2.0.0 -> workbox-build 7.4.1 -> glob 11.1.0 -> minimatch
10.2.6. Latest Workbox requires glob ^11.0.1; glob requires minimatch
^10.1.1. No patched releases in either range. For #38 the Workbox
manifest scan passes cwd, follow and ignore to globSync, not the affected
includeChildMatches:false option. This does not clear the alerts.

npm outdated, npm ls and strict-peer npm ci dry run checked. Production
audit clean; full audit reports four moderate package entries, including
additional glob advisories GHSA-3g3m-2fjr-6pw4 and GHSA-w4g8-mp59-hhc3.
npm audit fix dry run found no compatible changes. Recheck when Workbox
changes its glob range or fixes are backported. No forced downgrade to
vite-plugin-pwa 1.1.0, overrides or lockfile changes.

## 2027-01-01 - #171 History record identity (V7)

#170 7c0be2e docs-only, deploy skipped; 72/72 live on #169.
Red: six unit and four browser failures. Synthetic key/ID mismatches in
either store passed bulk reads and downloaded JSON. No ordinary UI writer
shown to produce this. Check primary keys against values in one transaction
for loading, export and revision gaps. Do not repair, delete or rekey data.
After external correction, retry restores the list and exact export.

Green: npm run check (1174 tests, 109611 B initial gzip), strict spec
typecheck, 192 production Playwright passes and 24 R8 benchmark cases
without retries. At 5000/store, Chromium/WebKit median recent readiness
226.4/114.5 ms vs 191.4/102.5 in R8; first action 46/57.5 ms vs 41/45.5.
Separate runs, not isolated overhead: even empty recent readiness shifted
from 72.1/63 to 74.1/81.5 ms. Extra bulk key request, no second value scan.

## 2027-01-01 - Post-#171 five-axis review

8eac2ff Pages and deployed PWA passed, 72/72 live without retry.
Five AI reviewers proposed and scored ten changes. Local Chromium/WebKit
probes confirmed practice reset and two transient journal errors with
controlled read ordering, not data loss. See docs/cross-review-171.md
for evidence, limits and implementation order. No product changes.

## 2027-01-01 - #172 Practice continuity through Settings (C9)

Red: remount lost edited answers; all eight browser variants returned to
step one instead of two. Keep step and answer IDs in tab memory during
Settings only. Verify storage before restoring after a missed peer clear.
Discard answers on completion, restart, exit or clear. No persistent draft,
history or export schema changes. V9 remains separate.

Green: npm run check (1176 tests, gzip initial 109975 B, entry 30833 B,
assets 836680 B), strict spec typecheck, 292 production Playwright passes
without retries plus 20 targeted passes. EN/RO × light/dark in Chromium
and WebKit: navigation, language, focus, completion, local and silent peer
clear, journal draft, Romanian diacritics after save, reload and JSON export.
Keep practice-only clear cases outside the 72-test live inventory.

## 2027-01-01 - #173 Word context and partial fit (P9 + P10)

#172 223fa25 Pages and PWA smoke passed; 72/72 live without retry.
Red: missing self-worth context on three paths and plural feedback for
one result (four unit failures and two RO dark browser failures).
Share one visible, accessible note across relevant options. Use actual
result count for partial fit, including multiple named words without a
selector. No changes to risk rules, stored records or Google queries.

Green: npm run check (1179 tests, gzip initial 110064 B, entry 30842 B,
assets 837190 B), strict spec typecheck, 24 targeted and 488 extended
production Playwright passes, no retries. Chromium/WebKit EN/RO × light/dark:
contrast, narrow layouts, persistence, diacritics, drafts, export, Google
and crisis routes. Partial fit survives exploration and exports as partly
without exporting the explanatory message.

First CI run caught an old plural-only regex in reflection-trust on both
engines. Reproduced locally, asserted the full single-word hint instead,
retained neutral-step and journal checks. 240 additional reflection cases
passed without retries after the test correction.

## 2027-01-02 - Clean UI review on ded3268

Local Chromium/WebKit mobile snapshots, EN/RO light/dark across two sizes.
RO 320x568 WebKit: temporary DOM variants brought visible target centers
from 0 to 6/6 quick words and 0 to 4/5 practice answers. Map observation
action remained below the viewport after placement in the current build.
Local comparison: .reports/clean-ded3268/index.html. No product edits.

## 2027-01-02 - CL1 + CL5: Today and Explore

Verified #173 Pages deployment b31f21f and 72 live cases without retries.
Removed redundant introductions and route hints; kept both Explore groups,
privacy choices and revision context. Red first: four copy cases, mobile
hit tests and a separate regression for the revision heading.
Production before/after, full button edges reachable without scrolling:
320x568 RO dark WebKit / EN light Chromium: Today 0/6 and 2/6 to 6/6;
Explore 1/5 to 5/5. At 393x742 RO light Chromium / EN dark WebKit,
Today stayed 6/6 and Explore went from 3/5 to 5/5.
Local comparison: .reports/clean-174/index.html. Passed npm run check
(1184 tests, 109702 initial gzip bytes, 835323 asset bytes), strict spec
type check and 236 mobile Playwright cases without retries.
CI exposed the old 80px descriptive-card assertion on both engines.
Reproduced at all four sizes. Check full visibility and compact row
minimums only in Explore; 82 layout and entry cases passed locally.

## 2027-01-02 - CL2: word-free map action

Verified #174 Pages 29d4609 and 72 live regressions without retries.
Condensed the map introduction; kept approximation and optional wording.
Include the observation action in the existing suggestion scroll. At
(65, 200) the button ended 79px below the viewport before and 11px
inside after, across EN/RO light/dark samples at 320x568 and 393x742.
Local comparison: .reports/clean-175/index.html.
WebKit exposed a 48px shift mid-drag on suggestion refresh. Guarding
the whole active gesture instead of one render reduced it to 0px.
Red first for copy, visibility and drag refresh. Passed npm run check
(1186 tests, 109644 initial gzip bytes, 835299 assets), strict spec types,
345 browser cases without retries; native CDP scroll Chromium-only.

## 2027-01-02 - Compact vocabulary practice

Verified #175 Pages 4c82f37, deployed smoke and 72 live cases without retries.
Keep the contrast and example available before answering through a native
disclosure reset per step. Pair the two alternative responses. Reveal the
actions after a choice without covering feedback or changing answer focus.
Production first-step hit tests: 0/5 to 5/5 at 320x568 (RO dark WebKit,
EN light Chromium), 2/5 to 5/5 at 393x742 (RO light Chromium, EN dark WebKit).
Local pairs: .reports/clean-176/index.html. Red first for disclosure,
reachability and feedback overlap. Passed npm run check (1186 tests,
109611 initial gzip bytes, 835930 assets), strict spec types and 166
Playwright cases without retries including keyboard, resume and restart.
CI caught the old always-open assumption on offline PWA update. Reproduced
locally, then opened the comparison before checking both texts. All 24 PWA
cases passed without retries on temporary port 4274 (4174 occupied).

## 2027-01-02 - Compact reflection choices

Verified #176 Pages b36a8b4 and PWA smoke, then 72 live cases without
retries. CSS-only product change: quieter saved status, plain named
results and wrapping pairs of suggestions with 48px minimum height.
At 320x568 the four-word reflection action ended below the viewport
by 142px RO dark WebKit / 108px EN light Chromium, now inside by
58px / 61px. Local comparison: .reports/clean-177/index.html.
Eight red layout cases first. Passed strict spec types, npm run check
(1186 tests, 109601 initial JS gzip bytes, 836436 assets) and 694
production Playwright cases without retries, including crisis and storage.
