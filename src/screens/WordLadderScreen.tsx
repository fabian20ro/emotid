import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { ArrowLeft, ArrowLeftRight, Check, ChevronRight, Plus, RotateCcw, X } from 'lucide-react'
import { ScreenHeader } from '../components/ScreenHeader'
import { focusDestination } from '../utils/focusDestination'
import { useLanguage } from '../context/LanguageContext'
import { useEmotionModel } from '../hooks/useEmotionModel'
import { MODEL_IDS } from '../models/constants'
import { useDraftState } from '../features/check-in/workflow/draft'
import type { AnalysisResult, BaseEmotion, EmotionModel } from '../models/types'

interface WordLadderScreenProps {
  model: EmotionModel<BaseEmotion>
  onBack: () => void
  onComplete: (modelId: string, selections: BaseEmotion[], results: AnalysisResult[]) => void
}

interface LadderEmotion extends BaseEmotion {
  children?: string[]
}

function hasChildren(emotion: BaseEmotion): emotion is LadderEmotion {
  return Boolean((emotion as LadderEmotion).children?.length)
}

function hasReviewedDescription(emotion: BaseEmotion | undefined) {
  return Boolean(emotion?.description?.en && emotion.description.ro)
}

function needsWorthContext(emotion: BaseEmotion) {
  return ['worthless', 'insignificant', 'inferior'].includes(emotion.id)
}

function comparisonFor(selected: BaseEmotion, model: EmotionModel<BaseEmotion>) {
  const parentId = selected.navigationPath?.at(-2)
  const parent: LadderEmotion | undefined = parentId ? model.allEmotions[parentId] : undefined
  const ids = parentId ? parent?.children : Array.from(model.initialState.visibleEmotionIds.keys())
  if (!ids?.includes(selected.id) || ids.length < 2) return []
  const level = ids.map(id => model.allEmotions[id])
  if (!level.every(hasReviewedDescription)) return []
  return [{ selected, siblings: level.filter(item => item.id !== selected.id) }]
}

function withNavigationPath(emotion: BaseEmotion, path: BaseEmotion[]): BaseEmotion {
  const navigationPath = path.map((item) => item.id)
  if (navigationPath[navigationPath.length - 1] !== emotion.id) navigationPath.push(emotion.id)
  return { ...emotion, navigationPath }
}

export function WordLadderScreen({ model: emotionModel, onBack, onComplete }: WordLadderScreenProps) {
  const { language, section } = useLanguage()
  const t = section('wordLadder')
  const selectionT = section('selectionBar')
  const model = useEmotionModel(emotionModel)
  const [path, setPath] = useDraftState('wordPath', [])
  const [removedBranchIds, setRemovedBranchIds] = useDraftState('removedBranchIds', [])
  const [history, setHistory] = useDraftState('wordHistory', [])
  const [sourceId, setSourceId] = useState<string>()
  const [comparison, setComparison] = useState<BaseEmotion | null>(null)
  const [comparisonOpen, setComparisonOpen] = useState(false)
  const stopChoiceRef = useRef<HTMLButtonElement>(null)
  const firstOptionRef = useRef<HTMLButtonElement>(null)
  const choseWord = useRef(false)
  const returnFocusId = useRef<string | undefined>(undefined)

  useLayoutEffect(() => {
    if (returnFocusId.current) {
      focusDestination(document.getElementById(returnFocusId.current) ?? stopChoiceRef.current ?? firstOptionRef.current)
      returnFocusId.current = undefined
    } else if (path.length > 0 || (choseWord.current && document.activeElement === document.body)) {
      focusDestination(stopChoiceRef.current ?? firstOptionRef.current)
    }
    choseWord.current = false
  }, [path.length, model.selections])

  const prepareComparison = (selected: BaseEmotion) => {
    choseWord.current = true
    setSourceId(selected.id)
    setComparison(null)
    setComparisonOpen(false)
  }

  const select = (emotion: BaseEmotion) => {
    if (hasChildren(emotion)) {
      setHistory((current) => [...current, model.modelState])
      setPath((current) => [...current, emotion])
      setComparisonOpen(false)
    } else {
      prepareComparison(emotion)
      setHistory([])
      setPath([])
    }
    model.handleSelect(hasChildren(emotion) ? emotion : withNavigationPath(emotion, path))
  }

  const choosePathLevel = (index: number) => {
    const selected = path[index]
    if (removedBranchIds.includes(selected.id)) {
      setRemovedBranchIds(ids => ids.filter(id => id !== selected.id))
    }
    prepareComparison(selected)
    model.handleBreadcrumbSelect(withNavigationPath(selected, path.slice(0, index + 1)))
    setHistory([])
    setPath([])
  }

  const backOneLevel = () => {
    const previous = history[history.length - 1]
    if (!previous) return
    returnFocusId.current = `word-option-${currentWord?.id}`
    model.restoreNavigation(previous)
    setHistory((current) => current.slice(0, -1))
    setPath((current) => current.slice(0, -1))
  }

  const clear = () => {
    const first = model.selections[0]
    returnFocusId.current = `word-option-${path[0]?.id ?? first.navigationPath?.[0] ?? first.id}`
    model.handleClear()
    setRemovedBranchIds([])
    setHistory([])
    setPath([])
    setSourceId(undefined)
    setComparison(null)
    setComparisonOpen(false)
  }

  const deselect = (emotion: BaseEmotion, index: number) => {
    const adjacent = model.selections[index + 1] ?? model.selections[index - 1]
    returnFocusId.current = adjacent
      ? `remove-word-${adjacent.id}`
      : `word-option-${emotion.navigationPath?.[0] ?? emotion.id}`
    model.handleDeselect(emotion)
    if (hasChildren(emotion)) setRemovedBranchIds(ids => [...ids, emotion.id])
    if (comparisonContext?.selected.id === emotion.id) {
      setSourceId(undefined)
      setComparison(null)
      setComparisonOpen(false)
    }
  }

  const currentWord = path.at(-1)
  const canStopHere = currentWord && !removedBranchIds.includes(currentWord.id)
  const selections = canStopHere
    ? [...model.selections.filter(item => item.id !== currentWord.id), withNavigationPath(currentWord, path)]
    : model.selections
  const continueLabel = t.continueWith.replace('{word}', selections.map(item => item.label[language]).join(', '))

  const finish = () => {
    const results = model.analyzeSelections(selections)
    if (results.length > 0) onComplete(MODEL_IDS.WHEEL, selections, results)
  }

  const contexts = model.selections.flatMap(item => comparisonFor(item, emotionModel))
  const comparisonContext = contexts.find(item => item.selected.id === sourceId) ?? contexts.at(-1)

  const replaceWord = (selected: BaseEmotion, other: BaseEmotion) => {
    const navigationPath = [...(selected.navigationPath?.slice(0, -1) ?? []), other.id]
    model.replaceSelection(selected.id, { ...other, navigationPath })
    setRemovedBranchIds(ids => [
      ...ids.filter(id => id !== other.id),
      ...(hasChildren(selected) ? [selected.id] : []),
    ])
    prepareComparison(other)
    returnFocusId.current = 'word-continue'
  }

  return (
    <div className="screen checkin-screen checkin-screen-words" data-testid="words-screen">
      <ScreenHeader onBack={onBack} eyebrow={t.eyebrow} title={t.title} lede={path.length ? undefined : t.lede} />
      <div className="checkin-step">
        <span>{t.level}</span>
        {model.selections.length > 0 && <span><Check size={15} aria-hidden="true" />{model.selections.length}</span>}
      </div>

      <div className="word-ladder">
        {currentWord && (
          <>
            <section className="word-path" aria-label={t.path}>
              <div className="word-path-levels">
                {path.map((item, index) => (
                  <button
                    type="button"
                    key={`${item.id}-${index}`}
                    onClick={() => choosePathLevel(index)}
                    aria-label={t.useWord.replace('{word}', item.label[language])}
                  >
                    {item.label[language]}
                  </button>
                ))}
              </div>
              <button type="button" className="word-level-back" onClick={backOneLevel}>
                <ArrowLeft size={17} aria-hidden="true" />{t.backLevel}
              </button>
            </section>
            {canStopHere && <section
              className="word-stop-choice"
              aria-label={`${t.stopHere}: ${currentWord.label[language]}`}
            >
              <span className="sr-only">{t.stopHere}</span>
              <button
                ref={stopChoiceRef}
                type="button"
                className="primary-button"
                aria-describedby="word-more-specific"
                onClick={finish}
              >
                {continueLabel}
                <ChevronRight size={19} aria-hidden="true" />
              </button>
              <p id="word-more-specific">{t.moreSpecific}</p>
              {currentWord.description?.[language] && <details className="word-meaning"><summary>{t.meaning}</summary><p>{currentWord.description[language]}</p></details>}
            </section>}
          </>
        )}

        {model.selections.length > 0 && (
          <section className="word-selection" aria-label={t.selected} aria-live="polite">
            <div>
              <span>{t.selected}</span>
              <button type="button" className="icon-button" onClick={clear} aria-label={selectionT.clear}>
                <RotateCcw size={18} aria-hidden="true" />
              </button>
            </div>
            <div>
              {model.selections.map((emotion, index) => (
                <button
                  type="button"
                  key={emotion.id}
                  id={`remove-word-${emotion.id}`}
                  aria-label={selectionT.removeWord.replace('{word}', emotion.label[language])}
                  onClick={() => deselect(emotion, index)}
                >
                  <i style={{ background: emotion.color }} aria-hidden="true" />
                  {emotion.label[language]}
                  <X size={15} aria-hidden="true" />
                </button>
              ))}
            </div>
          </section>
        )}

        {path.length === 0 && comparisonContext && (
          <>
            <button
              type="button"
              className="secondary-button word-compare-toggle"
              aria-expanded={comparisonOpen}
              onClick={() => setComparisonOpen((open) => !open)}
            >
              <ArrowLeftRight size={18} aria-hidden="true" />
              {comparisonOpen ? t.hideComparison : t.compare}
            </button>
            {comparisonOpen && (
              <section className="word-compare" aria-labelledby="word-compare-title">
                <h2 id="word-compare-title">{t.compare}</h2>
                {contexts.length > 1 && <div className="word-compare-options">
                  {contexts.map(({ selected }) => (
                    <button
                      type="button"
                      key={selected.id}
                      aria-pressed={comparisonContext.selected.id === selected.id}
                      onClick={() => {
                        setSourceId(selected.id)
                        setComparison(null)
                      }}
                    >
                      {t.compareFrom.replace('{word}', selected.label[language])}
                    </button>
                  ))}
                </div>}
                <p>{t.compareHint}</p>
                <div className="word-compare-options">
                  {comparisonContext.siblings.map((sibling) => (
                    <button
                      type="button"
                      key={sibling.id}
                      aria-pressed={comparison?.id === sibling.id}
                      aria-label={t.compareWith.replace('{word}', sibling.label[language])}
                      onClick={() => setComparison(sibling)}
                    >
                      <i style={{ background: sibling.color }} aria-hidden="true" />
                      {sibling.label[language]}
                    </button>
                  ))}
                </div>
                {comparison && (
                  <>
                    <p className="word-compare-note">{t.compareNote}</p>
                    <div
                      className="word-compare-result"
                      role="group"
                      aria-label={t.comparisonLabel
                        .replace('{selected}', comparisonContext.selected.label[language])
                        .replace('{other}', comparison.label[language])}
                    >
                      {[comparisonContext.selected, comparison].map((emotion) => (
                        <article key={emotion.id} style={{ '--emotion-color': emotion.color } as CSSProperties}>
                          <h3>{emotion.label[language]}</h3>
                          <p>{emotion.description![language]}</p>
                        </article>
                      ))}
                    </div>
                    {model.selections.some(item => item.id === comparison.id)
                      ? <p role="status">{t.alreadySelected.replace('{word}', comparison.label[language])}</p>
                      : <button type="button" className="secondary-button word-compare-toggle"
                          onClick={() => replaceWord(comparisonContext.selected, comparison)}>
                          {t.replace.replace('{selected}', comparisonContext.selected.label[language])
                            .replace('{other}', comparison.label[language])}
                        </button>}
                  </>
                )}
              </section>
            )}
          </>
        )}

        {model.selections.length > 0 && !canStopHere && (
          <div className="route-action">
            <button id="word-continue" ref={stopChoiceRef} type="button" className="primary-button" disabled={!model.modelReady} onClick={finish}>
              {continueLabel}
              <ChevronRight size={19} aria-hidden="true" />
            </button>
          </div>
        )}

        {model.visibleEmotions.some(needsWorthContext) && (
          <p id="word-worth-context" className="text-sm">{t.worthContext}</p>
        )}
        <ul className="word-options" aria-label={t.level}>
          {model.visibleEmotions.map((emotion, index) => (
            <li key={emotion.id}>
              <button
                id={`word-option-${emotion.id}`}
                ref={index === 0 ? firstOptionRef : undefined}
                type="button"
                aria-label={(hasChildren(emotion) ? t.exploreWord : t.selectWord).replace('{word}', emotion.label[language])}
                aria-describedby={emotion.id === 'bad' ? 'word-state-not-person' : needsWorthContext(emotion) ? 'word-worth-context' : undefined}
                onClick={() => select(emotion)}
              >
                <span className="word-swatch" style={{ background: emotion.color }} aria-hidden="true" />
                <span>
                  <strong>{emotion.label[language]}</strong>
                  {emotion.id === 'bad' && <small id="word-state-not-person">{t.stateNotPerson}</small>}
                </span>
                {hasChildren(emotion) ? <ChevronRight size={18} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ul>
        {model.visibleEmotions.some(hasReviewedDescription) && <details className="word-meaning">
          <summary>{t.meanings}</summary>
          {model.visibleEmotions.filter(hasReviewedDescription).map((emotion) => <div key={emotion.id}><strong>{emotion.label[language]}</strong><p>{emotion.description![language]}</p></div>)}
        </details>}
      </div>
    </div>
  )
}
