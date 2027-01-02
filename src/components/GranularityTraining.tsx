import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { sessionHistory } from '../data/session-repo'
import { RouteLoading } from './LazyRouteBoundary'
import { useLanguage } from '../context/LanguageContext'
import practiceContrasts from '../i18n/practice-contrasts.json'
import {
  GRANULARITY_SETS,
  getGranularityLabel,
  getValidGranularitySets,
} from '../data/granularity-triads'
import { ScreenHeader } from './ScreenHeader'
import { focusDestination } from '../utils/focusDestination'

export type PracticeDraft = { stepIndex: number; answers: string[]; completed: boolean }
const initial: PracticeDraft = { stepIndex: 0, answers: [], completed: false }

interface GranularityTrainingProps {
  draftRef: React.RefObject<PracticeDraft | null>
  onClose: () => void
}

function formatTemplate(template: string, vars: Record<string, string>): string {
  return Object.entries(vars).reduce((text, [key, value]) => {
    return text.replace(new RegExp(`\\{${key}\\}`, 'g'), value)
  }, template)
}

export function GranularityTraining({ draftRef, onClose }: GranularityTrainingProps) {
  const { language, section } = useLanguage()
  const granularityT = section('granularity')
  const contrasts = practiceContrasts[language]

  const validSets = useMemo(() => getValidGranularitySets(GRANULARITY_SETS).filter((set) =>
    Object.hasOwn(contrasts, set.id)), [contrasts])
  const totalSteps = validSets.length

  const [draft, setDraft] = useState<PracticeDraft | null>(null)
  useEffect(() => {
    let active = true
    const pending = draftRef.current
    if (!pending) setDraft(initial)
    else {
      // Check for a missed clear in another tab before displaying any answers.
      void sessionHistory.check().then(ok => {
        if (!active) return
        if (!ok) draftRef.current = null
        setDraft(draftRef.current ?? initial)
      })
    }
    return () => { active = false }
  }, [draftRef])

  const update = (next: PracticeDraft) => {
    draftRef.current = next === initial ? null : next
    setDraft(next)
  }
  const { stepIndex, answers, completed } = draft ?? initial
  const currentAnswer = answers[stepIndex] ?? null
  const ready = draft !== null
  const stepHeadingRef = useRef<HTMLHeadingElement>(null)
  const actionsRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (!ready) return
    const frame = window.requestAnimationFrame(() => focusDestination(stepHeadingRef.current))
    return () => window.cancelAnimationFrame(frame)
  }, [completed, ready, stepIndex])

  const handleClose = () => {
    draftRef.current = null
    onClose()
  }

  if (!draft) return <RouteLoading />

  const currentSet = validSets[stepIndex]

  const learning = contrasts[currentSet?.id as keyof typeof contrasts]

  const lastStep = stepIndex === totalSteps - 1
  const feedback = currentAnswer === null ? null
    : currentAnswer === 'none' ? granularityT.feedbackNone
    : currentAnswer === 'notSure' ? granularityT.feedbackNotSure
    : formatTemplate(granularityT.feedbackSelected, { emotion: getGranularityLabel(currentAnswer, language) })

  const handleContinue = () => {
    if (!currentSet || currentAnswer === null) return

    update(lastStep ? { ...initial, completed: true } : { ...draft, stepIndex: stepIndex + 1 })
  }

  return (
    <div className="screen guided-screen practice-screen" data-testid="granularity-screen">
      <ScreenHeader onBack={handleClose} title={granularityT.title} />

      {totalSteps === 0 && (
        <div className="soft-panel guided-empty" id="granularity-body">
          <p>{granularityT.errorBody ?? 'Practice sets are unavailable right now. Please try again later.'}</p>
          <button type="button" onClick={handleClose} className="primary-button">{granularityT.close ?? 'Close'}</button>
        </div>
      )}

      {totalSteps > 0 && completed && (
        <section className="guided-complete" id="granularity-body" aria-labelledby="granularity-complete-title">
          <h2 ref={stepHeadingRef} tabIndex={-1} id="granularity-complete-title">{granularityT.completedTitle ?? 'Practice complete'}</h2>
          <p>{granularityT.completedBody ?? 'You practiced noticing subtle differences between similar emotions.'}</p>
          <p className="muted">{granularityT.completedEncouragement ?? 'Emotional nuance grows through repetition, not perfection.'}</p>
          <div className="guided-actions">
            <button type="button" onClick={() => update(initial)} className="secondary-button">{granularityT.restart ?? 'Restart'}</button>
            <button type="button" onClick={handleClose} className="primary-button">{granularityT.close ?? 'Close'}</button>
          </div>
        </section>
      )}

      {totalSteps > 0 && !completed && currentSet && (
        <section id="granularity-body" className="guided-step" aria-labelledby="granularity-prompt">
          <div className="guided-progress">
            <span id="granularity-progress">{formatTemplate(granularityT.progress ?? 'Step {current} of {total}', { current: String(stepIndex + 1), total: String(totalSteps) })}</span>
            <progress aria-labelledby="granularity-progress" value={stepIndex + 1} max={totalSteps} />
          </div>
          <h2 ref={stepHeadingRef} tabIndex={-1} id="granularity-prompt" aria-describedby="granularity-progress">{granularityT.prompt ?? 'Which word feels closest?'}</h2>
          {learning && (
            <details className="practice-contrast" key={currentSet.id}>
              <summary>{granularityT.compare}</summary>
              <p>{learning.meaning}</p>
              <p>{learning.example}</p>
            </details>
          )}
          <div className="guided-options">
            {([...currentSet.options, 'none', 'notSure'] as const).map((option) => {
              const alternative = typeof option === 'string'
              const id = alternative ? option : option.id
              const active = currentAnswer === id
              return (
                <button type="button" key={alternative ? option : `word-${option.id}`} onClick={() => {
                  const next = [...answers]
                  next[stepIndex] = id
                  update({ ...draft, answers: next })
                  requestAnimationFrame(() => actionsRef.current?.scrollIntoView?.({ block: 'nearest' }))
                }}
                  aria-pressed={active} className={`guided-option${alternative ? ' guided-unsure' : ''}${active ? ' is-selected' : ''}`}>
                  {alternative ? granularityT[option] : getGranularityLabel(option.id, language)}
                </button>
              )
            })}
          </div>
          <div role="status" aria-atomic="true">
            {feedback && <div className="guided-feedback"><strong>{feedback}</strong></div>}
          </div>
          <div ref={actionsRef} className={stepIndex > 0 ? 'guided-primary-action guided-actions' : 'guided-primary-action'}>
            {stepIndex > 0 && (
              <button type="button" onClick={() => update({ ...draft, stepIndex: stepIndex - 1 })} className="secondary-button">
                {granularityT.previous}
              </button>
            )}
            <button type="button" onClick={handleContinue} disabled={currentAnswer === null} className="primary-button guided-primary">
              {lastStep ? granularityT.finish : granularityT.continue}
            </button>
          </div>
        </section>
      )}
    </div>
  )
}
