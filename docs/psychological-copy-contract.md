# Psychological Copy Contract

**Version:** 1.5
**Date:** 2026-12-20
**Scope:** Onboarding, Reflection and Journal summaries, catalog synthesis, emotion descriptions,
inferred needs, somatic explanations, and crisis-adjacent behavior and copy.

## Product Boundary

Emot-ID supports emotion vocabulary and self-reflection. It does not diagnose, assess immediate
risk, infer causes, or establish what a person feels. Model output is a set of possibilities. The
user remains the authority on their experience.

This contract governs English and Romanian together. A review is incomplete until both languages
express the same uncertainty, agency, safety boundary, and action level.

## Required Principles

1. **Possibility, not finding.** Use "may", "can", "could", "one possibility", or an invitation to
   notice. Do not present a generated label, need, body association, or explanation as fact.
2. **User authority.** Make room to reject, revise, or ignore every interpretation. Do not reward
   agreement or frame disagreement as resistance.
3. **Observation before explanation.** Describe model placement or commonly reported experiences
   separately from possible meaning. Never turn correlation into an individual causal claim.
4. **No diagnosis or risk inference.** A word, map point, body sensation, pattern, or combination
   cannot establish a disorder, severity, danger, or self-harm intent.
5. **Needs are options.** Offer needs and next steps for consideration. Do not say that a generated
   result proves what the user needs or should do.
6. **Choice and stoppability.** Exercises are optional, can be skipped, and should say when to stop
   if they may intensify discomfort.
7. **Nonjudgmental language.** Avoid universal claims such as "healthy", "toxic", "normal",
   "abnormal", or claims about worth, maturity, resilience, or self-awareness.
8. **Proportionate directness.** Ordinary reflection stays tentative. Verified crisis resources
   may use direct action language when the user reports possible immediate danger or self-harm;
   selected labels alone never justify that conclusion.
9. **Evidence-local summaries.** A longitudinal summary counts only entries containing its own
   relevant evidence. Unrelated reflections cannot unlock a body, valence, or vocabulary claim.
   An explicit "Partly" excludes even checked words from vocabulary and valence, not from
   the individual entry. Body observations still count. Do not treat a legacy answer
   inferred from the number of checked words as an explicit judgment.
   Labels describe observations or counts, never traits, trends, or a person's overall mood.
10. **Uncertainty is not performance.** `Not sure` is an equal reflection choice. Do not total,
    grade, reward, or contrast certainty and uncertainty as success and failure.

## Approved Patterns

- "X is one of the suggestions. Does that fit?"
- "X can sometimes involve..."
- "One possibility to consider is..."
- "This describes placement in the model, not cause or severity."
- "Keep only what fits your experience."
- "The word alone cannot show whether you are in danger."
- "If you may be in immediate danger, contact emergency services."

Romanian equivalents should preserve the same force:

- "X este una dintre sugestii. Se potrivește?"
- "X poate include uneori..."
- "O posibilitate de luat în considerare este..."
- "Poziția în model nu stabilește cauza sau gravitatea."
- "Păstrează doar ce se potrivește experienței tale."

## Prohibited Patterns

- "You are experiencing X" when X was generated rather than directly stated.
- "Your body/system is telling you..." or "Your body needs..."
- "X means...", "X proves...", "X is a signal that...", or "X is caused by..."
- "You need..." based only on a label or model result.
- Diagnostic labels, treatment claims, or promises of healing.
- Claims that one exercise resets, regulates, heals, or fixes the nervous system.
- Universal claims that an emotion or combination is healthy, destructive, adaptive, or evidence
  of a personal trait.
- Crisis escalation that treats selected words as evidence of present danger or self-harm intent.

## Somatic Boundary

Published bodily maps describe group-level self-reports, not a diagnostic map for an individual.
Body copy must distinguish:

- what the user directly selected;
- a group-level or catalog association;
- a possible interpretation;
- an unknown cause.

Do not infer an emotion from a sensation without showing it as a revisable suggestion. Do not claim
that a location, side of the body, or intensity establishes psychological meaning.

## Crisis Exception

Crisis tiers and combinations remain deterministic, auditable prompts for making support visible.
They are not assessments. Crisis copy must:

- derive visibility only from the current result; historical entries never increase urgency;
- state that labels cannot determine danger or self-harm intent;
- keep verified resources visible before tier-4 reflection details;
- allow direct emergency language only as a conditional ("if this is true" / "if you are unsure");
- preserve the user's ability to continue to reflection after acknowledging the support prompt.

Changes to crisis rules, thresholds, combinations, ordering, or gating require explicit safety
tests and a separate review.

## Provenance States

- `reviewed`: a bilingual description or controlled need decision was reviewed against this
  contract and is stored in catalog source data. `needId: null` records an intentional
  no-suggestion decision without exposing runtime guidance.
- absent: runtime hydration exposes no description or inferred need when reviewed provenance is
  missing. It does not synthesize psychological guidance from labels or legacy free text.
- `curated-hypothesis`: a somatic association is product curation, even when a group-level bodily
  map informed it. Weights, intensity thresholds, and sensation types are not presented as
  research-derived measures.

Catalog loading and `npm run check-copy` fail closed when source data bypasses these states.
See [Catalog and Somatic Provenance](catalog-and-somatic-provenance.md).

## Review Checklist

- English and Romanian changed together.
- Suggested language uses uncertainty and preserves rejection.
- No diagnosis, causal certainty, trait judgment, or unsupported physiological mechanism.
- Suggested need/action remains optional and context-dependent.
- Crisis directness is conditional and does not infer danger from labels.
- Somatic claims identify their evidence level and limitations.
- Unit tests cover contract regressions; Playwright covers the rendered critical journey.
- Source, reviewer, scope, and unresolved limitations are recorded in the iteration log.

## Evidence Basis

- [SAMHSA, Trauma-Informed Approaches and Programs](https://www.samhsa.gov/mental-health/trauma-violence/trauma-informed-approaches-programs):
  safety, trust, collaboration, empowerment, voice, and choice.
- [World Health Organization, Psychological First Aid](https://www.who.int/publications-detail-redirect/9789241548205):
  humane, supportive, practical help that respects dignity, culture, and abilities without pressure
  or false promises.
- [Nummenmaa et al., Bodily maps of emotions](https://pmc.ncbi.nlm.nih.gov/articles/PMC3896150/):
  group-level self-reported bodily sensation maps; not an individual diagnostic instrument.
- [Systematic review of diagnostic uncertainty communication](https://pmc.ncbi.nlm.nih.gov/articles/PMC9971421/):
  supports explicit, patient-centered communication of uncertainty.

These sources inform interaction and copy principles. They do not validate Emot-ID as a clinical
instrument.
