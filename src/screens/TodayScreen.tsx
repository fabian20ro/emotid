import { useEffect, useRef, useState } from 'react'
import { ArrowRight, CircleHelp, Crosshair, LockKeyhole } from 'lucide-react'
import { useLanguage } from '../context/LanguageContext'
import { quickEmotions } from '../models/catalog/quick'
import type { AnalysisResult, BaseEmotion } from '../models/types'
import type { Session } from '../data/types'
import { storage } from '../data/storage'
import { sessionHistory } from '../data/session-repo'
import { RecentThread } from '../components/RecentThread'

export type QuickChoice = { emotion: BaseEmotion; startedPrivate: boolean; revision: string | null }

interface TodayScreenProps {
  quickDraftRef?: React.RefObject<QuickChoice | null>
  sessions: Session[]
  sessionsLoading: boolean
  sessionsError: boolean
  saveSessions: boolean
  onPlaceFeeling: () => void
  onHelpChoose: () => void
  onQuickComplete: (selection: BaseEmotion, result: AnalysisResult, startedPrivate: boolean) => void
  onOpenJournal: () => void
}

export function TodayScreen({ sessions, sessionsLoading, sessionsError, saveSessions, onPlaceFeeling, onHelpChoose, onQuickComplete, onOpenJournal, quickDraftRef }: TodayScreenProps) {
  const { section } = useLanguage()
  const t = section('today')
  const recent = sessions[0]
  return (
    <div className="screen" data-testid="today-screen">
      <p className="screen-eyebrow">{t.eyebrow}</p>
      <h1 id="screen-title" className="screen-title" tabIndex={-1}>{t.title}</h1>
      <p className="screen-lede">{t.lede}</p>

      <div className="today-entry-actions">
        <button type="button" className="primary-button" onClick={onPlaceFeeling}>
          <Crosshair size={19} aria-hidden="true" />
          {t.placeFeeling}
        </button>
        <button type="button" className="secondary-button" data-testid="today-guided-entry" onClick={onHelpChoose}>
          <CircleHelp size={19} aria-hidden="true" />
          {t.helpChoose}
        </button>
      </div>

      <QuickPicker quickDraftRef={quickDraftRef} saveSessions={saveSessions} onQuickComplete={onQuickComplete}>
        <section aria-labelledby="recent-title">
          <h2 id="recent-title" className="section-heading">{t.recentTitle}</h2>
          <div className="soft-panel recent-thread">
            {sessionsLoading ? (
              <p className="muted text-sm m-0" role="status">{section('journalScreen').loading}</p>
            ) : sessionsError ? (
              <p className="muted text-sm m-0" role="status">{t.historyUnavailable}</p>
            ) : recent ? (
              <RecentThread key={recent.id} session={recent} onOpenJournal={onOpenJournal} />
            ) : (
              <p className="muted text-sm m-0">{t.recentEmpty}</p>
            )}
          </div>
        </section>
      </QuickPicker>
    </div>
  )
}

type QuickPickerProps = Pick<TodayScreenProps, 'saveSessions' | 'onQuickComplete' | 'quickDraftRef'> & {
  revision?: boolean
  children?: React.ReactNode
}

function isPrivate(choice: QuickChoice) {
  return choice.startedPrivate || !storage.enabled('saveSessions') || choice.revision !== storage.get('savingRevision')
}

export function QuickPicker({ saveSessions, onQuickComplete, revision, children, quickDraftRef }: QuickPickerProps) {
  const { language, section } = useLanguage()
  const t = section('today')
  const [quick, setQuick] = useState<QuickChoice | null>(null)
  useEffect(() => {
    if (!quickDraftRef) return
    const pending = quickDraftRef.current
    let active = true
    // Reuse Today's epoch check before revealing a choice after Settings.
    void sessionHistory.check().then(ok => {
      if (!active || !pending || quickDraftRef.current?.emotion !== pending.emotion) return
      if (ok) setQuick(quickDraftRef.current)
      else quickDraftRef.current = null
    })
    return () => { active = false }
  }, [quickDraftRef])
  const privateChoice = quick && (!saveSessions || isPrivate(quick))
  const choose = (emotion: BaseEmotion) => {
    const previous = quickDraftRef?.current ?? quick
    const next = quick?.emotion.id === emotion.id ? null : {
      emotion,
      revision: storage.get('savingRevision'),
      startedPrivate: !saveSessions || (previous ? isPrivate(previous) : !storage.enabled('saveSessions')),
    }
    if (quickDraftRef) quickDraftRef.current = next
    setQuick(next)
  }
  const quickSelection = quick?.emotion
  const quickActionsRef = useRef<HTMLDivElement>(null)
  const quickLabel = quickSelection?.label[language].toLocaleLowerCase(
    language === 'ro' ? 'ro-RO' : 'en-US',
  )

  useEffect(() => {
    if (quickSelection) {
      quickActionsRef.current?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
    }
  }, [quickSelection])

  const continueQuick = (withoutSaving: boolean) => {
    if (!quickSelection) return
    onQuickComplete(quickSelection, {
      id: quickSelection.id,
      label: quickSelection.label,
      color: quickSelection.color,
      description: quickSelection.description,
      needs: quickSelection.needs,
      needId: quickSelection.needId,
    }, withoutSaving || !saveSessions || isPrivate(quick))
  }

  return (
    <>
      <section aria-labelledby="quick-title">
        <h2 id="quick-title" className="section-heading">{t.quickTitle}</h2>
        <p className="muted text-sm mt-0 mb-3">{t.quickPrompt}</p>
        <div className="quick-strip">
          {quickEmotions.map((emotion) => (
            <button
              type="button"
              key={emotion.id}
              data-testid={`quick-feeling-${emotion.id}`}
              className={quickSelection?.id === emotion.id ? 'is-selected' : ''}
              aria-pressed={quickSelection?.id === emotion.id}
              onClick={() => choose(emotion)}
            >
              <span className="quick-dot" style={{ backgroundColor: emotion.color }} aria-hidden="true" />
              {emotion.label[language].toLocaleLowerCase(language === 'ro' ? 'ro-RO' : 'en-US')}
            </button>
          ))}
        </div>
        {quickSelection && (
          <div className="quick-actions" ref={quickActionsRef}>
            <button type="button" className="primary-button" data-testid="quick-continue" onClick={() => continueQuick(false)}>
              {t.quickContinue.replace('{emotion}', quickLabel ?? '')}
              <ArrowRight size={18} aria-hidden="true" />
            </button>
            {!privateChoice && (
              <button type="button" className="secondary-button" onClick={() => continueQuick(true)}>
                <LockKeyhole size={18} aria-hidden="true" />
                {t.quickWithoutSaving}
              </button>
            )}
          </div>
        )}
      </section>
      {children}
      <div className="privacy-line">
        <LockKeyhole size={15} aria-hidden="true" />
        <span>{revision || privateChoice ? section('reflectionScreen').baseNotSaved
          : saveSessions ? t.savedLocally : section('privacyData').savingOff}</span>
      </div>
    </>
  )
}
