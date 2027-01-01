import { memo, useState, useCallback, useEffect, useMemo, useRef, type CSSProperties } from 'react'
import { X } from 'lucide-react'
import { useLanguage } from '../context/LanguageContext'
import { findNearest } from '../models/dimensional'
import { describePlacement } from '../models/dimensional/placement'
import type { VisualizationProps } from '../models/types'
import type { DimensionalEmotion } from '../models/dimensional/types'
import { useDraftState } from '../features/check-in/workflow/draft'

const FIELD_SIZE = 500
const PADDING = 30
const INNER = FIELD_SIZE - PADDING * 2
const KEYBOARD_STEP = 0.2

function toPixel(value: number): number {
  // Map -1..+1 to PADDING..FIELD_SIZE-PADDING
  return PADDING + ((value + 1) / 2) * INNER
}

function fieldPoint(svg: SVGSVGElement, clientX: number, clientY: number) {
  const rect = svg.getBoundingClientRect()
  return {
    px: (clientX - rect.left) * (FIELD_SIZE / rect.width),
    py: (clientY - rect.top) * (FIELD_SIZE / rect.height),
  }
}

function readableEmotionInk(color: string): '#000000' | '#ffffff' {
  const match = /^#([0-9a-f]{6})$/i.exec(color)
  if (!match) return '#000000'
  const channels = [0, 2, 4].map((offset) => Number.parseInt(match[1].slice(offset, offset + 2), 16) / 255)
  const [red, green, blue] = channels.map((channel) => (
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  ))
  const background = 0.2126 * red + 0.7152 * green + 0.0722 * blue
  const blackContrast = (background + 0.05) / 0.05
  const whiteContrast = 1.05 / (background + 0.05)
  return whiteContrast > blackContrast ? '#ffffff' : '#000000'
}

function DimensionalFieldBase({ emotions, onSelect, onDeselect, selections = [], progressive = false, onPlacementChange }: VisualizationProps) {
  const { language, section } = useLanguage()
  const dimensionalT = section('dimensional')
  const isMobile = typeof window !== 'undefined' && window.matchMedia('(max-width: 639px)').matches
  const [hasInteracted, setHasInteracted] = useState(false)
  const dimEmotions = useMemo(
    () => emotions as DimensionalEmotion[],
    [emotions]
  )
  const emotionMap = useMemo(() => {
    const map: Record<string, DimensionalEmotion> = {}
    for (const e of dimEmotions) map[e.id] = e
    return map
  }, [dimEmotions])

  const selectedIds = useMemo(
    () => new Set(selections.map((s) => s.id)),
    [selections]
  )
  const showAxisLabels = progressive || !isMobile || !hasInteracted

  const markers = useMemo(() => dimEmotions.map(emotion => {
    // Separate coincident markers without changing placement or nearest-word scoring.
    const peers = dimEmotions.filter(e => e.valence === emotion.valence && e.arousal === emotion.arousal)
    const offset = (peers.indexOf(emotion) - (peers.length - 1) / 2) * 32
    return { emotion, px: toPixel(emotion.valence) + offset, py: toPixel(-emotion.arousal) }
  }), [dimEmotions])

  // Compute label y-offsets with collision avoidance
  const labelOffsets = useMemo(() => {
    const MIN_GAP = 14
    const entries = markers.map(({ emotion, px, py }) => ({
      id: emotion.id, x: px, baseY: py - (selectedIds.has(emotion.id) ? 22 : 16),
    }))
    // Sort by y then x for greedy pass
    entries.sort((a, b) => a.baseY - b.baseY || a.x - b.x)
    const adjusted = new Map<string, number>()
    const placed: { x: number; y: number }[] = []
    for (const entry of entries) {
      let labelY = entry.baseY
      for (const prev of placed) {
        if (Math.abs(prev.x - entry.x) < 40 && Math.abs(prev.y - labelY) < MIN_GAP) {
          labelY = prev.y + MIN_GAP
        }
      }
      // Clamp to viewBox bounds so labels don't overflow
      labelY = Math.max(PADDING, Math.min(labelY, FIELD_SIZE - PADDING - 5))
      adjusted.set(entry.id, labelY)
      placed.push({ x: entry.x, y: labelY })
    }
    return adjusted
  }, [markers, selectedIds])

  const svgRef = useRef<SVGSVGElement>(null)
  const [placement, setPlacement] = useDraftState('placement', null)
  useEffect(() => onPlacementChange?.(placement !== null), [onPlacementChange, placement])
  const [sliders, setSliders] = useDraftState('useSliders', false)
  const energyRef = useRef<HTMLInputElement>(null)
  const crosshair = placement ? { x: toPixel(placement.valence), y: toPixel(-placement.arousal) } : null
  const suggestions = useMemo(() => placement
    ? findNearest(placement.valence, placement.arousal, emotionMap, 3)
    : [], [placement, emotionMap])
  const suggestionTrayRef = useRef<HTMLDivElement>(null)
  const dragPlacement = useRef(false)
  const dragPointer = useRef<number | null>(null)
  const endDrag = (event: React.PointerEvent<SVGSVGElement>) => {
    if (dragPointer.current === event.pointerId) dragPointer.current = null
  }
  const suggestedIds = useMemo(() => new Set(suggestions.map((suggestion) => suggestion.id)), [suggestions])
  const visibleWithoutSelection = (id: string) => !progressive || suggestedIds.has(id)
  const dots = markers.filter(({ emotion }) => selectedIds.has(emotion.id) || visibleWithoutSelection(emotion.id))

  useEffect(() => {
    // Scrolling mid-drag changes the map coordinates under the pointer.
    if (dragPlacement.current) {
      dragPlacement.current = false
      return
    }
    if (sliders || suggestions.length === 0) return
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    suggestionTrayRef.current?.scrollIntoView?.({ block: 'nearest', behavior })
  }, [sliders, suggestions])

  const placeAt = useCallback(
    (valence: number, arousal: number) => {
      setHasInteracted(true)
      setPlacement({ valence, arousal })
    },
    [setPlacement]
  )

  const placeFromClientPoint = useCallback(
    (clientX: number, clientY: number) => {
      const svg = svgRef.current
      if (!svg) return

      const { px, py } = fieldPoint(svg, clientX, clientY)

      const valence = Math.max(-1, Math.min(1, ((px - PADDING) / INNER) * 2 - 1))
      const arousal = Math.max(-1, Math.min(1, -(((py - PADDING) / INNER) * 2 - 1)))
      placeAt(valence, arousal)
    },
    [placeAt]
  )

  const handleFieldClick = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
    placeFromClientPoint(e.clientX, e.clientY)
  }, [placeFromClientPoint])

  const handleFieldKeyDown = useCallback((event: React.KeyboardEvent<SVGSVGElement>) => {
    if (event.target !== event.currentTarget) return
    const delta = {
      ArrowLeft: { valence: -KEYBOARD_STEP, arousal: 0 },
      ArrowRight: { valence: KEYBOARD_STEP, arousal: 0 },
      ArrowUp: { valence: 0, arousal: KEYBOARD_STEP },
      ArrowDown: { valence: 0, arousal: -KEYBOARD_STEP },
    }[event.key]
    if (!delta) return

    event.preventDefault()
    const current = placement ?? { valence: 0, arousal: 0 }
    placeAt(
      Math.max(-1, Math.min(1, current.valence + delta.valence)),
      Math.max(-1, Math.min(1, current.arousal + delta.arousal)),
    )
  }, [placeAt, placement])

  function handleSuggestionClick(emotion: DimensionalEmotion) {
    setHasInteracted(true)
    if (selectedIds.has(emotion.id)) {
      if (!visibleWithoutSelection(emotion.id) &&
          svgRef.current?.querySelector(':focus')?.getAttribute('data-marker-id') === emotion.id) {
        svgRef.current.focus()
      }
      onDeselect(emotion)
    } else {
      onSelect(emotion)
    }
  }

  function handleExpandedTarget(event: React.MouseEvent<SVGCircleElement>) {
    event.stopPropagation()
    const svg = svgRef.current
    if (!svg) return
    const { px, py } = fieldPoint(svg, event.clientX, event.clientY)
    // Equal-radius targets: the nearest displayed center also covers the hit.
    // Keep the first dot on ties, independent of which circle received the click.
    let nearest = dots[0]
    let distance = Infinity
    for (const dot of dots) {
      const squared = (dot.px - px) ** 2 + (dot.py - py) ** 2
      if (squared < distance) {
        nearest = dot
        distance = squared
      }
    }
    handleSuggestionClick(nearest.emotion)
  }

  const { valence, arousal } = placement ?? { valence: 0, arousal: 0 }
  const { energyText, pleasantnessText, summary } = describePlacement({ valence, arousal }, dimensionalT)
  const position = (value: number, description: string) => dimensionalT.position
    .replace('{value}', description)
    .replace('{index}', String(Math.round((value + 1) / KEYBOARD_STEP) + 1))
    .replace('{total}', String(2 / KEYBOARD_STEP + 1))

  return (
    <div className="dimensional-field">
      <p id="dimensional-instructions" className="dimensional-instructions">
        {dimensionalT.instructions}
      </p>
      <p id="dimensional-keyboard-instructions" className="sr-only">
        {dimensionalT.keyboardInstructions}
      </p>
      <div className="dimensional-content">
        <div className="segmented placement-mode">
          <button type="button" className={!sliders ? 'is-active' : ''} aria-pressed={!sliders} onClick={() => setSliders(false)}>{dimensionalT.map}</button>
          <button type="button" className={sliders ? 'is-active' : ''} aria-pressed={sliders} onClick={() => setSliders(true)}>{dimensionalT.sliders}</button>
        </div>
        {sliders ? (
          <div className="placement-sliders">
            <label htmlFor="placement-energy">{dimensionalT.energy}</label>
            <input id="placement-energy" ref={energyRef} type="range" min={-1} max={1} step={KEYBOARD_STEP}
              value={arousal} aria-valuetext={position(arousal, energyText)}
              onChange={event => placeAt(valence, event.currentTarget.valueAsNumber)} />
            <div aria-hidden="true"><span>{dimensionalT.lessEnergy}</span><span>{dimensionalT.moreEnergy}</span></div>
            <label htmlFor="placement-pleasantness">{dimensionalT.pleasantness}</label>
            <input id="placement-pleasantness" type="range" min={-1} max={1} step={KEYBOARD_STEP}
              value={valence} aria-valuetext={position(valence, pleasantnessText)}
              onChange={event => placeAt(event.currentTarget.valueAsNumber, arousal)} />
            <div aria-hidden="true"><span>{dimensionalT.unpleasant}</span><span>{dimensionalT.pleasant}</span></div>
            {!placement && <button type="button" className="text-button" onClick={() => {
              placeAt(0, 0)
              energyRef.current?.focus()
            }}>{dimensionalT.useCenter}</button>}
          </div>
        ) : <div data-testid="dimensional-plot-container" className="dimensional-plot">
          <svg
            ref={svgRef}
            id="placement-map"
            viewBox={`0 0 ${FIELD_SIZE} ${FIELD_SIZE}`}
            className="dimensional-plot-svg"
            role="group"
            tabIndex={0}
            aria-label={dimensionalT.fieldLabel}
            aria-describedby="dimensional-instructions dimensional-keyboard-instructions"
            onClick={handleFieldClick}
            onKeyDown={handleFieldKeyDown}
            onPointerDown={(event) => {
              // Touch moves can precede a scroll cancellation. Only a tap commits.
              if (event.pointerType !== 'touch' && event.button === 0 && dragPointer.current === null) {
                dragPointer.current = event.pointerId
              }
            }}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onPointerLeave={endDrag}
            onLostPointerCapture={endDrag}
            onPointerMove={(event) => {
              if (event.buttons !== 1) return endDrag(event)
              if (dragPointer.current === event.pointerId) {
                dragPlacement.current = true
                placeFromClientPoint(event.clientX, event.clientY)
              }
            }}
            style={{ cursor: 'crosshair' }}
          >
          {/* Background grid */}
          <rect
            x={PADDING}
            y={PADDING}
            width={INNER}
            height={INNER}
            fill="var(--affect-field)"
            rx={8}
          />

          {/* Quadrant dividers */}
          <line
            x1={FIELD_SIZE / 2} y1={PADDING}
            x2={FIELD_SIZE / 2} y2={FIELD_SIZE - PADDING}
            stroke="var(--affect-grid)" strokeWidth={1}
          />
          <line
            x1={PADDING} y1={FIELD_SIZE / 2}
            x2={FIELD_SIZE - PADDING} y2={FIELD_SIZE / 2}
            stroke="var(--affect-grid)" strokeWidth={1}
          />

          {!hasInteracted && !placement && (
            <g aria-hidden="true" pointerEvents="none" data-testid="affect-placement-hint">
              <rect
                x={92}
                y={274}
                width={316}
                height={48}
                rx={24}
                fill="var(--surface-raised)"
                stroke="var(--line)"
              />
              <text
                x={FIELD_SIZE / 2}
                y={304}
                fill="var(--affect-axis)"
                fontSize={18}
                fontWeight={700}
                textAnchor="middle"
              >
                {dimensionalT.placeHint}
              </text>
            </g>
          )}

          {/* Axis labels */}
          {showAxisLabels && (
            <>
              <text x={PADDING} y={FIELD_SIZE / 2 - 8} fill="var(--affect-axis)" fontSize={18} textAnchor="start">
                {dimensionalT.unpleasant}
              </text>
              <text x={FIELD_SIZE - PADDING} y={FIELD_SIZE / 2 - 8} fill="var(--affect-axis)" fontSize={18} textAnchor="end">
                {dimensionalT.pleasant}
              </text>
              <text x={FIELD_SIZE / 2} y={PADDING - 8} fill="var(--affect-axis)" fontSize={18} textAnchor="middle">
                {dimensionalT.moreEnergy}
              </text>
              <text x={FIELD_SIZE / 2} y={FIELD_SIZE - PADDING + 22} fill="var(--affect-axis)" fontSize={18} textAnchor="middle">
                {dimensionalT.lessEnergy}
              </text>
            </>
          )}

          {/* Paint expanded targets first so they never cover a neighboring dot. */}
          {dots.map(({ emotion, px, py }) => (
            <circle key={emotion.id} aria-hidden="true" cx={px} cy={py} r={32}
              fill="transparent" cursor="pointer"
              onClick={handleExpandedTarget}
            />
          ))}
          {dots.map(({ emotion, px, py }) => {
            const isSelected = selectedIds.has(emotion.id)

            return (
              <g
                key={emotion.id}
                className="dimensional-emotion-control"
                data-marker-id={emotion.id}
                role="button"
                tabIndex={0}
                aria-label={emotion.label[language]}
                aria-pressed={isSelected}
                style={{ cursor: 'pointer' }}
                onClick={(e) => { e.stopPropagation(); handleSuggestionClick(emotion) }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    e.stopPropagation()
                    handleSuggestionClick(emotion)
                  }
                }}
              >
                <circle
                  className="dimensional-emotion-dot"
                  cx={px}
                  cy={py}
                  r={isSelected ? 14 : 11}
                  fill={emotion.color}
                  fillOpacity={isSelected ? 0.9 : 0.6}
                  stroke={isSelected ? '#fff' : 'none'}
                  strokeWidth={isSelected ? 1.5 : 0}
                />
                {!progressive && <text
                  x={px}
                  y={labelOffsets.get(emotion.id) ?? (py - (isSelected ? 22 : 16))}
                  fill="var(--affect-label)"
                  fontSize={isSelected ? 12 : 11}
                  textAnchor="middle"
                  fontWeight={isSelected ? 'bold' : 'normal'}
                  stroke="var(--affect-label-stroke)"
                  strokeWidth={isSelected ? 3 : 2}
                  paintOrder="stroke"
                >
                  {emotion.label[language]}
                </text>}
              </g>
            )
          })}

          {/* Crosshair */}
          {crosshair && (
            <g pointerEvents="none" aria-hidden="true">
              <line
                x1={crosshair.x - 8} y1={crosshair.y}
                x2={crosshair.x + 8} y2={crosshair.y}
                stroke="#818CF8" strokeWidth={1.5} strokeOpacity={0.8}
              />
              <line
                x1={crosshair.x} y1={crosshair.y - 8}
                x2={crosshair.x} y2={crosshair.y + 8}
                stroke="#818CF8" strokeWidth={1.5} strokeOpacity={0.8}
              />
              <circle
                cx={crosshair.x} cy={crosshair.y}
                r={3} fill="#818CF8" fillOpacity={0.6}
              />
            </g>
          )}
          </svg>
        </div>}

        {placement && (
          <p data-testid="affect-readout" className="affect-readout" role="status">
            {summary}
          </p>
        )}

        {suggestions.length > 0 && (
          <div
            ref={suggestionTrayRef}
            data-testid="dimensional-suggestion-tray"
            className="dimensional-suggestion-tray"
          >
            <p>{dimensionalT.nearby}</p>
            <div>
              {suggestions.map((s) => (
                <button
                  type="button"
                  key={s.id}
                  id={`dimensional-option-${s.id}`}
                  data-testid={`dimensional-suggestion-chip-${s.id}`}
                  aria-pressed={selectedIds.has(s.id)}
                  onClick={() => handleSuggestionClick(s)}
                  className="dimensional-suggestion-chip min-h-[48px]"
                  style={{ '--emotion-color': s.color, '--emotion-ink': readableEmotionInk(s.color) } as CSSProperties}
                >
                  {s.label[language]}
                </button>
              ))}
              <button
                type="button"
                aria-label={dimensionalT.clearPlacement}
                onClick={() => {
                  setPlacement(null)
                  const target = sliders ? energyRef.current : svgRef.current
                  target?.focus()
                  target?.scrollIntoView?.({ block: 'nearest' })
                }}
                className="dimensional-clear min-h-[48px]"
              >
                <X size={19} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export const DimensionalField = memo(DimensionalFieldBase)
