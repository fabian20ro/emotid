import { useState } from 'react'
import { ArrowRight, GitBranch, LockKeyhole } from 'lucide-react'
import { useLanguage } from '../context/LanguageContext'
import { ScreenHeader } from '../components/ScreenHeader'
import type { ChainAnalysisEntry, Session } from '../data/types'
import { getSomaticRegionLabel } from '../models/somatic/display'
import { getEmotionDisplayLabel, getSessionResultHeading } from '../data/session-presentation'
import { getResultRelationship } from '../data/session-policy'
import { getJournalSummary } from '../data/journal-evidence'
import { getChainEntryPreview, getLatestChainEntry } from '../data/chain-presentation'
import { countForm } from '../i18n/count-form'
import { HistoryPagination } from '../components/HistoryPagination'
import type { HistoryPage } from '../hooks/useHistoryPage'

interface JournalScreenProps {
  pagination: HistoryPage
  sessions: Session[]
  loading: boolean
  chainEntries: ChainAnalysisEntry[]
  chainLoading: boolean
  chainError?: boolean
  error?: boolean
  saveSessions: boolean
  onOpenSession: (id: string) => void
  onOpenChain: (view?: 'entries') => void
}

export function JournalScreen({ pagination, sessions, loading, chainEntries, chainLoading, chainError = false, error = false, saveSessions, onOpenSession, onOpenChain }: JournalScreenProps) {
  const { language, section } = useLanguage()
  const t = section('journalScreen')
  const historyT = section('history')
  const [now] = useState(() => Date.now())
  const { vocab, valence, somatic, evidence } = getJournalSummary(sessions, now)
  const entryCount = (n: number) => `${n} ${countForm(n, language, historyT.vocabSessions)}`
  const hasSummaryEvidence = evidence.vocabulary || evidence.valence || evidence.somatic
  const latestExercise = getLatestChainEntry(chainEntries)
  const latestExercisePreview = latestExercise ? getChainEntryPreview(latestExercise) : undefined
  const dateFormat = new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' })
  const latestExerciseDate = latestExercise ? dateFormat.format(latestExercise.timestamp) : undefined

  return (
    <div className="screen" data-testid="journal-screen">
      <ScreenHeader eyebrow={t.eyebrow} title={t.title} lede={t.lede} />

      {sessions.length > 0 && (
        <section aria-labelledby="patterns-title">
          <h2 id="patterns-title" className="section-heading">{hasSummaryEvidence ? t.patterns : t.earlyTitle}</h2>
          {hasSummaryEvidence ? (
            <>
              {evidence.vocabulary && (
                <>
                  <h3 className="section-heading">{historyT.allTime}</h3>
                  <div className="journal-stats">
                    <div><strong>{vocab.totalSessions}</strong>{' '}<span>{countForm(vocab.totalSessions, language, historyT.vocabSessions)}</span></div>
                    <div><strong>{vocab.uniqueEmotionCount}</strong>{' '}<span>{countForm(vocab.uniqueEmotionCount, language, historyT.vocabEmotions)}</span></div>
                  </div>
                  {vocab.topActiveEmotions.length > 0 && <div className="pattern-words">{vocab.topActiveEmotions.slice(0, 6).map((emotion) => <span key={emotion.id}>{getEmotionDisplayLabel(emotion, language)} <b>{emotion.count}</b></span>)}</div>}
                </>
              )}
              {evidence.valence && (
                <div className="pattern-row">
                  <strong>{historyT.valenceTitle}</strong>
                  <span>{valence.total} {countForm(valence.total, language, historyT.words)} · {entryCount(valence.entries)}</span>
                  <strong>{[
                    historyT.valencePleasant.replace('{count}', String(valence.pleasant)),
                    historyT.valenceNeutral.replace('{count}', String(valence.neutral)),
                    historyT.valenceUnpleasant.replace('{count}', String(valence.unpleasant)),
                  ].join(' · ')}</strong>
                  <small>{historyT.valenceNote}</small>
                </div>
              )}
              {evidence.somatic && (
                <div className="pattern-row">
                  <strong>{historyT.somaticTitle}</strong>
                  <span>{historyT.allTime} · {entryCount(somatic.totalSomaticSessions)}</span>
                  <strong>{somatic.regionFrequencies.slice(0, 3).map((item) => `${getSomaticRegionLabel(item.regionId, language)} (${item.count})`).join(', ')}</strong>
                </div>
              )}
            </>
          ) : (
            <p className="muted text-sm">{t.earlyBody}</p>
          )}
        </section>
      )}

      {(chainLoading || chainError || (latestExercise && latestExercisePreview)) && (
        <section aria-labelledby="journal-exercises-title">
          <h2 id="journal-exercises-title" className="section-heading">{t.exercises}</h2>
          {chainLoading ? (
            <p className="muted" role="status">{t.loadingExercises}</p>
          ) : chainError ? (
            <div className="soft-panel journal-empty" role="alert">
              <strong>{t.exerciseErrorTitle}</strong>
              <p>{t.exerciseErrorBody}</p>
            </div>
          ) : latestExercise && latestExercisePreview ? (
            <button
              type="button"
              className="journal-entry-button"
              onClick={() => onOpenChain('entries')}
              aria-label={`${t.openExercises}: ${latestExercisePreview.title}. ${latestExerciseDate}`}
            >
              <span>
                <small>{latestExerciseDate}</small>
                <strong>{latestExercisePreview.title}</strong>
                <small>{t.openExercises}</small>
              </span>
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          ) : null}
        </section>
      )}

      <section aria-labelledby="recent-reflections-title">
        <h2 id="recent-reflections-title" className="section-heading">{t.recent}</h2>
        {loading ? (
          <p className="muted" role="status">{t.loading}</p>
        ) : error ? (
          <div className="soft-panel journal-empty" role="alert">
            <strong>{t.errorTitle}</strong>
            <p>{t.errorBody}</p>
          </div>
        ) : sessions.length === 0 ? (
          <div className="soft-panel journal-empty">
            <LockKeyhole size={24} aria-hidden="true" />
            <strong>{latestExercise ? t.emptyEmotionTitle : t.emptyTitle}</strong>
            <p>{saveSessions ? t.emptyBody : section('reflectionScreen').notSaved}</p>
          </div>
        ) : (
          <HistoryPagination pagination={pagination} label={t.recent}>
          <div className="journal-list">
            {sessions.slice(pagination.start, pagination.end).map((session) => {
              const relationship = getResultRelationship(session)
              const resultHeading = getSessionResultHeading(session, language, t.rejectedResult, section('reflectionScreen').initialChoice)
              const date = dateFormat.format(session.timestamp)
              return (
                <button type="button" className="journal-entry-button" key={session.id} onClick={() => onOpenSession(session.id)} aria-label={`${t.open}: ${resultHeading}. ${t.relationship[relationship]}. ${date}`}>
                  <span>
                    <small>{date}</small>
                    <strong>{resultHeading}</strong>
                    <small>{t.relationship[relationship]}</small>
                  </span>
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              )
            })}
          </div>
          </HistoryPagination>
        )}
      </section>

      {!chainLoading && !latestExercise && (
        <button type="button" className="secondary-button mt-6" onClick={() => onOpenChain()}>
          <GitBranch size={19} aria-hidden="true" />
          {t.unpack}
        </button>
      )}
    </div>
  )
}
