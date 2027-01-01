import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useLanguage } from '../context/LanguageContext'
import practiceContrasts from '../i18n/practice-contrasts.json'
import {
  GRANULARITY_SETS,
  type GranularityOption,
  getGranularityLabel,
  getValidGranularitySets,
} from '../data/granularity-triads'
import { ScreenHeader } from './ScreenHeader'
import { focusDestination } from '../utils/focusDestination'

type StepAnswer = GranularityOption | 'none' | 'notSure'

interface GranularityTrainingProps {
  isOpen: boolean
  onClose: () => void
}

function formatTemplate(template: string, vars: Record<string, string>): string {
  return Object.entries(vars).reduce((text, [key, value]) => {
    return text.replace(new RegExp(`\\{${key}\\}`, 'g'), value)
  }, template)
}

export function GranularityTraining({ isOpen, onClose }: GranularityTrainingProps) {
  const { language, section } = useLanguage()
  const granularityT = section('granularity')
  const contrasts = practiceContrasts[language]

  const validSets = useMemo(() => getValidGranularitySets(GRANULARITY_SETS).filter((set) =>
    Object.hasOwn(contrasts, set.id)), [contrasts])
  const totalSteps = validSets.length

  const [stepIndex, setStepIndex] = useState(0)
  const [answers, setAnswers] = useState<StepAnswer[]>([])
  const currentAnswer = answers[stepIndex] ?? null
  const [completed, setCompleted] = useState(false)
  const stepHeadingRef = useRef<HTMLHeadingElement>(null)

  useLayoutEffect(() => {
    if (!isOpen) return
    const frame = window.requestAnimationFrame(() => focusDestination(stepHeadingRef.current))
    return () => window.cancelAnimationFrame(frame)
  }, [completed, isOpen, stepIndex])

  const resetSession = useCallback(() => {
    setStepIndex(0)
    setAnswers([])
    setCompleted(false)
  }, [])

  const handleClose = useCallback(() => {
    resetSession()
    onClose()
  }, [onClose, resetSession])

  useEffect(() => {
    if (isOpen) resetSession()
  }, [isOpen, resetSession])

  const currentSet = validSets[stepIndex]

  const learning = contrasts[currentSet?.id as keyof typeof contrasts]

  const lastStep = stepIndex === totalSteps - 1
  const feedback = currentAnswer === null ? null
    : currentAnswer === 'none' ? granularityT.feedbackNone
    : currentAnswer === 'notSure' ? granularityT.feedbackNotSure
    : formatTemplate(granularityT.feedbackSelected, { emotion: getGranularityLabel(currentAnswer.id, language) })

  const handleContinue = () => {
    if (!currentSet || currentAnswer === null) return

    if (lastStep) {
      setCompleted(true)
      return
    }

    setStepIndex(stepIndex + 1)
  }

  if (!isOpen) return null

  return (
    <div className="screen guided-screen" data-testid="granularity-screen">
      <ScreenHeader
        onBack={handleClose}
        eyebrow={granularityT.eyebrow}
        title={granularityT.title ?? 'Notice the difference'}
        lede={granularityT.lede}
      />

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
            <button type="button" onClick={resetSession} className="secondary-button">{granularityT.restart ?? 'Restart'}</button>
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
          {learning && <div className="practice-contrast"><p>{learning.meaning}</p><p>{learning.example}</p></div>}
          <div className="guided-options">
            {([...currentSet.options, 'none', 'notSure'] as const).map((option) => {
              const active = currentAnswer === option
              const alternative = typeof option === 'string'
              return (
                <button type="button" key={alternative ? option : `word-${option.id}`} onClick={() => {
                  const next = [...answers]
                  next[stepIndex] = option
                  setAnswers(next)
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
          <div className={stepIndex > 0 ? 'guided-primary-action guided-actions' : 'guided-primary-action'}>
            {stepIndex > 0 && (
              <button type="button" onClick={() => setStepIndex(stepIndex - 1)} className="secondary-button">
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
