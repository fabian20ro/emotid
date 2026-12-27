import { describe, expect, it } from 'vitest'
import { somaticModel } from '../models/somatic'
import type { SomaticRegion } from '../models/somatic/types'
import { createSession } from '../data/session'
import { buildCheckInCompletion, canSkipBodySuggestions } from '../features/check-in/workflow/build-completion'
import { decodeSessions } from '../data/record-validation'
import { getResultRelationship, isSessionEligibleForPatterns } from '../data/session-policy'

describe('body observations without suggested emotions', () => {
  it('only offers a shortcut for nonempty suggestions with no support prompt, including combined signals', () => {
    const signals = Object.values(somaticModel.allEmotions).flatMap(region =>
      region.commonSensations.flatMap(selectedSensation =>
        ([1, 2, 3] as const).map(selectedIntensity => ({ ...region, selectedSensation, selectedIntensity }))))
    const counts = { none: 0, tier1: 0, tier2: 0, tier3: 0, tier4: 0 }
    for (const [index, first] of signals.entries()) {
      for (const second of [undefined, ...signals.slice(index + 1)]) {
        if (first.id === second?.id) continue
        const selections = second ? [first, second] : [first]
        const results = somaticModel.analyze(selections)
        const input = { route: 'body' as const, modelId: somaticModel.id, selections, results }
        const { crisisTier } = buildCheckInCompletion(input)
        counts[crisisTier]++
        const offered = canSkipBodySuggestions(results)
        expect(offered).toBe(results.length > 0 && crisisTier === 'none')
        if (offered) expect(buildCheckInCompletion({ ...input, results: [] }).crisisTier).toBe(crisisTier)
      }
    }
    expect(counts.tier1).toBeGreaterThan(0)
    expect(counts.tier2).toBeGreaterThan(0)
    expect(counts).toMatchObject({ tier3: 0, tier4: 0 })
  })

  it.each([
    ['tier3', ['despair', 'helpless']],
    ['tier4', ['despair', 'helpless', 'numb']],
  ] as const)('also protects future %s combinations', (tier, ids) => {
    const results = ids.map(id => ({ id, label: { en: id, ro: id }, color: '#555' }))
    expect(buildCheckInCompletion({ route: 'body', modelId: somaticModel.id, selections: [], results }).crisisTier).toBe(tier)
    expect(canSkipBodySuggestions(results)).toBe(false)
  })

  it('round-trips every eligible single signal without inventing labels or contributing to patterns', () => {
    let combinations = 0
    let empty = 0
    for (const region of Object.values(somaticModel.allEmotions) as SomaticRegion[]) {
      for (const selectedSensation of region.commonSensations) {
        for (const selectedIntensity of [1, 2, 3]) {
          combinations++
          const selection = { ...region, selectedSensation, selectedIntensity }
          const results = somaticModel.analyze([selection])
          if (!results.length) empty++
          else if (!canSkipBodySuggestions(results)) continue
          const session = createSession(buildCheckInCompletion({ route: 'body', modelId: somaticModel.id, selections: [selection], results: [] }))
          expect(decodeSessions([session])).toEqual([session])
          expect(session.results).toEqual([])
          expect(getResultRelationship(session)).toBe('observation')
          expect(isSessionEligibleForPatterns(session)).toBe(false)
          expect(session.crisisTier).toBe('none')
        }
      }
    }
    expect(combinations).toBe(183)
    expect(empty).toBe(64)
  })

  it('rejects malformed observation records and inferred content attached to them', () => {
    const selection = { ...somaticModel.allEmotions.chest, selectedSensation: 'pressure', selectedIntensity: 1 }
    const session = createSession(buildCheckInCompletion({ route: 'body', modelId: somaticModel.id, selections: [selection], results: [] }))
    for (const change of [
      { entryRoute: 'quick' }, { selectedNeed: 'grounding' }, { reflectionAnswer: 'yes' },
      { selectedNeedId: 'grounding' }, { nextStepId: 'write' },
      { selections: [] }, { crisisTier: 'tier4' }, { outcome: 'unknown' },
      { selections: [{ ...session.selections[0], extras: { sensationType: 'pressure', intensity: '1' } }] },
    ]) expect(() => decodeSessions([{ ...session, ...change }])).toThrow()
  })
})
