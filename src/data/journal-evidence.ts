import type { Session } from './types'
import { computeVocabulary } from './vocabulary'
import { computeValenceRatio } from './valence-ratio'
import { computeSomaticPatterns } from './somatic-patterns'

export const JOURNAL_SUMMARY_MIN_ENTRIES = 3

export function getJournalSummary(sessions: Session[], nowMs = Date.now()) {
  const vocab = computeVocabulary(sessions)
  const valence = computeValenceRatio(sessions, nowMs)
  const somatic = computeSomaticPatterns(sessions.filter(session => session.selections.length > 0))

  return {
    vocab, valence, somatic,
    evidence: {
      vocabulary: vocab.totalSessions >= JOURNAL_SUMMARY_MIN_ENTRIES,
      valence: valence.entries >= JOURNAL_SUMMARY_MIN_ENTRIES,
      somatic: somatic.totalSomaticSessions >= JOURNAL_SUMMARY_MIN_ENTRIES,
    },
  }
}
