import type { Session } from './types'
import { getSessionResults, isSessionEligibleForPatterns } from './session-policy'

export const JOURNAL_SUMMARY_MIN_ENTRIES = 3

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000

// Only vocabulary groups these paths. Matching labels alone can be homonyms.
const vocabularyAliases = new Map([
  ['overwhelmed_bad', 'overwhelmed'],
  ['overwhelmed_fear', 'overwhelmed'],
  ['disappointed_sad', 'disappointed_disg'],
])

export function getJournalSummary(sessions: readonly Session[], nowMs = Date.now()) {
  const words = new Map<string, { id: string; label: Session['results'][number]['label']; count: number }>()
  const regions = new Map<string, number>()
  const valence = { entries: 0, pleasant: 0, neutral: 0, unpleasant: 0, total: 0 }
  let nextChangeAt = Infinity
  let totalSessions = 0
  let totalSomaticSessions = 0

  for (const session of sessions) {
    // Body observations are user input, independent of accepting a suggested word.
    if (session.modelId === 'somatic' && session.selections.length) {
      totalSomaticSessions++
      for (const { emotionId } of session.selections) {
        regions.set(emotionId, (regions.get(emotionId) ?? 0) + 1)
      }
    }

    if (!isSessionEligibleForPatterns(session)) continue
    const results = getSessionResults(session)
    if (!results.length) continue
    totalSessions++
    const recent = session.timestamp > nowMs - SEVEN_DAYS_MS && session.timestamp <= nowMs
    const previousTotal = valence.total
    for (const { id, label, valence: value } of results) {
      const wordId = vocabularyAliases.get(id) ?? id
      const word = words.get(wordId)
      if (word) word.count++
      else words.set(wordId, { id: wordId, label, count: 1 })

      if (value === undefined || !Number.isFinite(value)) continue
      if (session.timestamp > nowMs) nextChangeAt = Math.min(nextChangeAt, session.timestamp)
      if (!recent) continue
      valence.total++
      if (value > 0.1) valence.pleasant++
      else if (value < -0.1) valence.unpleasant++
      else valence.neutral++
    }
    if (valence.total > previousTotal) {
      valence.entries++
      nextChangeAt = Math.min(nextChangeAt, session.timestamp + SEVEN_DAYS_MS)
    }
  }

  const topActiveEmotions = Array.from(words.values())
    .sort((a, b) => b.count - a.count || a.label.en.localeCompare(b.label.en))
    .slice(0, 6)
  const regionFrequencies = Array.from(regions, ([regionId, count]) => ({ regionId, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 3)

  return {
    nextChangeAt: Number.isFinite(nextChangeAt) ? nextChangeAt : undefined,
    vocab: { totalSessions, uniqueEmotionCount: words.size, topActiveEmotions },
    valence,
    somatic: { totalSomaticSessions, regionFrequencies },
    evidence: {
      vocabulary: totalSessions >= JOURNAL_SUMMARY_MIN_ENTRIES,
      valence: valence.entries >= JOURNAL_SUMMARY_MIN_ENTRIES,
      somatic: totalSomaticSessions >= JOURNAL_SUMMARY_MIN_ENTRIES,
    },
  }
}
