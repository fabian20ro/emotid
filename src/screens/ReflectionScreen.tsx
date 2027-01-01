import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, Check, ChevronDown, ExternalLink, HeartHandshake, Lightbulb, LoaderCircle, RotateCcw, TriangleAlert, X } from 'lucide-react'
import { useLanguage } from '../context/LanguageContext'
import { describePlacement } from '../models/dimensional/placement'
import { CrisisBanner } from '../components/CrisisBanner'
import { BodySignalList } from '../components/BodySignalList'
import { isCompleteSomaticSelection } from '../models/somatic/selection'
import { SENSATION_CONFIG, getIntensityLabel } from '../models/somatic/display'
import { QuickPicker } from './TodayScreen'
import { ScreenHeader } from '../components/ScreenHeader'
import { buildGoogleAiSearchUrl } from '../utils/google-ai-search'
import { storage } from '../data/storage'
import { getSessionResults } from '../data/session-policy'
import { isNamedRoute } from '../data/fit-scope'
import { formatResultLabel } from '../data/result-label'
import { focusDestination } from '../utils/focusDestination'
import { useDraftState } from '../features/check-in/workflow/draft'
import { getNextStepLabel, nextStepIds } from '../data/reflection-choices'
import { isNeedOptionId, needOptions } from '../models/catalog/guidance/need-options'
import type { CheckInCompletion, ReflectionAnswer, ReflectionDetail, ReflectionSaveOutcome, ReflectionView, SessionSaveState } from '../navigation/types'

type FinishState = 'idle' | 'saving' | 'error'

function guardExternalLink(event: React.MouseEvent) {
  if (!storage.enabled('allowExternalAI')) event.preventDefault()
}

interface ReflectionScreenProps {
  onQuickComplete?: React.ComponentProps<typeof QuickPicker>['onQuickComplete']
  view: ReflectionView
  onViewChange: (view: ReflectionView) => void
  completion: CheckInCompletion
  allowExternalAI: boolean
  saveState: SessionSaveState
  sessionCaptured: boolean
  onBack: () => void
  onRetryBaseSave: () => void
  onSave: (detail: ReflectionDetail) => Promise<ReflectionSaveOutcome>
  onReturn: () => void
  onFitChange?: (detail: ReflectionDetail) => Promise<ReflectionSaveOutcome>
}

export function ReflectionScreen({ view: requestedView, onQuickComplete, onViewChange, completion, allowExternalAI, saveState, sessionCaptured, onBack, onRetryBaseSave, onSave, onReturn, onFitChange }: ReflectionScreenProps) {
  const { language, section } = useLanguage()
  const t = section('reflectionScreen')
  const bodyT = section('bodyCompass')
  const analyzeT = section('analyze')
  const [selectedResultIds, setSelectedResultIds] = useDraftState('selectedResultIds', undefined)
  const results = useMemo(() => getSessionResults({ results: completion.results, selectedResultIds }), [completion.results, selectedResultIds])
  const needs = useMemo(
    () => [...new Set(results.map((result) => result.needId).filter(isNeedOptionId))],
    [results],
  )
  const [fit, setFit] = useDraftState('fit', undefined)
  const [selectedNeedId, setSelectedNeedId] = useDraftState('selectedNeedId', undefined)
  const [tier4Acknowledged, setTier4Acknowledged] = useDraftState('tier4Acknowledged', false)
  const [finishState, setFinishState] = useState<FinishState>('idle')
  const [saveOriginView, setSaveOriginView] = useState(requestedView)
  const [nextStepId, setNextStepId] = useDraftState('nextStepId', undefined)
  const [stepCleared, setStepCleared] = useState(false)
  const screenRef = useRef<HTMLDivElement>(null)
  const stepButtonRef = useRef<HTMLButtonElement>(null)
  const doneRef = useRef<HTMLButtonElement>(null)
  const savingRef = useRef(false)
  const pendingDetailRef = useRef<ReflectionDetail | null>(null)
  const named = isNamedRoute(completion.route)
  const displayLabel = (label: string) => formatResultLabel(label, language, completion.route)
  const multipleSuggestions = !named && completion.results.length > 1
  const groupFit = multipleSuggestions && !selectedResultIds?.length
  const fitPrompt = groupFit ? t.allFit : multipleSuggestions ? t.selectedFit : named ? t.optionalFit : t.fit
  const fitAnswers = groupFit ? t.groupAnswers : t
  const requiresAcknowledge = completion.crisisTier === 'tier4' && !tier4Acknowledged
  const rejected = fit === 'no'
  const rejectedSelection = rejected && multipleSuggestions && !groupFit
  const allConfirmed = groupFit && fit === 'yes'
  const observation = completion.outcome || completion.placement
  const reviseQuick = rejected && completion.route === 'quick' && saveState === 'disabled' && onQuickComplete
  const view = requestedView === 'revise'
    ? reviseQuick && !requiresAcknowledge ? 'revise' : 'result'
    : requiresAcknowledge || rejected || observation ? 'result' : requestedView
  const previousViewRef = useRef(view)
  const canExploreWords = !rejected && (!!selectedResultIds?.length || fit === 'yes' || (fit === 'partly' && !multipleSuggestions))
  const aiLink = allowExternalAI && canExploreWords && results.length > 0
    ? buildGoogleAiSearchUrl(results, language, analyzeT)
    : null
  const support = completion.crisisTier !== 'none'
    ? <CrisisBanner tier={completion.crisisTier} crisisT={section('crisis')} />
    : null

  useLayoutEffect(() => {
    // Rejected or gated history entries must return to the actual result entry,
    // not display a result over a hidden exploration/step destination.
    if (view !== requestedView) onBack()
  }, [onBack, requestedView, view])

  useLayoutEffect(() => {
    if (view === 'step') setStepCleared(false)
    if (finishState === 'error' && saveOriginView !== view) setFinishState('idle')
  }, [finishState, saveOriginView, view])

  useLayoutEffect(() => {
    if (finishState === 'saving') return
    screenRef.current?.scrollIntoView?.({ block: 'start' })
    const previousView = previousViewRef.current
    previousViewRef.current = view
    if (previousView === 'step' && stepButtonRef.current) {
      focusDestination(stepButtonRef.current)
      return
    }
    if (previousView === 'exploration' && view === 'result') {
      focusDestination(screenRef.current?.querySelector<HTMLElement>('[data-testid="reflection-explore-more"]') ?? null)
      return
    }
    focusDestination(screenRef.current?.querySelector<HTMLElement>('#screen-title') ?? null)
  }, [finishState, view])

  useLayoutEffect(() => {
    if (completion.crisisTier === 'tier4' && tier4Acknowledged) {
      focusDestination(screenRef.current?.querySelector<HTMLElement>('.emotion-heading') ?? null)
    }
  }, [completion.crisisTier, tier4Acknowledged])

  const attemptSave = async (detail: ReflectionDetail) => {
    if (savingRef.current) return
    savingRef.current = true
    pendingDetailRef.current = detail
    setSaveOriginView(view)
    setFinishState('saving')
    try {
      const outcome = await onSave(detail)
      if (outcome === 'saved' || outcome === 'not-saved') onReturn()
    } catch {
      setFinishState('error')
    } finally {
      savingRef.current = false
    }
  }

  const finish = (step?: ReflectionDetail['nextStepId']) => {
    void attemptSave({
      reflectionAnswer: fit,
      selectedResultIds,
      selectedNeed: rejected || !selectedNeedId ? undefined : needOptions[selectedNeedId][language],
      selectedNeedId: rejected ? undefined : selectedNeedId,
      nextStep: rejected ? undefined : getNextStepLabel(step, t),
      nextStepId: rejected ? undefined : step,
    })
  }

  const retrySave = () => {
    if (pendingDetailRef.current) void attemptSave(pendingDetailRef.current)
  }

  const continueWithoutSaving = () => {
    onReturn()
  }

  const chooseFit = (answer: ReflectionAnswer) => {
    const nextFit = fit === answer ? undefined : answer
    setFit(nextFit)
    if (nextFit === 'no') {
      setStepCleared(false)
      setNextStepId(undefined)
      setSelectedNeedId(undefined)
    }
    void onFitChange?.({ reflectionAnswer: nextFit, selectedResultIds }).catch(() => {
      // The workflow's persistent save-status/retry controls own this failure.
    })
  }

  const chooseResult = (id: string, checked: boolean) => {
    // Editing a rejected set starts fresh; withdrawing the rejection keeps it.
    const previous = rejected ? [] : selectedResultIds ?? []
    const next = checked ? [...previous, id] : previous.filter((item) => item !== id)
    const ids = next.length ? next : undefined
    setSelectedResultIds(ids)
    setFit(undefined)
    // Clearing the last check shows all suggestions, but restores no choices.
    if (selectedNeedId && !completion.results.some(result => result.needId === selectedNeedId && next.includes(result.id))) {
      setSelectedNeedId(undefined)
    }
    if (nextStepId) {
      setStepCleared(true)
      setNextStepId(undefined)
    }
    void onFitChange?.({ selectedResultIds: ids }).catch(() => {})
  }

  const removed = saveState === 'removed'
  const canSave = !removed && saveState !== 'disabled'
  const saveStatusRef = useRef<HTMLDivElement>(null)
  const noticeRef = useRef<HTMLParagraphElement>(null)
  const notice = removed ? t.removed : saveState === 'disabled' && sessionCaptured ? t.changesNotSaved : null
  useLayoutEffect(() => {
    if (notice && document.activeElement === document.body) focusDestination(noticeRef.current)
  }, [notice])
  const journalNotice = notice && (
    <p ref={noticeRef} tabIndex={-1} className="session-save-status is-disabled" data-testid="session-save-status" role="status">{notice}</p>
  )

  if (!removed && finishState === 'error' && saveOriginView === view) {
    return (
      <div ref={screenRef} className="screen reflection-save-state" data-testid="reflection-save-error-screen">
        <span className="save-state-mark is-error"><TriangleAlert size={28} aria-hidden="true" /></span>
        <h1 id="screen-title" className="screen-title" tabIndex={-1}>
          {sessionCaptured ? t.detailSaveErrorTitle : t.baseSaveErrorTitle}
        </h1>
        {support}
        <p className="screen-lede" role="alert">{sessionCaptured ? t.detailSaveErrorBody : t.saveErrorBody}</p>
        <div className="save-error-actions">
          <button type="button" className="text-button inline-flex items-center justify-center gap-2" onClick={onBack}>
            <ArrowLeft size={18} aria-hidden="true" />{section('navigation').back}
          </button>
          <button type="button" className="primary-button" onClick={retrySave}>
            <RotateCcw size={18} aria-hidden="true" />{t.retrySave}
          </button>
          <button type="button" className="text-button" onClick={continueWithoutSaving}>
            {sessionCaptured ? t.finishWithoutDetails : t.continueWithoutSaving}
          </button>
        </div>
      </div>
    )
  }

  const journalNeed = selectedNeedId && canSave ? needOptions[selectedNeedId][language] : undefined
  const removeNeedLabel = journalNeed && t.removeNeed.replace('{need}', journalNeed)
  const needPreview = journalNeed && (
    <div className="journal-need">
      <span id="journal-need">{t.journalNeed.replace('{need}', journalNeed)}</span>
      <button type="button" className="text-button" disabled={finishState === 'saving'}
        aria-label={removeNeedLabel} title={removeNeedLabel}
        onClick={() => {
          setSelectedNeedId(undefined)
          focusDestination(doneRef.current)
        }}>
        <X size={18} aria-hidden="true" />
      </button>
    </div>
  )
  const needDescription = journalNeed ? 'journal-need' : undefined

  if (view === 'revise' && reviseQuick) {
    return (
      <div className="screen" ref={screenRef}>
        <ScreenHeader title={t.revise} onBack={onBack} />
        <QuickPicker saveSessions={false} revision onQuickComplete={reviseQuick} />
        <button type="button" className="text-button w-full" onClick={onReturn}>{t.cancelRevision}</button>
      </div>
    )
  }

  if (view === 'step') {
    return (
      <div ref={screenRef} className="screen" data-testid="next-step-screen" aria-busy={finishState === 'saving'}>
        <ScreenHeader title={t.nextStep} onBack={onBack} lede={t.nextStepChoicePrompt} />
        {support}
        {journalNotice}
        {selectedNeedId && !canSave && <p className="next-step-need"><Lightbulb size={18} aria-hidden="true" />{t.need}: {needOptions[selectedNeedId][language]}</p>}
        <div className="next-step-options" role="group" aria-label={t.nextStepChoicePrompt}>
          {nextStepIds.map((option) => (
            <button
              type="button"
              key={option}
              className={nextStepId === option ? 'is-active' : ''}
              aria-pressed={nextStepId === option}
              disabled={finishState === 'saving'}
              onClick={() => setNextStepId(nextStepId === option ? undefined : option)}
            >
              <span className="need-choice-mark" aria-hidden="true">{nextStepId === option && <Check size={16} />}</span>
              <span>{getNextStepLabel(option, t)}</span>
            </button>
          ))}
        </div>
        {!canSave ? (
          <button type="button" className="primary-button mt-5" disabled={finishState === 'saving'} onClick={onReturn}>
            {t.finishWithoutSaving}
          </button>
        ) : <>
          {needPreview}
          <button type="button" className="primary-button mt-5" aria-describedby={needDescription} disabled={!nextStepId || finishState === 'saving'} onClick={() => finish(nextStepId)}>
            {finishState === 'saving' ? <LoaderCircle size={19} aria-hidden="true" /> : <Check size={19} aria-hidden="true" />}
            {finishState === 'saving' ? t.finishing : t.keepStep}
          </button>
          <button ref={doneRef} type="button" className="text-button w-full mt-2" aria-describedby={needDescription} disabled={finishState === 'saving'} onClick={() => finish()}>
            {nextStepId ? t.finishWithoutStep : t.done}
          </button>
        </>}
      </div>
    )
  }

  const pendingStep = nextStepId && canSave && getNextStepLabel(nextStepId, t)
  const finishDescription = [needDescription, pendingStep && 'pending-step'].filter(Boolean).join(' ')
  const stepButton = (
    <button ref={stepButtonRef} type="button" className="secondary-button" disabled={finishState === 'saving'}
      aria-describedby={pendingStep ? 'pending-step' : stepCleared ? 'cleared-step' : undefined}
      onClick={() => onViewChange('step')}>
      {pendingStep ? t.reviewStep : t.nextStep}
    </button>
  )
  const finishActions = (
    <>
      {needPreview}
      {(pendingStep || stepCleared) && (
        <div className="pending-step">
          {pendingStep
            ? <p id="pending-step">{t.pendingStep.replace('{step}', pendingStep)}</p>
            : <p id="cleared-step" role="status">{t.stepCleared}</p>}
          {stepButton}
        </div>
      )}
      <button ref={doneRef} type="button" className="primary-button" aria-describedby={finishDescription || undefined}
        disabled={finishState === 'saving'} onClick={() => finish()}>
        {finishState === 'saving' && <LoaderCircle size={18} aria-hidden="true" />}
        {finishState === 'saving' ? t.finishing : t.done}
      </button>
    </>
  )

  const bodySignals = completion.route === 'body' && (observation || view === 'exploration')
    ? completion.selections.filter(isCompleteSomaticSelection).map(signal => ({
        region: signal.label[language],
        sensation: SENSATION_CONFIG[signal.selectedSensation].label[language],
        intensity: getIntensityLabel(signal.selectedIntensity, language),
      }))
    : []

  if (view === 'exploration') {
    const meanings = results.filter(result => result.description?.[language])
    const contextResults = results.filter(result => !result.description?.[language] && result.needs?.[language])
    const components = bodySignals.length ? [] : results.filter(result => result.componentLabels?.length)

    return (
      <div ref={screenRef} className="screen reflection-exploration-screen" data-testid="reflection-exploration-screen" aria-busy={finishState === 'saving'}>
        <ScreenHeader title={t.exploreMore} onBack={onBack} lede={t.exploreHint} />
        {support}
        {journalNotice}

        {needs.length > 0 && (
          <fieldset className="need-choice">
            <legend><Lightbulb size={19} aria-hidden="true" />{t.needPrompt}</legend>
            <p>{t.needHint}</p>
            <div>
              {needs.map((need) => {
                const active = selectedNeedId === need
                return (
                  <button
                    type="button"
                    key={need}
                    className={active ? 'is-active' : ''}
                    aria-pressed={active}
                    disabled={finishState === 'saving'}
                    onClick={() => setSelectedNeedId(active ? undefined : need)}
                  >
                    <span className="need-choice-mark" aria-hidden="true">{active && <Check size={16} />}</span>
                    <span>{needOptions[need][language]}</span>
                  </button>
                )
              })}
            </div>
            {results.length > 1 && (
              <details className="need-sources">
                <summary>{t.needSources}</summary>
                <p>{t.needSourcesHint}</p>
                <dl>
                  {needs.map(need => (
                    <div key={need}>
                      <dt>{needOptions[need][language]}</dt>
                      <dd>{results.filter(result => result.needId === need)
                        .map(result => displayLabel(result.label[language])).join(', ')}</dd>
                    </div>
                  ))}
                </dl>
              </details>
            )}
          </fieldset>
        )}

        {!pendingStep && !stepCleared && stepButton}

        {meanings.length > 0 && (
          <section className="meaning-block">
            <HeartHandshake size={21} aria-hidden="true" />
            <div>
              <h2>{results.length === 1
                ? t.function.replace('{word}', displayLabel(meanings[0].label[language]))
                : t.possibleMeanings}</h2>
              {results.length === 1 ? <p>{meanings[0].description?.[language]}</p> : meanings.map(result => (
                <details key={result.id}>
                  <summary>{displayLabel(result.label[language])}</summary>
                  <p>{result.description?.[language]}</p>
                </details>
              ))}
            </div>
          </section>
        )}

        {(bodySignals.length > 0 || contextResults.length > 0 || components.length > 0) && <details className="more-context">
          <summary>{t.more}<ChevronDown size={18} aria-hidden="true" /></summary>
          {bodySignals.length > 0 && <>
            <h2 className="section-heading">{t.observations}</h2>
            <BodySignalList signals={bodySignals} />
            {contextResults.length > 0 && <h2 className="section-heading">{t.possibleNeeds}</h2>}
          </>}
          {components.map((result) => <p key={result.id}><strong>{displayLabel(result.label[language])}:</strong> {result.componentLabels!.map((label) => label[language]).join(' + ')}</p>)}
          {contextResults.map((result) => <p key={result.id}><strong>{displayLabel(result.label[language])}:</strong> {result.needs?.[language]}</p>)}
        </details>}

        {aiLink ? (
          <div className="external-ai-action">
            <p id="ai-preview">
              {fit === 'partly' && <>{analyzeT.aiPartialFit}{' '}</>}
              <strong>{analyzeT.aiDisclosure}</strong>{' '}
              <span>{new URL(aiLink).searchParams.get('q')}</span>
            </p>
            <a className="secondary-button external-ai-link" data-testid="external-ai-link" href={aiLink} target="_blank" rel="noopener noreferrer"
              aria-describedby="ai-preview"
              onClick={guardExternalLink} onAuxClick={guardExternalLink} onContextMenu={guardExternalLink}
              onDragStart={guardExternalLink}>
              {analyzeT.exploreAI}<ExternalLink size={18} aria-hidden="true" />
            </a>
            <small>{analyzeT.aiWarning}</small>
          </div>
        ) : (
          <p className="external-ai-disabled">
            {!allowExternalAI ? analyzeT.externalAIDisabled : multipleSuggestions ? analyzeT.aiChooseWords : analyzeT.aiNeedsFit}
          </p>
        )}

        <div className="reflection-exploration-finish">
          {finishActions}
        </div>
      </div>
    )
  }

  const actions = (
    <div className="reflection-actions">
      {finishActions}
      <button
        type="button"
        className="secondary-button"
        data-testid="reflection-explore-more"
        disabled={finishState === 'saving'}
        onClick={() => onViewChange('exploration')}
      >
        {t.exploreMore}
      </button>
    </div>
  )
  const title = completion.placement ? section('sessionDetail').relationship.affectObservation
    : completion.outcome === 'body-observation' ? bodyT.observationTitle : named ? t.namedTitle : t.title

  return (
    <div ref={screenRef} className="screen reflection-screen" data-testid="reflection-screen" aria-busy={finishState === 'saving'}>
      <ScreenHeader onBack={onBack} eyebrow={named || completion.placement ? undefined : t.eyebrow} title={title} />

      {support}

      {removed ? journalNotice : <div
          ref={saveStatusRef}
          tabIndex={-1}
          className={`session-save-status is-${saveState}`}
          data-testid="session-save-status"
          role={saveState === 'error' ? 'alert' : 'status'}
          aria-live="polite"
        >
          <span>
            {saveState === 'saving' && <LoaderCircle size={17} aria-hidden="true" />}
            {saveState === 'saved' && <Check size={17} aria-hidden="true" />}
            {saveState === 'error' && <TriangleAlert size={17} aria-hidden="true" />}
            {saveState === 'disabled' && <X size={17} aria-hidden="true" />}
            {saveState === 'saving'
              ? t.baseSaving
              : saveState === 'saved'
                ? t.baseSaved
                : saveState === 'error'
                  ? t.baseSaveError
                  : notice ?? t.baseNotSaved}
          </span>
          {saveState === 'error' && (
            <button type="button" className="text-button" onClick={() => {
              focusDestination(saveStatusRef.current)
              onRetryBaseSave()
            }}>
              <RotateCcw size={16} aria-hidden="true" />{t.retrySave}
            </button>
          )}
      </div>}

      {observation ? <>
        {completion.placement ? <p>{describePlacement(completion.placement, section('dimensional')).summary}</p> : <>
          <p>{bodyT.noSuggestionBody}</p>
          <BodySignalList signals={bodySignals} />
        </>}
        <button type="button" className="primary-button" onClick={() => finish()}>{t.done}</button>
      </> : requiresAcknowledge ? (
        <button type="button" className="crisis-ack" onClick={() => setTier4Acknowledged(true)}>{t.acknowledge}</button>
      ) : (
        <>
          {multipleSuggestions ? (
            <fieldset className="emotion-heading result-options" tabIndex={-1} disabled={finishState === 'saving'}
              aria-describedby={rejectedSelection || allConfirmed ? 'choice-hint' : undefined}>
              <legend>{rejectedSelection ? t.chooseAgain : t.chooseWords}</legend>
              {rejectedSelection && <p id="choice-hint" className="fit-response" role="status">
                {t.previousSelection}: {results.map(result => displayLabel(result.label[language])).join(', ')}
              </p>}
              {completion.results.map((result, index) => (
                <label key={result.id} className="result-choice">
                  <input type="checkbox" checked={!rejected && !!selectedResultIds?.includes(result.id)}
                    aria-labelledby={`word-${index}`}
                    onChange={event => chooseResult(result.id, event.currentTarget.checked)} />
                  <strong id={`word-${index}`}>{displayLabel(result.label[language])}</strong>
                </label>
              ))}
            </fieldset>
          ) : (
            <h2 className="emotion-heading" tabIndex={-1}>
              {completion.results.map((result) => <span key={result.id}><i style={{ background: result.color }} />{displayLabel(result.label[language])}</span>)}
            </h2>
          )}
          {!rejected && named && actions}
          {allConfirmed && <p id="choice-hint" className="fit-response" role="status">{t.allHint}</p>}

          <fieldset className="fit-check" disabled={finishState === 'saving'}>
            <legend>{fitPrompt}</legend>
            <div>
              {(['yes', 'partly', 'no'] as const).map((answer) => (
                <button type="button" key={answer} className={fit === answer ? 'is-active' : ''} aria-pressed={fit === answer} onClick={() => chooseFit(answer)}>
                  {fitAnswers[answer]}
                </button>
              ))}
            </div>
          </fieldset>

          {fit === 'partly' && !selectedResultIds?.length && (
            <p className="fit-response" role="status">
              {completion.results.length === 1 ? t.singlePartlyHint : t.partlyHint}
            </p>
          )}

          {rejected ? (
            <section className="mismatch-panel" aria-labelledby="mismatch-title">
              <h2 id="mismatch-title">{t.mismatchTitle}</h2>
              <p>{named ? t.namedMismatch : t.mismatchBody}</p>
              <button type="button" className="secondary-button" onClick={reviseQuick ? () => onViewChange('revise') : onBack}>
                <ArrowLeft size={18} aria-hidden="true" />{t.revise}
              </button>
              <button type="button" className="text-button w-full" onClick={() => finish()}>{t.finishWithoutLabel}</button>
            </section>
          ) : !named && actions}
        </>
      )}
    </div>
  )
}
