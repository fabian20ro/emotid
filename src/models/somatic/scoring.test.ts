import { describe, it, expect } from 'vitest'
import { analyzeSomaticSelections, scoreSomaticSelections } from './scoring'
import { somaticRegions } from './index'
import { getCrisisTier } from '../distress'
import type { SomaticSelection } from './types'

describe('scoreSomaticSelections', () => {
  it('returns identical suggestions for both orders of every catalog pair', () => {
    const choices = Object.values(somaticRegions).flatMap(region =>
      region.commonSensations.flatMap(selectedSensation =>
        ([1, 2, 3] as const).map(selectedIntensity => ({ ...region, selectedSensation, selectedIntensity }))))
    const describeChoice = (s: SomaticSelection) => `${s.id}/${s.selectedSensation}/${s.selectedIntensity}`
    for (const a of choices) for (const b of choices) {
      if (a.id >= b.id) continue
      const forward = scoreSomaticSelections([a, b])
      const reverse = scoreSomaticSelections([b, a])
      expect(reverse, `${describeChoice(a)} + ${describeChoice(b)}`).toEqual(forward)
    }
  })

  it('does not drop support when grief ties curiosity for the last slot', () => {
    const throat = { ...somaticRegions.throat, selectedSensation: 'pressure', selectedIntensity: 1 } as const
    const chest = { ...somaticRegions.chest, selectedSensation: 'lightness', selectedIntensity: 2 } as const
    for (const pair of [[throat, chest], [chest, throat]]) {
      const ids = scoreSomaticSelections(pair).map(r => r.id)
      expect(getCrisisTier(ids)).toBe('tier1')
      expect(ids).toEqual(['joy', 'relief', 'hope', 'grief'])
    }
  })

  it('breaks a three-way tie at the fourth slot by emotion ID, not input order', () => {
    const hands = { ...somaticRegions.hands, selectedSensation: 'tension', selectedIntensity: 2 } as const
    const chest = { ...somaticRegions.chest, selectedSensation: 'warmth', selectedIntensity: 2 } as const
    for (const pair of [[hands, chest], [chest, hands]]) {
      const results = scoreSomaticSelections(Object.freeze(pair))
      expect(results.map(r => [r.id, r.score])).toEqual([
        ['love', 1.8], ['anger', 1.6], ['frustration', 1.2], ['pride', 1.2],
      ])
    }
  })

  it('keeps sums, strengths and contributing labels stable across every three-region permutation', () => {
    const [a, b, c] = [somaticRegions.chest, somaticRegions.head, somaticRegions.stomach]
      .map(region => ({ ...region, selectedSensation: 'tension', selectedIntensity: 2 } as const))
    const expected = scoreSomaticSelections([a, b, c])
    expect(expected[0].id).toBe('anxiety')
    expect(expected[0].score).toBeCloseTo(4.8)
    for (const order of [[a, c, b], [b, a, c], [b, c, a], [c, a, b], [c, b, a]]) {
      expect(scoreSomaticSelections(Object.freeze(order))).toEqual(expected)
    }
  })

  it('rejects incomplete or invalid body signals at the analysis boundary', () => {
    const chest = somaticRegions.chest
    const invalidIntensity = {
      ...chest,
      selectedSensation: 'tension',
      selectedIntensity: 4,
    }

    expect(analyzeSomaticSelections([chest])).toEqual([])
    expect(analyzeSomaticSelections([invalidIntensity])).toEqual([])
  })

  it('should return an empty array if no selections are provided', () => {
    const results = scoreSomaticSelections([])
    expect(results).toEqual([])
  })

  it('should correctly calculate score for a single selection', () => {
    const selections = [{
      group: 'head',
      selectedSensation: 'pressure',
      selectedIntensity: 2,
      emotionSignals: [
        {
          emotionId: 'anger',
          sensationType: 'pressure',
          minIntensity: 2,
          weight: 1.0,
          source: 'curated-hypothesis'
        }
      ]
    }] as unknown as SomaticSelection[]

    const results = scoreSomaticSelections(selections)
    expect(results).toHaveLength(1)
    expect(results[0].id).toBe('anger')
    expect(results[0].score).toBe(2.0)
  })

  it('should add contributions without inferring cross-body coherence', () => {
    const selections = [
      {
        group: 'head',
        selectedSensation: 'pressure',
        selectedIntensity: 2,
        emotionSignals: [{
          emotionId: 'anger',
          sensationType: 'pressure',
          minIntensity: 2,
          weight: 1.0,
          source: 'curated-hypothesis'
        }]
      },
      {
        group: 'torso',
        selectedSensation: 'pressure',
        selectedIntensity: 2,
        emotionSignals: [{
          emotionId: 'anger',
          sensationType: 'pressure',
          minIntensity: 2,
          weight: 1.0,
          source: 'curated-hypothesis'
        }]
      }
    ] as unknown as SomaticSelection[]

    const results = scoreSomaticSelections(selections)
    expect(results).toHaveLength(1)
    expect(results[0].score).toBeCloseTo(4.0)
  })

  it('should add contributions from the same body group', () => {
    const selections = [
      {
        group: 'head',
        selectedSensation: 'pressure',
        selectedIntensity: 2,
        emotionSignals: [{
          emotionId: 'anger',
          sensationType: 'pressure',
          minIntensity: 2,
          weight: 1.0,
          source: 'curated-hypothesis'
        }]
      },
      {
        group: 'head',
        selectedSensation: 'pressure',
        selectedIntensity: 2,
        emotionSignals: [{
          emotionId: 'anger',
          sensationType: 'pressure',
          minIntensity: 2,
          weight: 1.0,
          source: 'curated-hypothesis'
        }]
      }
    ] as unknown as SomaticSelection[]

    const results = scoreSomaticSelections(selections)
    expect(results).toHaveLength(1)
    expect(results[0].score).toBe(4.0)
  })

  it('should skip emotion signals whose sensationType does not match the selected sensation', () => {
    const selections = [{
      group: 'head',
      selectedSensation: 'pressure',
      selectedIntensity: 2,
      emotionSignals: [
        {
          emotionId: 'anger',
          sensationType: 'tension',
          minIntensity: 1,
          weight: 5.0,
          source: 'curated-hypothesis'
        },
        {
          emotionId: 'calm',
          sensationType: 'pressure',
          minIntensity: 2,
          weight: 1.0,
          source: 'curated-hypothesis'
        }
      ]
    }] as unknown as SomaticSelection[]

    const results = scoreSomaticSelections(selections)
    expect(results).toHaveLength(1)
    expect(results[0].id).toBe('calm')
    expect(results[0].score).toBe(2.0)
  })

  it('should skip emotion signals whose minIntensity exceeds selected intensity', () => {
    const selections = [{
      group: 'head',
      selectedSensation: 'pressure',
      selectedIntensity: 1,
      emotionSignals: [
        {
          emotionId: 'anger',
          sensationType: 'pressure',
          minIntensity: 2,
          weight: 3.0,
          source: 'curated-hypothesis'
        },
        {
          emotionId: 'calm',
          sensationType: 'pressure',
          minIntensity: 1,
          weight: 1.5,
          source: 'curated-hypothesis'
        }
      ]
    }] as unknown as SomaticSelection[]

    const results = scoreSomaticSelections(selections)
    expect(results).toHaveLength(1)
    expect(results[0].id).toBe('calm')
    expect(results[0].score).toBeCloseTo(1.5)
  })

  it('should return empty array when all signals fail sensationType or minIntensity gates', () => {
    const selections = [{
      group: 'head',
      selectedSensation: 'warmth',
      selectedIntensity: 1,
      emotionSignals: [
        {
          emotionId: 'anger',
          sensationType: 'pressure',
          minIntensity: 3,
          weight: 5.0,
          source: 'curated-hypothesis'
        }
      ]
    }] as unknown as SomaticSelection[]

    const results = scoreSomaticSelections(selections)
    expect(results).toEqual([])
  })
})
