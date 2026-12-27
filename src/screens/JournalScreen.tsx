import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { focusDestination } from '../utils/focusDestination'
import { ArrowRight, GitBranch, LockKeyhole } from 'lucide-react'
import { useLanguage } from '../context/LanguageContext'
import { ScreenHeader } from '../components/ScreenHeader'
import type { ChainAnalysisEntry, Session } from '../data/types'
import type { ChainDraft } from '../hooks/useChainDraft'
import { getSomaticRegionLabel } from '../models/somatic'
import { getEmotionDisplayLabel, getJournalRelationship, getSessionResultHeading } from '../data/session-presentation'
import { getJournalSummary } from '../data/journal-evidence'
import { getLatestChainEntry } from '../data/chain-presentation'
import { countForm } from '../i18n/count-form'
import { HistoryPagination } from '../components/HistoryPagination'
import type { HistoryPage } from '../hooks/useHistoryPage'

interface JournalScreenProps {
  draftStatus?: ChainDraft['status']
  returnId?: string
  pagination: HistoryPage
  sessions: Session[]
  loading: boolean
  chainEntries: ChainAnalysisEntry[]
  chainLoading: boolean
  chainError?: boolean
  onRetrySessions?: () => void
  onRetryExercises?: () => void
  error?: boolean
  saveSessions: boolean
  onOpenSession: (id: string) => void
  onOpenChain: (view?: 'entries') => void
}

function useJournalSummary(sessions: Session[]) {
  const [snapshot, setSnapshot] = useState(() => ({ sessions, summary: getJournalSummary(sessions) }))
  if (snapshot.sessions !== sessions) {
    setSnapshot({ sessions, summary: getJournalSummary(sessions) })
  }

  useEffect(() => {
    const refresh = () => setSnapshot({ sessions, summary: getJournalSummary(sessions) })
    const resume = () => { if (!document.hidden) refresh() }
    document.addEventListener('visibilitychange', resume)
    window.addEventListener('pageshow', resume)
    const { nextChangeAt } = snapshot.summary
    // Future timestamps after a clock correction can exceed the browser timer limit.
    const timer = nextChangeAt === undefined ? undefined
      : window.setTimeout(refresh, Math.min(nextChangeAt - Date.now(), 2_147_483_647))
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', resume)
      window.removeEventListener('pageshow', resume)
    }
  }, [sessions, snapshot.summary])
  return snapshot.summary
}

export function JournalScreen({ returnId, pagination, sessions, loading, chainEntries, chainLoading, chainError = false, draftStatus, error = false, saveSessions, onOpenSession, onOpenChain, onRetrySessions, onRetryExercises }: JournalScreenProps) {
  const exercisesTitle = useRef<HTMLHeadingElement>(null)
  const recentTitle = useRef<HTMLHeadingElement>(null)
  const returnRow = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const active = document.activeElement
    if (returnId && (active === document.body || active?.id === 'screen-title')) {
      focusDestination(returnRow.current)
    }
  }, [returnId])
  // The exercise preview above the list can shift a row after focus returned.
  useLayoutEffect(() => {
    const active = document.activeElement
    if (!chainLoading && active instanceof HTMLElement && list.current?.contains(active)) {
      focusDestination(active)
    }
  }, [chainLoading])
  const { language, section } = useLanguage()
  const t = section('journalScreen')
  const historyT = section('history')
  const { vocab, valence, somatic, evidence } = useJournalSummary(sessions)
  const entryCount = (n: number) => `${n} ${countForm(n, language, historyT.vocabSessions)}`
  const hasSummaryEvidence = evidence.vocabulary || evidence.valence || evidence.somatic
  const latestExercise = chainLoading || chainError ? undefined : getLatestChainEntry(chainEntries)
  const dateFormat = new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' })
  const latestExerciseDate = latestExercise ? dateFormat.format(latestExercise.timestamp) : undefined

  return (
    <div className="screen" data-testid="journal-screen">
      <ScreenHeader eyebrow={t.eyebrow} title={t.title} lede={t.lede} />

      {draftStatus && <>
        {draftStatus === 'error' && <p className="guided-error" role="alert">{section('chainAnalysis').saveError}</p>}
        <button type="button" className="secondary-button" onClick={() => onOpenChain()}>
          <GitBranch size={19} aria-hidden="true" />
          {section('chainAnalysis').resumeEntry}
        </button>
      </>}

      {!loading && !error && sessions.length > 0 && (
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
                  <div className="pattern-words">{vocab.topActiveEmotions.map((emotion) => <span key={emotion.id}>{getEmotionDisplayLabel(emotion, language, 'frequency')} <b>{emotion.count}</b></span>)}</div>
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
                  <strong>{somatic.regionFrequencies.map((item) => `${getSomaticRegionLabel(item.regionId, language)} (${item.count})`).join(', ')}</strong>
                </div>
              )}
            </>
          ) : (
            <p className="muted text-sm">{t.earlyBody}</p>
          )}
        </section>
      )}

      {(chainLoading || chainError || latestExercise) && (
        <section aria-labelledby="journal-exercises-title">
          <h2 ref={exercisesTitle} tabIndex={-1} id="journal-exercises-title" className="section-heading">{t.exercises}</h2>
          {chainLoading ? (
            <p className="muted" role="status">{t.loadingExercises}</p>
          ) : chainError ? (
            <div className="soft-panel journal-empty" role="alert">
              <strong>{t.exerciseErrorTitle}</strong>
              <p>{t.errorBody}</p>
              <button type="button" className="secondary-button" onClick={() => {
                focusDestination(exercisesTitle.current)
                onRetryExercises?.()
              }}>{t.retryExercises}</button>
            </div>
          ) : latestExercise ? (
            <button
              type="button"
              className="journal-entry-button"
              onClick={() => onOpenChain('entries')}
              aria-label={`${t.openExercises}: ${latestExerciseDate}`}
            >
              <span>
                <strong>{t.openExercises}</strong>
                <small>{latestExerciseDate}</small>
              </span>
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          ) : null}
        </section>
      )}

      <section aria-labelledby="recent-reflections-title">
        <h2 ref={recentTitle} tabIndex={-1} id="recent-reflections-title" className="section-heading">{t.recent}</h2>
        {loading ? (
          <p className="muted" role="status">{t.loading}</p>
        ) : error ? (
          <div className="soft-panel journal-empty" role="alert">
            <strong>{t.errorTitle}</strong>
            <p>{t.errorBody}</p>
            <button type="button" className="secondary-button" onClick={() => {
              focusDestination(recentTitle.current)
              onRetrySessions?.()
            }}>{t.retrySessions}</button>
          </div>
        ) : sessions.length === 0 ? (
          <div className="soft-panel journal-empty">
            <LockKeyhole size={24} aria-hidden="true" />
            <strong>{chainLoading || chainError || latestExercise ? t.emptyEmotionTitle : t.emptyTitle}</strong>
            <p>{saveSessions ? t.emptyBody : section('privacyData').savingOff}</p>
          </div>
        ) : (
          <HistoryPagination pagination={pagination} label={t.recent}>
          <div className="journal-list" ref={list}>
            {sessions.slice(pagination.start, pagination.end).map((session) => {
              const relationship = getJournalRelationship(session)
              const resultHeading = getSessionResultHeading(session, language, t.rejectedResult, section('reflectionScreen').initialChoice, section('dimensional'))
              const date = dateFormat.format(session.timestamp)
              return (
                <button type="button" className="journal-entry-button" key={session.id}
                  ref={session.id === returnId ? returnRow : undefined}
                  onClick={() => onOpenSession(session.id)} aria-label={`${t.open}: ${resultHeading}. ${t.relationship[relationship]}. ${date}`}>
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

      {!draftStatus && !chainLoading && !latestExercise && (
        <button type="button" className="secondary-button mt-6" onClick={() => onOpenChain()}>
          <GitBranch size={19} aria-hidden="true" />
          {t.unpack}
        </button>
      )}
    </div>
  )
}
