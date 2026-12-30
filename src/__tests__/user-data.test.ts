import { describe, expect, it } from 'vitest'
import { buildUserDataExport } from '../data/user-data'
import type { PreferenceSnapshot } from '../data/storage'
import type { ChainAnalysisEntry, Session } from '../data/types'
import { addReflectionDetail } from '../data/session'
import { decodeSessions } from '../data/record-validation'

const preferences: PreferenceSnapshot = {
  model: 'somatic',
  language: 'ro',
  saveSessions: true,
  dimensionalAxisHintSeen: true,
  allowExternalAI: false,
  theme: 'dark',
  dismissedHints: ['somatic'],
}

const session: Session = {
  id: 'session-1',
  timestamp: 1,
  modelId: 'somatic',
  entryRoute: 'body',
  selections: [{
    emotionId: 'chest',
    label: { ro: 'Piept', en: 'Chest' },
    extras: { sensationType: 'tension', intensity: 2 },
  }],
  results: [{ id: 'anxiety', label: { ro: 'anxietate', en: 'anxiety' }, color: '#f00' }],
  crisisTier: 'none',
  selectedNeed: 'slow breathing and safety',
  nextStep: 'Pause for three slow breaths.',
}

const chain: ChainAnalysisEntry = {
  id: 'chain-1',
  timestamp: 2,
  triggeringEvent: 'message',
  vulnerabilityFactors: 'little sleep',
  promptingEvent: 'feedback',
  emotion: 'anxiety',
  urge: 'avoid',
  action: 'paused',
  consequence: 'felt steadier',
}

describe('complete user-data export', () => {
  it('projects only schema 3 fields, including nested labels, body scores and both exercise formats', () => {
    const label = { en: 'snapshot', ro: 'instantaneu' }
    const extra = { privateDraft: 'not for export' }
    const result = { ...session.results[0], description: label, needs: label, needId: 'grounding' as const,
      matchStrength: label, componentLabels: [label], hierarchyPath: [label], valence: 0, arousal: -1, score: 2 }
    const current = { ...session, results: [result], selectedResultIds: ['anxiety'], reflectionAnswer: 'no' as const,
      categoricalNo: true as const, explicitFit: true as const, interventionResponse: 'same' as const }
    const placement: Session = { id: 'map', timestamp: 3, modelId: 'dimensional', entryRoute: 'affect',
      selections: [], results: [], crisisTier: 'none', placement: { valence: 0, arousal: 1 } }
    const exercise = { id: 'new', version: 2 as const, timestamp: 4, situation: '', noticed: 'eu', response: '', outcome: '' }
    const marked = { ...label, ...extra }
    const selection = session.selections[0]
    const sessions = decodeSessions([{ ...current, ...extra, selections: [{ ...selection, ...extra,
      label: { ...selection.label, ...extra }, extras: { ...selection.extras, ...extra } }],
      results: [{ ...result, ...extra, label: { ...result.label, ...extra }, description: marked, needs: marked,
        matchStrength: marked, componentLabels: [marked], hierarchyPath: [marked] }] },
    { ...placement, placement: { ...placement.placement, ...extra } }])
    const entries = [{ ...chain, ...extra, version: 1 }, { ...exercise, ...extra, emotion: 'legacy' }]
    const before = structuredClone({ sessions, entries })
    const snapshot = { ...preferences, ...extra }
    const data = JSON.parse(JSON.stringify(buildUserDataExport(sessions, entries, snapshot, 'now')))
    expect(data).toStrictEqual({ schemaVersion: 3, exportedAt: 'now', sessions: [current, placement],
      chainEntries: [chain, exercise], preferences })
    expect({ sessions, entries }).toStrictEqual(before)
  })

  it('does not pass objects through untyped score or sensation fields', () => {
    const secret = { privateDraft: 'draft' }
    const records = decodeSessions([{ ...session, results: [{ ...session.results[0], score: secret }],
      selections: [{ ...session.selections[0], extras: { intensity: secret, sensationType: secret } }] }])
    expect(JSON.stringify(buildUserDataExport(records, [], null))).not.toContain('privateDraft')
  })

  it('exports additive choice IDs and original snapshots without rewriting older or user-authored text', () => {
    const current = addReflectionDetail({ ...session, id: 'new' }, {
      selectedNeedId: 'grounding', selectedNeed: 'ancorare', nextStepId: 'write', nextStep: 'Text at selection time',
    })
    const before = structuredClone([session, chain])
    const exported = buildUserDataExport([current, session], [chain], preferences)
    expect(exported.schemaVersion).toBe(3)
    expect(decodeSessions(exported.sessions)).toEqual([current, session])
    expect(exported.sessions[0]).toMatchObject({ selectedNeedId: 'grounding', selectedNeed: 'ancorare', nextStepId: 'write' })
    expect(exported.sessions[1]).not.toHaveProperty('selectedNeedId')
    expect(exported.chainEntries).toEqual([chain])
    expect([session, chain]).toEqual(before)
  })
  it('includes sessions, chains, preferences, and schema metadata without changing raw IDs', () => {
    const exported = buildUserDataExport([session], [chain], preferences, '2026-07-23T00:00:00.000Z')

    expect(exported).toEqual({
      schemaVersion: 3,
      exportedAt: '2026-07-23T00:00:00.000Z',
      sessions: [session],
      chainEntries: [chain],
      preferences,
    })
    expect(exported.sessions[0].selections[0].emotionId).toBe('chest')
    expect(exported.sessions[0].selections[0].extras?.sensationType).toBe('tension')
  })

  it('marks unavailable preferences without substituting defaults or losing journal data', () => {
    expect(buildUserDataExport([session], [chain], null)).toEqual({
      schemaVersion: 3, exportedAt: expect.any(String), sessions: [session], chainEntries: [chain],
      preferences: null, preferencesUnavailable: true,
    })
  })

  it('exports new four-part reflections alongside legacy chain records without rewriting either', () => {
    const current: ChainAnalysisEntry = {
      id: 'chain-2',
      timestamp: 3,
      version: 2,
      situation: 'A plan changed.',
      noticed: 'Tension and worry.',
      response: 'I paused.',
      outcome: 'More time might help.',
    }

    const exported = buildUserDataExport([session], [current, chain], preferences, '2026-08-13T00:00:00.000Z')

    expect(exported.schemaVersion).toBe(3)
    expect(exported.chainEntries).toEqual([current, chain])
    expect(exported.chainEntries[0]).not.toHaveProperty('triggeringEvent')
    expect(exported.chainEntries[1]).not.toHaveProperty('version')
  })
})
