import { Component, lazy, Suspense, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Check, ChevronRight, Pencil, Trash2 } from 'lucide-react'
import { ScreenHeader } from '../components/ScreenHeader'
import { useLanguage } from '../context/LanguageContext'
import { useEmotionModel } from '../hooks/useEmotionModel'
import { MODEL_IDS } from '../models/constants'
import { INTENSITY_LABELS, SENSATION_CONFIG } from '../models/somatic/display'
import { isCompleteSomaticSelection } from '../models/somatic/scoring'
import type { BodyGroup, SomaticRegion, SomaticSelection, SensationType } from '../models/somatic/types'
import type { BaseEmotion, EmotionModel } from '../models/types'
import type { CheckInFeatureProps } from '../features/check-in/registry'
import { useDraftState } from '../features/check-in/workflow/draft'
import { canSkipBodySuggestions } from '../features/check-in/workflow/build-completion'
import type { BodyStep } from '../navigation/types'
import { focusDestination } from '../utils/focusDestination'

type FocusTarget = { kind: 'signal'; id: string } | { kind: 'picker' | 'action' | 'edit' } | null

const BODY_GROUPS: BodyGroup[] = ['head', 'torso', 'arms', 'legs']

const BodyRegionMap = lazy(async () => {
  const module = await import('../components/BodyRegionMap')
  return { default: module.BodyRegionMap }
})

class BodyMapBoundary extends Component<{ children: ReactNode; onUnavailable: () => void }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch() {
    this.props.onUnavailable()
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}

interface BodyCompassScreenProps extends CheckInFeatureProps {
  model: EmotionModel<BaseEmotion>
}

export function BodyCompassScreen({
  model: emotionModel, saveSessions, onBack, onComplete,
  bodyStep: step = 'region', onBodyStepChange: setStep,
}: BodyCompassScreenProps) {
  const { language, section } = useLanguage()
  const t = section('bodyCompass')
  const somaticT = section('somatic')
  const model = useEmotionModel(emotionModel)
  const [activeRegion, setActiveRegion] = useDraftState('activeRegion', null)
  const [draftSensation, setDraftSensation] = useDraftState('draftSensation', null)
  const [pickerMode, setPickerMode] = useDraftState('bodyPicker', 'front')
  const [mapUnavailable, setMapUnavailable] = useState(false)
  const showList = pickerMode === 'list' || mapUnavailable
  const [focusTarget, setFocusTarget] = useState<FocusTarget>(null)
  const [noSuggestion, setNoSuggestion] = useState(false)
  const screenRef = useRef<HTMLDivElement>(null)
  const pickerRef = useRef<HTMLDivElement>(null)
  const actionRef = useRef<HTMLDivElement>(null)
  const signalRefs = useRef(new Map<string, HTMLDivElement>())
  const selections = model.selections.filter(isCompleteSomaticSelection)
  const savedIntensity = selections.find(selection =>
    selection.id === activeRegion?.id && selection.selectedSensation === draftSensation
  )?.selectedIntensity
  const regions = Object.values(emotionModel.allEmotions) as SomaticRegion[]
  const groupLabels: Record<BodyGroup, string> = {
    head: t.groupHead,
    torso: t.groupTorso,
    arms: t.groupArms,
    legs: t.groupLegs,
  }

  useLayoutEffect(() => {
    if (step !== 'region') focusDestination(screenRef.current?.querySelector<HTMLElement>('#screen-title') ?? null)
    else if (activeRegion) pickerRef.current?.focus()
  }, [step, activeRegion])

  useLayoutEffect(() => {
    if (step !== 'region' || !focusTarget) return
    if (focusTarget.kind === 'action') {
      focusDestination(actionRef.current?.querySelector('h2') ?? null)
    } else if (focusTarget.kind === 'edit') {
      const signal = selections.find(item => item.id === activeRegion?.id) ?? selections[0]
      focusDestination(signalRefs.current.get(signal.id)?.querySelector('button') ?? null)
    } else {
      const target = focusTarget.kind === 'signal'
        ? signalRefs.current.get(focusTarget.id)
        : pickerRef.current
      if (!target) return
      target.focus()
    }
    setFocusTarget(null)
  }, [focusTarget, selections, step, activeRegion])

  const startRegion = (region: SomaticRegion) => {
    setNoSuggestion(false)
    const existing = selections.find((selection) => selection.id === region.id)
    setActiveRegion(region)
    setDraftSensation(existing?.selectedSensation ?? null)
    setStep('sensation')
  }

  const chooseSensation = (sensation: SensationType) => {
    setDraftSensation(sensation)
    setStep('intensity')
  }

  const returnToRegions = (id?: string) => {
    setActiveRegion(null)
    setDraftSensation(null)
    setFocusTarget(id ? { kind: 'signal', id } : { kind: 'picker' })
    setStep('region')
  }

  const chooseIntensity = (selectedIntensity: 1 | 2 | 3) => {
    if (!activeRegion || !draftSensation) return
    const selection: SomaticSelection = {
      ...activeRegion,
      selectedSensation: draftSensation,
      selectedIntensity,
    }
    model.handleSelect(selection)
    returnToRegions(selection.id)
  }

  const removeSelection = (selection: SomaticSelection) => {
    setNoSuggestion(false)
    const nextSelection = selections.find((candidate) => candidate.id !== selection.id)
    model.handleDeselect(selection)
    if (activeRegion?.id === selection.id) return returnToRegions(nextSelection?.id)
    setFocusTarget(nextSelection ? { kind: 'signal', id: nextSelection.id } : { kind: 'picker' })
  }

  const showEmptyResult = (show: boolean) => {
    setNoSuggestion(show)
    setFocusTarget({ kind: show ? 'action' : 'edit' })
  }

  const results = step === 'region' && selections.length ? model.analyze() : []
  const finish = () => {
    if (selections.length > 0 && results.length > 0) {
      onComplete(MODEL_IDS.SOMATIC, selections, results)
    } else if (selections.length > 0) showEmptyResult(true)
  }

  const titles: Record<BodyStep, string> = {
    region: t.title,
    sensation: somaticT.pickSensation,
    intensity: somaticT.pickIntensity,
  }
  const ledes: Record<BodyStep, string> = {
    region: t.lede,
    sensation: t.sensationHint.replace('{region}', activeRegion?.label[language].toLowerCase() ?? ''),
    intensity: t.intensityHint,
  }
  const stepNumber = step === 'region' ? 1 : step === 'sensation' ? 2 : 3

  return (
    <div ref={screenRef} className="screen checkin-screen body-compass-screen" data-testid="body-screen">
      <ScreenHeader onBack={onBack} eyebrow={t.eyebrow} title={titles[step]} lede={ledes[step]} />

      <ol className="body-progress" aria-label={t.progress}>
        {([t.region, t.sensation, t.intensity] as const).map((label, index) => {
          const number = index + 1
          const complete = number < stepNumber
          const current = number === stepNumber
          return (
            <li key={label} className={complete ? 'is-complete' : current ? 'is-current' : ''} aria-current={current ? 'step' : undefined}>
              <span>{complete ? <Check size={13} aria-hidden="true" /> : number}</span>
              {label}
            </li>
          )
        })}
      </ol>

      {step === 'region' && (
        <>
          <p className="body-stage-hint">{t.regionHint}</p>
          <div className={`model-stage model-stage-body${showList ? ' is-list' : ''}`}>
            {mapUnavailable ? (
              <div ref={pickerRef} tabIndex={-1} role="status" className="body-map-notice">{t.mapUnavailable}</div>
            ) : (
              <div ref={pickerRef} tabIndex={-1} className="body-side-switch segmented" role="group" aria-label={somaticT.bodySide}>
                <button type="button" className={pickerMode === 'front' ? 'is-active' : ''} aria-pressed={pickerMode === 'front'} onClick={() => setPickerMode('front')}>
                  {somaticT.front}
                </button>
                <button type="button" className={pickerMode === 'back' ? 'is-active' : ''} aria-pressed={pickerMode === 'back'} onClick={() => setPickerMode('back')}>
                  {somaticT.back}
                </button>
                <button type="button" className={pickerMode === 'list' ? 'is-active' : ''} aria-pressed={pickerMode === 'list'} onClick={() => setPickerMode('list')}>
                  {t.list}
                </button>
              </div>
            )}
            {showList ? (
              <div className="body-region-list" role="group" aria-label={t.areasLabel}>
                {BODY_GROUPS.map((group) => {
                  const groupRegions = regions.filter((region) => region.group === group)
                  if (groupRegions.length === 0) return null
                  return (
                    <section key={group}>
                      <h2>{groupLabels[group]}</h2>
                      <div>
                        {groupRegions.map((region) => {
                          const selection = selections.find((candidate) => candidate.id === region.id)
                          return (
                            <button
                              type="button"
                              key={region.id}
                              aria-label={region.label[language]}
                              aria-pressed={Boolean(selection)}
                              className={selection ? 'is-selected' : ''}
                              onClick={() => startRegion(region)}
                            >
                              <span className="body-list-swatch" style={{ background: region.color }} aria-hidden="true" />
                              <span>
                                <strong>{region.label[language]}</strong>
                                {selection && <small>{SENSATION_CONFIG[selection.selectedSensation].label[language]} - {INTENSITY_LABELS[selection.selectedIntensity][language]}</small>}
                              </span>
                              <ChevronRight size={18} aria-hidden="true" />
                            </button>
                          )
                        })}
                      </div>
                    </section>
                  )
                })}
              </div>
            ) : model.modelReady ? (
              <BodyMapBoundary onUnavailable={() => {
                if (pickerRef.current?.contains(document.activeElement)) setFocusTarget({ kind: 'picker' })
                setMapUnavailable(true)
              }}>
                <Suspense fallback={<div className="model-loading">...</div>}>
                  <BodyRegionMap
                    regions={regions}
                    selections={selections}
                    side={pickerMode}
                    onRegionActivate={startRegion}
                  />
                </Suspense>
              </BodyMapBoundary>
            ) : <div className="model-loading">...</div>}
          </div>
          {selections.length === 0 && <div className="body-region-actions"><button type="button" className="text-button" onClick={onBack}>{t.notNow}</button></div>}

          {selections.length > 0 && (
            <section className="body-signal-section" aria-labelledby="body-signals-title">
              <h2 id="body-signals-title">{t.signalsTitle}</h2>
              <div className="body-signal-list" aria-live="polite">
                {selections.map((selection) => (
                  <div
                    ref={(node) => {
                      if (node) signalRefs.current.set(selection.id, node)
                      else signalRefs.current.delete(selection.id)
                    }}
                    tabIndex={-1}
                    className="body-signal-card"
                    key={selection.id}
                    data-testid={`body-signal-${selection.id}`}
                  >
                    <span className="body-signal-swatch" style={{ background: selection.color }} aria-hidden="true" />
                    <span className="body-signal-copy">
                      <strong>{selection.label[language]}</strong>
                      <small>{SENSATION_CONFIG[selection.selectedSensation].label[language]} - {INTENSITY_LABELS[selection.selectedIntensity][language]}</small>
                    </span>
                    <button type="button" className="icon-button" aria-label={`${t.edit} ${selection.label[language]}`} onClick={() => startRegion(selection)}><Pencil size={17} aria-hidden="true" /></button>
                    <button type="button" className="icon-button" aria-label={`${t.remove} ${selection.label[language]}`} onClick={() => removeSelection(selection)}><Trash2 size={17} aria-hidden="true" /></button>
                  </div>
                ))}
              </div>
              <p className="body-stage-hint body-evidence-note" data-testid="body-evidence-note">{t.evidenceNote}</p>
              <div className="route-action" ref={actionRef}>
                {noSuggestion && !results.length ? <div className="body-no-suggestion" data-testid="body-no-suggestion">
                  <h2 tabIndex={-1}>{t.noSuggestionTitle}</h2>
                  <p role="status">{t.noSuggestionBody}</p>
                  <button type="button" className="primary-button" onClick={() => onComplete(MODEL_IDS.SOMATIC, selections, [])}>
                    {saveSessions ? t.keepObservation : section('reflectionScreen').continueWithoutSaving}
                  </button>
                  <button type="button" className="secondary-button" onClick={() => showEmptyResult(false)}>{t.reviseSignals}</button>
                  <button type="button" className="text-button" onClick={onBack}>{t.leaveWithoutSaving}</button>
                </div> :
                <button type="button" className="primary-button" onClick={finish}>
                  {t.continue}<ChevronRight size={19} aria-hidden="true" />
                </button>}
              </div>
              {canSkipBodySuggestions(results) && (
                <button type="button" className="secondary-button mt-2" onClick={() => onComplete(MODEL_IDS.SOMATIC, selections, [])}>
                  {t.onlySensations}
                </button>
              )}
            </section>
          )}
        </>
      )}

      {step === 'sensation' && activeRegion && (
        <div className="body-choice-grid" role="group" aria-label={somaticT.pickSensation}>
          {activeRegion.commonSensations.map((sensation) => {
            const config = SENSATION_CONFIG[sensation]
            return (
              <button type="button" key={sensation} aria-pressed={draftSensation === sensation} className={draftSensation === sensation ? 'is-selected' : ''} onClick={() => chooseSensation(sensation)}>
                <span className="body-choice-icon" aria-hidden="true">{config.icon}</span>
                <strong>{config.label[language]}</strong>
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            )
          })}
          <button type="button" className="text-button body-abandon" onClick={() => returnToRegions()}>{t.chooseAnother}</button>
        </div>
      )}

      {step === 'intensity' && draftSensation && (
        <div className="body-intensity-list" role="group" aria-label={somaticT.pickIntensity}>
          <div className="body-draft-label">
            <span aria-hidden="true">{SENSATION_CONFIG[draftSensation].icon}</span>
            {SENSATION_CONFIG[draftSensation].label[language]}
          </div>
          {([1, 2, 3] as const).map((intensity) => (
            <button type="button" key={intensity} aria-pressed={savedIntensity === intensity} onClick={() => chooseIntensity(intensity)}>
              <span className="body-intensity-dots" aria-hidden="true">
                {[1, 2, 3].map((dot) => <i key={dot} className={dot <= intensity ? 'is-on' : ''} />)}
              </span>
              <span><strong>{INTENSITY_LABELS[intensity][language]}</strong><small>{INTENSITY_LABELS[intensity].anchor[language]}</small></span>
              {savedIntensity === intensity ? <Check size={18} aria-hidden="true" /> : <ChevronRight size={18} aria-hidden="true" />}
            </button>
          ))}
          <button type="button" className="text-button body-abandon" onClick={() => returnToRegions()}>{t.chooseAnother}</button>
        </div>
      )}

    </div>
  )
}
