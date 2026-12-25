import { describe, expect, it } from 'vitest'
import type { Session } from './types'
import { getCanonicalEmotion } from '../models/catalog'
import {
  JOURNAL_SUMMARY_MIN_ENTRIES,
  getJournalSummary,
} from './journal-evidence'

const NOW = new Date('2026-08-13T12:00:00Z').getTime()

function getJournalEvidence(sessions: Session[], now: number) {
  return getJournalSummary(sessions, now).evidence
}

function session(index: number, overrides: Partial<Session> = {}): Session {
  return {
    id: `session-${index}`,
    timestamp: NOW - index * 1_000,
    modelId: 'quick-check-in',
    entryRoute: 'quick',
    selections: [{ emotionId: 'calm', label: { ro: 'calm', en: 'calm' } }],
    results: [{ id: 'calm', label: { ro: 'calm', en: 'calm' }, color: '#fff', valence: 0.5 }],
    crisisTier: 'none',
    ...overrides,
  }
}

describe('Journal evidence policy', () => {
  it('counts approved vocabulary aliases across paths without merging entries or changing valence', () => {
    const word = (id: string, valence: number) => ({ id, label: getCanonicalEmotion(id)!.label, color: '#fff', valence })
    const bad = word('overwhelmed_bad', -0.5)
    const fear = word('overwhelmed_fear', 0)
    const quick = word('overwhelmed', 0.5)
    const sad = word('disappointed_sad', -0.5)
    const disgust = word('disappointed_disg', -0.5)
    expect([bad.label, fear.label]).toEqual([quick.label, quick.label])
    expect(sad.label).toEqual(disgust.label)
    const entries = [
      session(0, { entryRoute: 'words', results: [bad, fear] }),
      session(1, { results: [quick] }),
      session(2, { entryRoute: undefined, results: [sad] }),
      session(3, { entryRoute: 'body', results: [disgust, bad], selectedResultIds: [disgust.id] }),
      session(4, { results: [bad], reflectionAnswer: 'no' }),
      session(5, { entryRoute: 'body', results: [fear] }),
    ]
    const original = structuredClone(entries)
    const { vocab, valence } = getJournalSummary(entries, NOW)
    expect(vocab).toEqual({
      totalSessions: 4, uniqueEmotionCount: 2,
      topActiveEmotions: [
        { id: quick.id, label: quick.label, count: 3 },
        { id: disgust.id, label: disgust.label, count: 2 },
      ],
    })
    expect(valence).toEqual({ entries: 4, total: 5, pleasant: 1, neutral: 1, unpleasant: 3 })
    expect(getJournalSummary(entries.slice().reverse(), NOW).vocab).toEqual(vocab)
    expect(entries).toEqual(original)
  })

  it('groups before ranking the top six and keeps unrelated identical labels separate', () => {
    const entries = ['a', 'b', 'c', 'd', 'e', 'f', 'overwhelmed_fear', 'overwhelmed_bad'].map((id, i) =>
      session(i, { results: [{ ...session(i).results[0], id }] }))
    const { vocab } = getJournalSummary(entries, NOW)
    expect(vocab.uniqueEmotionCount).toBe(7)
    expect(vocab.topActiveEmotions).toHaveLength(6)
    expect(vocab.topActiveEmotions[0]).toMatchObject({ id: 'overwhelmed', count: 2 })
  })

  it('schedules only eligible numeric entries, including the next start after clock rollback', () => {
    const future = session(1, { timestamp: NOW + 100 })
    const ignored = [
      session(2, { timestamp: NOW - 7 * 86400000 }),
      session(3, { timestamp: NOW + 1, reflectionAnswer: 'no' }),
      session(4, { timestamp: NOW + 2, results: [{ ...future.results[0], valence: undefined }] }),
    ]
    expect(getJournalSummary(ignored, NOW).nextChangeAt).toBeUndefined()
    const sessions = [session(0), future, ...ignored]
    expect(getJournalSummary(sessions, NOW).nextChangeAt).toBe(future.timestamp)
    expect(getJournalSummary(sessions, future.timestamp).nextChangeAt).toBe(NOW + 7 * 86400000)
  })

  it('returns only the displayed aggregates, without unused historical buckets or milestones', () => {
    expect(getJournalSummary([], NOW)).toEqual({
      vocab: { totalSessions: 0, uniqueEmotionCount: 0, topActiveEmotions: [] },
      valence: { pleasant: 0, neutral: 0, unpleasant: 0, total: 0, entries: 0 },
      somatic: { totalSomaticSessions: 0, regionFrequencies: [] },
      evidence: { vocabulary: false, valence: false, somatic: false },
    })
  })

  it('counts all distinct words across models but returns the six most frequent with stable label ties', () => {
    const sessions = ['g', 'f', 'e', 'd', 'c', 'b', 'a', 'g'].map((name, i) => session(i, {
      modelId: i % 2 ? 'wheel' : 'quick-check-in',
      results: [{ id: String(122 - name.charCodeAt(0)), label: { en: name, ro: name }, color: '#fff' }],
    }))
    const { vocab } = getJournalSummary(sessions, NOW)
    expect(vocab.totalSessions).toBe(8)
    expect(vocab.uniqueEmotionCount).toBe(7)
    expect(vocab.topActiveEmotions.map(word => [word.label.en, word.count])).toEqual([
      ['g', 2], ['a', 1], ['b', 1], ['c', 1], ['d', 1], ['e', 1],
    ])
  })

  it('keeps observed regions even when suggested words were rejected; skips empty observations', () => {
    const sessions = ['arm', 'head', 'chest', 'leg', 'leg', ''].map((id, i) => session(i, {
      modelId: 'somatic', entryRoute: 'body', reflectionAnswer: 'no',
      selections: id ? [{ emotionId: id, label: { en: id, ro: id } }] : [],
    }))
    const { somatic, vocab, valence } = getJournalSummary(sessions, NOW)
    expect(somatic).toEqual({ totalSomaticSessions: 5, regionFrequencies: [
      { regionId: 'leg', count: 2 }, { regionId: 'arm', count: 1 }, { regionId: 'head', count: 1 },
    ] })
    expect(vocab.totalSessions).toBe(0)
    expect(valence.total).toBe(0)
  })

  it('keeps both neutral endpoints and ignores non-finite valence', () => {
    const sessions = [-0.11, -0.1, 0, 0.1, 0.11, NaN, Infinity].map((valence, i) =>
      session(i, { results: [{ ...session(i).results[0], valence }] }))
    expect(getJournalSummary(sessions, NOW).valence).toMatchObject({
      entries: 5, total: 5, pleasant: 1, neutral: 3, unpleasant: 1,
    })
  })

  it('distinguishes all retained words from classified occurrences and contributing entries', () => {
    const word = session(0).results[0]
    const sessions = [
      session(0, { results: [word, { ...word, id: 'neutral', valence: 0 }] }),
      session(1, { results: [{ ...word, valence: -0.5 }] }),
      session(2, { results: [{ ...word, valence: undefined }] }),
      session(3, { reflectionAnswer: 'no' }),
      session(4),
    ]
    const { vocab, valence } = getJournalSummary(sessions, NOW)
    expect(vocab.totalSessions).toBe(4)
    expect(valence).toMatchObject({ entries: 3, total: 4, pleasant: 2, neutral: 1, unpleasant: 1 })
    expect(getJournalSummary(sessions.slice(1), NOW).evidence.valence).toBe(false)
  })

  it('uses the same rolling interval as the displayed counts', () => {
    const boundary = NOW - 7 * 86400000
    for (const timestamp of [boundary, NOW + 1]) {
      expect(getJournalEvidence([session(0), session(1), session(2, { timestamp })], NOW).valence).toBe(false)
    }
    expect(getJournalEvidence([session(0), session(1), session(2, { timestamp: boundary + 1 })], NOW).valence).toBe(true)
  })

  it('requires an actual retained word, not just a stored selection id', () => {
    expect(getJournalEvidence([session(0), session(1), session(2, { selectedResultIds: ['missing'] })], NOW).vocabulary).toBe(false)
  })

  it('requires three relevant entries for each summary', () => {
    expect(JOURNAL_SUMMARY_MIN_ENTRIES).toBe(3)
    expect(getJournalEvidence([session(0), session(1)], NOW)).toEqual({
      vocabulary: false,
      valence: false,
      somatic: false,
    })
  })

  it('unlocks vocabulary and weekly valence from three eligible current entries', () => {
    expect(getJournalEvidence([session(0), session(1), session(2)], NOW)).toEqual({
      vocabulary: true,
      valence: true,
      somatic: false,
    })
  })

  it('does not count rejected or unconfirmed suggestions as vocabulary or valence evidence', () => {
    const sessions = [
      session(0),
      session(1, { entryRoute: 'affect', reflectionAnswer: 'no' }),
      session(2, { entryRoute: 'body', reflectionAnswer: undefined }),
    ]

    expect(getJournalEvidence(sessions, NOW)).toEqual({
      vocabulary: false,
      valence: false,
      somatic: false,
    })
  })

  it('requires three current entries rather than three valence labels in one entry', () => {
    const multiResult = session(0, {
      results: [
        { id: 'calm', label: { ro: 'calm', en: 'calm' }, color: '#fff', valence: 0.5 },
        { id: 'joy', label: { ro: 'bucurie', en: 'joy' }, color: '#fff', valence: 0.8 },
        { id: 'sad', label: { ro: 'trist', en: 'sad' }, color: '#fff', valence: -0.5 },
      ],
    })

    expect(getJournalEvidence([multiResult], NOW).valence).toBe(false)
  })

  it('does not unlock body observations from unrelated entries', () => {
    const somatic = session(10, {
      modelId: 'somatic',
      entryRoute: 'body',
      reflectionAnswer: 'partly',
      selections: [{
        emotionId: 'chest',
        label: { ro: 'Piept', en: 'Chest' },
        extras: { sensationType: 'tension', intensity: 2 },
      }],
    })

    expect(getJournalEvidence([
      session(0), session(1), session(2), session(3), somatic,
    ], NOW).somatic).toBe(false)
  })

  it('unlocks body observations from three body entries with selected regions', () => {
    const sessions = [0, 1, 2].map((index) => session(index, {
      modelId: 'somatic',
      entryRoute: 'body',
      reflectionAnswer: 'partly',
      selections: [{
        emotionId: 'chest',
        label: { ro: 'Piept', en: 'Chest' },
        extras: { sensationType: 'tension', intensity: 2 },
      }],
    }))

    expect(getJournalEvidence(sessions, NOW).somatic).toBe(true)
  })
})
