import { Suspense, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Check, ChevronRight } from 'lucide-react'
import { useLanguage } from '../context/LanguageContext'
import { useEmotionModel } from '../hooks/useEmotionModel'
import { MODEL_IDS } from '../models/constants'
import { ModelVisualization } from '../components/ModelVisualization'
import { ScreenHeader } from '../components/ScreenHeader'
import { focusDestination } from '../utils/focusDestination'
import type { AnalysisResult, BaseEmotion, EmotionModel } from '../models/types'
import type { CheckInRoute } from '../navigation/types'

interface ModelCheckInScreenProps {
  route: Extract<CheckInRoute, 'affect' | 'plutchik'>
  model: EmotionModel<BaseEmotion>
  saveSessions: boolean
  onBack: () => void
  onComplete: (modelId: string, selections: BaseEmotion[], results: AnalysisResult[]) => void
}

const MODEL_BY_ROUTE = {
  affect: MODEL_IDS.DIMENSIONAL,
  plutchik: MODEL_IDS.PLUTCHIK,
} as const

export function ModelCheckInScreen({ route, model: emotionModel, saveSessions, onBack, onComplete }: ModelCheckInScreenProps) {
  const { language, section } = useLanguage()
  const modelId = MODEL_BY_ROUTE[route]
  const model = useEmotionModel(emotionModel)
  const affectT = section('affectMap')
  const plutchikT = section('plutchik')
  const selectionT = section('selectionBar')

  const copy = route === 'affect'
      ? { eyebrow: affectT.eyebrow, title: affectT.title, lede: affectT.lede, step: affectT.step, action: affectT.continue }
      : { eyebrow: plutchikT.eyebrow, title: plutchikT.title, lede: plutchikT.lede, step: plutchikT.step, action: plutchikT.continue }

  const requiredSelections = route === 'plutchik' ? 2 : 1
  const offerPair = route === 'plutchik' && model.combos.length === 1 && model.combos[0].id === 'envy'
  const [placed, setPlaced] = useState(false)
  const observation = route === 'affect' && placed && !model.selections.length
  const hasPlacedWords = route === 'affect' && placed && model.selections.length > 0
  const wordsOnly = hasPlacedWords && saveSessions
  const actionRef = useRef<HTMLButtonElement>(null)
  const completionRef = useRef<HTMLDivElement>(null)
  const readyToComplete = model.modelReady && model.selections.length >= requiredSelections

  useEffect(() => {
    if (!readyToComplete) return
    const frame = window.requestAnimationFrame(() => {
      const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
      completionRef.current?.scrollIntoView({ block: 'nearest', behavior })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [readyToComplete])

  const removeSelection = (selection: BaseEmotion) => {
    const target = route === 'plutchik'
      ? document.getElementById(`plutchik-option-${selection.id}`)
      : document.getElementById(`dimensional-option-${selection.id}`)
        ?? document.getElementById('placement-energy')
        ?? document.getElementById('placement-map')
    focusDestination(target)
    model.handleDeselect(selection)
  }

  const clearWords = () => {
    // Update the action's accessible name before moving focus to it.
    flushSync(model.handleClear)
    focusDestination(actionRef.current)
  }

  const finish = () => {
    if (observation) return onComplete(modelId, [], [])
    const results = model.analyze()
    if (model.selections.length > 0 && results.length > 0) onComplete(modelId, model.selections, results)
  }

  return (
    <div className={`screen checkin-screen checkin-screen-${route}`} data-testid={`${route}-screen`}>
      <ScreenHeader onBack={onBack} eyebrow={copy.eyebrow} title={copy.title} lede={copy.lede} />
      <div className="checkin-step"><span>{copy.step}</span>{model.selections.length > 0 && <span><Check size={15} aria-hidden="true" />{model.selections.length}</span>}</div>

      <div className={`model-stage model-stage-${route}`}>
        <Suspense fallback={<div className="model-loading">...</div>}>
          <ModelVisualization
            modelId={modelId}
            emotions={model.visibleEmotions}
            selections={model.selections}
            progressive
            onSelect={model.handleSelect}
            onDeselect={model.handleDeselect}
            onPlacementChange={route === 'affect' ? setPlaced : undefined}
          />
        </Suspense>
      </div>

      {model.selections.length > 0 && (
        <div className="selection-summary" aria-live="polite">
          {model.selections.map((selection) => (
            <button
              type="button"
              key={selection.id}
              aria-label={selectionT.removeWord.replace('{word}', selection.label[language])}
              onClick={() => removeSelection(selection)}
            >
              <span style={{ background: selection.color }} aria-hidden="true" />
              {selection.label[language]}
            </button>
          ))}
        </div>
      )}

      {/* Keep the primary action out of the cleared button's tap area at scroll end. */}
      <div ref={completionRef} className={observation ? 'route-completion pb-12' : 'route-completion'}>
        {route === 'plutchik' && model.combos.length > 0 && (
          <div className="plutchik-combination" aria-live="polite" data-testid="plutchik-combination">
            <span>{model.selections.map(selection => selection.label[language]).join(' + ')}</span>
            <span>{model.combos.length === 1 ? plutchikT.combination : plutchikT.combinations}</span>
            <ul role="list">
              {model.combos.map(combo => <li key={combo.id}>{combo.label[language]}</li>)}
            </ul>
          </div>
        )}

        <div className="route-action">
          {wordsOnly && <p id="map-words-only" className="text-sm mb-2">{affectT.wordsOnly}</p>}
          {offerPair && (
            <button type="button" className="primary-button mb-2" onClick={() => {
              const results = model.selections.flatMap(word => model.analyzeSelections([word]))
              onComplete(modelId, model.selections, results)
            }}>
              {plutchikT.reflectPair}<ChevronRight size={19} aria-hidden="true" />
            </button>
          )}
          <button ref={actionRef} type="button" className={offerPair ? 'secondary-button' : 'primary-button'} aria-describedby={wordsOnly ? 'map-words-only' : undefined}
            disabled={!readyToComplete && !observation} onClick={finish}>
            {observation ? affectT.keepObservation : offerPair ? plutchikT.exploreEnvy : copy.action}<ChevronRight size={19} aria-hidden="true" />
          </button>
        </div>
        {hasPlacedWords && (
          <button type="button" className="text-button w-full" onClick={clearWords}>{affectT.clearWords}</button>
        )}
      </div>
    </div>
  )
}
