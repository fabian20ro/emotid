import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { DimensionalField } from '../components/DimensionalField'
import { ModelCheckInScreen } from '../screens/ModelCheckInScreen'
import { dimensionalModel } from '../models/dimensional'
import { describePlacement } from '../models/dimensional/placement'
import en from '../i18n/en.json'
import { LanguageProvider } from '../context/LanguageContext'
import type { DimensionalEmotion } from '../models/dimensional/types'

const mockEmotions: DimensionalEmotion[] = [
  {
    id: 'happy',
    label: { ro: 'fericit', en: 'happy' },
    color: '#FFEB3B',
    valence: 0.7,
    arousal: 0.4,
    quadrant: 'pleasant-intense',
  },
  {
    id: 'sad',
    label: { ro: 'trist', en: 'sad' },
    color: '#5C6BC0',
    valence: -0.6,
    arousal: -0.4,
    quadrant: 'unpleasant-calm',
  },
  {
    id: 'angry',
    label: { ro: 'furios', en: 'angry' },
    color: '#F44336',
    valence: -0.7,
    arousal: 0.8,
    quadrant: 'unpleasant-intense',
  },
]

function renderField(overrides: Partial<React.ComponentProps<typeof DimensionalField>> = {}) {
  const defaults: React.ComponentProps<typeof DimensionalField> = {
    emotions: mockEmotions,
    onSelect: vi.fn(),
    onDeselect: vi.fn(),
    ...overrides,
  }
  return {
    ...render(
      <LanguageProvider>
        <DimensionalField {...defaults} />
      </LanguageProvider>
    ),
    onSelect: defaults.onSelect as ReturnType<typeof vi.fn>,
    onDeselect: defaults.onDeselect as ReturnType<typeof vi.fn>,
  }
}

function setMobileMatchMedia(matches: boolean) {
  const original = window.matchMedia
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: matches && query.includes('max-width: 639px'),
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  })

  return () => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: original,
    })
  }
}

describe('DimensionalField', () => {
  it('keeps the map stationary across suggestion refreshes until pointer release', () => {
    const renderMap = () => (
      <LanguageProvider>
        <DimensionalField emotions={[...mockEmotions]} onSelect={vi.fn()} onDeselect={vi.fn()} />
      </LanguageProvider>
    )
    const { rerender } = render(renderMap())
    const map = screen.getByRole('group', { name: 'Energy and pleasantness map' })
    const point = { pointerId: 7, pointerType: 'mouse', button: 0, buttons: 1, clientX: 120, clientY: 165 }
    fireEvent.pointerDown(map, point)
    fireEvent.pointerMove(map, point)
    const tray = screen.getByTestId('dimensional-suggestion-tray')
    tray.scrollIntoView = vi.fn()
    rerender(renderMap())
    expect(tray.scrollIntoView).not.toHaveBeenCalled()
    fireEvent.pointerUp(map, point)
    fireEvent.click(map, point)
    expect(tray.scrollIntoView).toHaveBeenCalledOnce()
  })

  it.each(['pointerUp', 'pointerCancel', 'lostPointerCapture', 'pointerLeave'] as const)(
    'accepts only the pointer pressed inside the map until %s', end => {
      renderField({ progressive: true })
      const map = screen.getByRole('group', { name: 'Energy and pleasantness map' })
      const point = { pointerId: 7, pointerType: 'mouse', button: 0, buttons: 1, clientX: 120, clientY: 165 }
      const readout = () => screen.queryByTestId('affect-readout')
      fireEvent.pointerMove(map, point)
      expect(readout()).toBeNull()
      fireEvent.pointerDown(map, point)
      fireEvent.pointerMove(map, { ...point, pointerId: 8 })
      expect(readout()).toBeNull()
      fireEvent[end](map, point)
      fireEvent.pointerMove(map, point)
      expect(readout()).toBeNull()
      fireEvent.pointerDown(map, point)
      fireEvent.pointerCancel(map, { ...point, pointerId: 8 })
      fireEvent.pointerMove(map, point)
      expect(readout()).toBeVisible()
    },
  )

  it('ignores touch movement before cancellation but accepts a confirmed tap', () => {
    renderField({ progressive: true })
    const map = screen.getByRole('group', { name: 'Energy and pleasantness map' })
    fireEvent.pointerMove(map, { pointerType: 'touch', buttons: 1, clientX: 120, clientY: 165 })
    fireEvent.pointerCancel(map, { pointerType: 'touch' })
    expect(screen.queryByTestId('affect-readout')).toBeNull()
    fireEvent.click(map, { clientX: 120, clientY: 165 })
    expect(screen.getByTestId('affect-readout')).toBeVisible()
  })

  it.each(['Enter', ' ', 'click'])('hands focus to the map only when %s removes the marker', key => {
    const { onDeselect } = renderField({ progressive: true, selections: [mockEmotions[0]] })
    const map = screen.getByRole('group', { name: 'Energy and pleasantness map' })
    const marker = screen.getByRole('button', { name: 'happy' })
    const activate = () => key === 'click' ? fireEvent.click(marker) : fireEvent.keyDown(marker, { key })
    marker.focus()
    activate()
    expect(onDeselect).toHaveBeenCalledOnce()
    expect(map).toHaveFocus()
    fireEvent.keyDown(map, { key: 'ArrowRight' })
    marker.focus()
    activate()
    expect(marker).toHaveFocus()
  })

  it('does not steal focus from another marker on a synthesized click', () => {
    const { onDeselect } = renderField({ progressive: true, selections: mockEmotions })
    const other = screen.getByRole('button', { name: 'sad' })
    other.focus()
    fireEvent.click(screen.getByRole('button', { name: 'happy' }))
    expect(onDeselect).toHaveBeenCalledOnce()
    expect(other).toHaveFocus()
  })

  it('offers approximation and a word-free path before placing a point', async () => {
    render(
      <LanguageProvider>
        <ModelCheckInScreen route="affect" model={dimensionalModel} saveSessions onBack={vi.fn()} onComplete={vi.fn()} />
      </LanguageProvider>,
    )
    expect(await screen.findByRole('button', { name: 'Sliders' })).toBeVisible()
    expect(screen.getByText('An estimate is enough. Words are optional.')).toBeVisible()
    expect(screen.queryByText('Affect Map')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Keep just the observation' })).toBeNull()
  })

  it.each([1, 3])('clears %i words without submitting the placement', async count => {
    const onComplete = vi.fn()
    render(
      <LanguageProvider>
        <ModelCheckInScreen route="affect" model={dimensionalModel} saveSessions onBack={vi.fn()} onComplete={onComplete} />
      </LanguageProvider>,
    )
    fireEvent.click(await screen.findByRole('button', { name: 'Sliders' }))
    fireEvent.click(screen.getByRole('button', { name: 'Use the midpoint' }))
    const clear = () => screen.queryByRole('button', { name: 'Clear selected words' })
    expect(clear()).toBeNull()
    const chips = screen.getAllByTestId(/^dimensional-suggestion-chip-/).slice(0, count)
    expect(chips).toHaveLength(count)
    chips.forEach(chip => fireEvent.click(chip))
    expect(clear()).not.toBeNull()
    clear()!.focus()
    fireEvent.click(clear()!)
    expect(onComplete).not.toHaveBeenCalled()
    expect(clear()).toBeNull()
    for (const chip of chips) expect(chip).toHaveAttribute('aria-pressed', 'false')
    const observe = screen.getByRole('button', { name: 'Keep just the observation' })
    expect(observe).toHaveFocus()
    fireEvent.click(observe)
    expect(onComplete).toHaveBeenCalledWith(dimensionalModel.id, [], [])
  })

  it.each([true, false])('explains word-only journal capture only with a point and saving enabled (%s)', async saveSessions => {
    render(
      <LanguageProvider>
        <ModelCheckInScreen route="affect" model={dimensionalModel} saveSessions={saveSessions} onBack={vi.fn()} onComplete={vi.fn()} />
      </LanguageProvider>,
    )
    const hint = 'The journal keeps the words, not the point on the map.'
    fireEvent.click(await screen.findByRole('button', { name: 'Sliders' }))
    fireEvent.click(screen.getByRole('button', { name: 'Use the midpoint' }))
    expect(screen.queryByText(hint)).toBeNull()
    const chip = screen.getAllByTestId(/^dimensional-suggestion-chip-/)[0]
    fireEvent.click(chip)
    const action = screen.getByRole('button', { name: 'Reflect on these words' })
    expect(action).toHaveAccessibleDescription(saveSessions ? hint : '')
    fireEvent.click(chip)
    expect(screen.queryByText(hint)).toBeNull()
    fireEvent.click(chip)
    fireEvent.click(screen.getByRole('button', { name: 'Clear placement' }))
    expect(screen.queryByText(hint)).toBeNull()
    expect(action).not.toHaveAttribute('aria-describedby')
    expect(screen.queryByRole('button', { name: 'Clear selected words' })).toBeNull()
  })

  it.each(['suggestion', 'slider', 'map'])('returns focus to the %s when removing a summary word', async target => {
    const { container } = render(
      <LanguageProvider>
        <ModelCheckInScreen route="affect" model={dimensionalModel} saveSessions onBack={vi.fn()} onComplete={vi.fn()} />
      </LanguageProvider>,
    )
    fireEvent.click(await screen.findByRole('button', { name: 'Sliders' }))
    fireEvent.click(screen.getByRole('button', { name: 'Use the midpoint' }))
    const chip = screen.getAllByTestId(/^dimensional-suggestion-chip-/)[0]
    fireEvent.click(chip)
    if (target !== 'suggestion') fireEvent.click(screen.getByRole('button', { name: 'Clear placement' }))
    if (target === 'map') fireEvent.click(screen.getByRole('button', { name: 'Map' }))
    const remove = container.querySelector<HTMLButtonElement>('.selection-summary button')!
    remove.focus()
    fireEvent.click(remove)
    expect(remove).not.toBeInTheDocument()
    if (target === 'map') expect(screen.getByRole('group', { name: 'Energy and pleasantness map' })).toHaveFocus()
    else if (target === 'slider') expect(screen.getByRole('slider', { name: 'Energy' })).toHaveFocus()
    else {
      expect(chip).toHaveFocus()
      expect(chip).toHaveAttribute('aria-pressed', 'false')
    }
  })

  it('renders an SVG with the field', () => {
    renderField()
    const svg = document.querySelector('svg')
    expect(svg).toBeInTheDocument()
  })

  it('renders axis labels', () => {
    renderField()
    expect(screen.getByText('Pleasant')).toBeInTheDocument()
    expect(screen.getByText('Unpleasant')).toBeInTheDocument()
    expect(screen.getByText('More energy')).toBeInTheDocument()
    expect(screen.getByText('Less energy')).toBeInTheDocument()
    expect(screen.getByTestId('affect-placement-hint')).toHaveTextContent(
      'Tap anywhere to place the feeling',
    )
  })

  it('keeps axis labels visible after interacting with the field', () => {
    renderField()
    const svg = document.querySelector('svg') as SVGSVGElement

    vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue({
      x: 0,
      y: 0,
      width: 300,
      height: 300,
      top: 0,
      left: 0,
      right: 300,
      bottom: 300,
      toJSON: () => ({}),
    } as DOMRect)

    fireEvent.click(svg, { clientX: 120, clientY: 200 })
    expect(screen.getByText('Pleasant')).toBeInTheDocument()
    expect(screen.getByText('Unpleasant')).toBeInTheDocument()
    expect(screen.getByText('More energy')).toBeInTheDocument()
    expect(screen.getByText('Less energy')).toBeInTheDocument()
  })

  it('hides axis labels on mobile after the first interaction', () => {
    const restoreMatchMedia = setMobileMatchMedia(true)
    try {
      renderField()
      const svg = document.querySelector('svg') as SVGSVGElement

      expect(screen.getByText('Pleasant')).toBeInTheDocument()
      expect(screen.getByText('Unpleasant')).toBeInTheDocument()

      vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue({
        x: 0,
        y: 0,
        width: 300,
        height: 300,
        top: 0,
        left: 0,
        right: 300,
        bottom: 300,
        toJSON: () => ({}),
      } as DOMRect)

      fireEvent.click(svg, { clientX: 120, clientY: 200 })

      expect(screen.queryByText('Pleasant')).not.toBeInTheDocument()
      expect(screen.queryByText('Unpleasant')).not.toBeInTheDocument()
      expect(screen.queryByText('More energy')).not.toBeInTheDocument()
      expect(screen.queryByText('Less energy')).not.toBeInTheDocument()
    } finally {
      restoreMatchMedia()
    }
  })

  it('renders emotion labels as text', () => {
    renderField()
    expect(screen.getByText('happy')).toBeInTheDocument()
    expect(screen.getByText('sad')).toBeInTheDocument()
    expect(screen.getByText('angry')).toBeInTheDocument()
  })

  it('renders circles for each emotion', () => {
    renderField()
    const circles = document.querySelectorAll('circle')
    // 3 emotions × 2 circles each (invisible hit area + visible dot)
    expect(circles.length).toBe(6)
  })

  it('emotion dots have ARIA attributes for accessibility', () => {
    renderField()
    const buttons = document.querySelectorAll('g[role="button"]')
    expect(buttons.length).toBe(3)
    for (const btn of buttons) {
      expect(btn).toHaveAttribute('tabindex', '0')
      expect(btn).toHaveAttribute('aria-label')
      expect(btn).toHaveAttribute('aria-pressed', 'false')
    }
  })

  it('renders suggestions below the plot after field click', () => {
    renderField()
    const plotContainer = screen.getByTestId('dimensional-plot-container')
    const svg = document.querySelector('svg') as SVGSVGElement
    expect(plotContainer).toBeInTheDocument()

    vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue({
      x: 0,
      y: 0,
      width: 300,
      height: 300,
      top: 0,
      left: 0,
      right: 300,
      bottom: 300,
      toJSON: () => ({}),
    } as DOMRect)

    fireEvent.click(svg, { clientX: 150, clientY: 240 })
    expect(screen.queryByTestId('affect-placement-hint')).not.toBeInTheDocument()
    const tray = screen.getByTestId('dimensional-suggestion-tray')
    expect(tray).toBeInTheDocument()
    expect(tray.className).not.toContain('absolute')
  })

  it('shares placement and suggestions across sliders and map without choosing a word', () => {
    const { onSelect } = renderField({ progressive: true })
    const button = (name: string) => screen.getByRole('button', { name })
    expect(screen.queryByRole('slider')).toBeNull()
    fireEvent.click(button('Sliders'))
    expect(screen.queryByRole('status')).toBeNull()
    expect(screen.queryByTestId('dimensional-suggestion-tray')).toBeNull()
    const energy = screen.getByRole('slider', { name: 'Energy' })
    const pleasantness = screen.getByRole('slider', { name: 'Pleasantness' })
    fireEvent.change(energy, { target: { value: '0.2' } })
    fireEvent.change(pleasantness, { target: { value: '-0.2' } })
    expect(screen.getByRole('status')).toHaveTextContent('more energy, more unpleasant')
    const suggestions = screen.getByTestId('dimensional-suggestion-tray').textContent
    fireEvent.click(button('Map'))
    expect(screen.getByTestId('dimensional-suggestion-tray')).toHaveTextContent(suggestions!)
    fireEvent.keyDown(screen.getByRole('group', { name: 'Energy and pleasantness map' }), { key: 'ArrowRight' })
    fireEvent.click(button('Sliders'))
    expect(screen.getByRole('slider', { name: 'Energy' })).toHaveValue('0.2')
    expect(screen.getByRole('slider', { name: 'Pleasantness' })).toHaveValue('0')
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('returns focus to the map after clearing a placement', () => {
    renderField({ progressive: true })
    const field = screen.getByRole('group', { name: 'Energy and pleasantness map' })
    fireEvent.keyDown(field, { key: 'ArrowUp' })
    const clear = screen.getByRole('button', { name: 'Clear placement' })
    clear.focus()
    fireEvent.click(clear)
    expect(field).toHaveFocus()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it.each(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'])('ignores %s on a map marker', key => {
    const { onSelect } = renderField({ progressive: true })
    const field = screen.getByRole('group', { name: 'Energy and pleasantness map' })
    fireEvent.keyDown(field, { key: 'ArrowUp' })
    const marker = field.querySelector('g[role="button"]')!
    fireEvent.keyDown(marker, { key })
    fireEvent.click(screen.getByRole('button', { name: 'Sliders' }))
    expect(screen.getByRole('slider', { name: 'Energy' })).toHaveValue('0.2')
    expect(screen.getByRole('slider', { name: 'Pleasantness' })).toHaveValue('0')
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('places the state with arrow keys and exposes a live readout', () => {
    renderField({ progressive: true })
    const field = screen.getByRole('group', { name: 'Energy and pleasantness map' })

    expect(field).toHaveAttribute('tabindex', '0')
    expect(field).toHaveAttribute(
      'aria-describedby',
      'dimensional-instructions dimensional-keyboard-instructions',
    )

    fireEvent.keyDown(field, { key: 'ArrowLeft' })
    fireEvent.keyDown(field, { key: 'ArrowUp' })

    expect(screen.getByRole('status')).toHaveTextContent('more energy, more unpleasant')
    expect(screen.getByTestId('dimensional-suggestion-tray')).toBeInTheDocument()
    expect(document.querySelectorAll('g[role="button"]')).toHaveLength(3)
  })

  it('describes the center without forcing either axis into a direction', () => {
    renderField({ progressive: true })
    const svg = document.querySelector('svg') as SVGSVGElement
    vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue({
      x: 0, y: 0, width: 300, height: 300,
      top: 0, left: 0, right: 300, bottom: 300,
      toJSON: () => ({}),
    } as DOMRect)

    fireEvent.click(svg, { clientX: 150, clientY: 150 })

    expect(screen.getByRole('status')).toHaveTextContent(
      'mid-range energy, neither pleasant nor unpleasant',
    )
  })

  it.each([
    [-1, 'lowest energy on the scale, most unpleasant'],
    [-0.999, 'less energy, more unpleasant'],
    [-0.2, 'less energy, more unpleasant'],
    [-0.1, 'mid-range energy, neither pleasant nor unpleasant'],
    [0.1, 'mid-range energy, neither pleasant nor unpleasant'],
    [0.2, 'more energy, more pleasant'],
    [0.999, 'more energy, more pleasant'],
    [1, 'highest energy on the scale, most pleasant'],
  ] as const)('uses endpoint wording only at the actual limit (%s)', (value, summary) => {
    expect(describePlacement({ valence: value, arousal: value }, en.dimensional).summary).toBe(summary)
  })

  it('ignores unrelated keys and clamps keyboard placement to the field', () => {
    renderField()
    const field = screen.getByRole('group', { name: 'Energy and pleasantness map' })

    fireEvent.keyDown(field, { key: 'Enter' })
    expect(screen.queryByTestId('dimensional-suggestion-tray')).not.toBeInTheDocument()

    for (let index = 0; index < 8; index++) {
      fireEvent.keyDown(field, { key: 'ArrowRight' })
      fireEvent.keyDown(field, { key: 'ArrowDown' })
    }

    expect(screen.getByRole('status')).toHaveTextContent('lowest energy on the scale, most pleasant')
    const crosshair = document.querySelector('[data-testid="dimensional-plot-container"] circle[r="3"]')
    expect(crosshair).toHaveAttribute('cx', '470')
    expect(crosshair).toHaveAttribute('cy', '470')
  })

  it('does not smooth-scroll suggestions when reduced motion is requested', () => {
    const originalMatchMedia = window.matchMedia
    const originalScrollIntoView = Element.prototype.scrollIntoView
    const scrollIntoView = vi.fn()
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: (query: string) => ({
        matches: query === '(prefers-reduced-motion: reduce)',
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }),
    })
    Element.prototype.scrollIntoView = scrollIntoView

    try {
      renderField()
      fireEvent.keyDown(screen.getByRole('group', { name: 'Energy and pleasantness map' }), {
        key: 'ArrowRight',
      })
      expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', behavior: 'auto' })
    } finally {
      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        value: originalMatchMedia,
      })
      Element.prototype.scrollIntoView = originalScrollIntoView
    }
  })

  it('reveals nearby emotion pins after placement in progressive mode', () => {
    renderField({ progressive: true })
    const svg = document.querySelector('svg') as SVGSVGElement
    expect(document.querySelectorAll('g[role="button"]')).toHaveLength(0)

    vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue({
      x: 0, y: 0, width: 300, height: 300,
      top: 0, left: 0, right: 300, bottom: 300,
      toJSON: () => ({}),
    } as DOMRect)

    fireEvent.click(svg, { clientX: 120, clientY: 220 })
    expect(document.querySelectorAll('g[role="button"]')).toHaveLength(3)
  })

  it('uses 48px touch targets for suggestion chips', () => {
    renderField()
    const svg = document.querySelector('svg') as SVGSVGElement
    vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue({
      x: 0,
      y: 0,
      width: 300,
      height: 300,
      top: 0,
      left: 0,
      right: 300,
      bottom: 300,
      toJSON: () => ({}),
    } as DOMRect)

    fireEvent.click(svg, { clientX: 120, clientY: 220 })
    const tray = screen.getByTestId('dimensional-suggestion-tray')
    const chipButtons = tray.querySelectorAll('button')
    expect(chipButtons.length).toBeGreaterThan(0)
    for (const chip of chipButtons) {
      expect(chip.className).toContain('min-h-[48px]')
    }
  })

  it.each([[117, 'happy'], [118, 'happy'], [119, 'sad']] as const)(
    'uses displayed centers for overlapping targets at client x=%i, breaking ties in map order', (clientX, id) => {
      // Coincident model coordinates render at x=234 and 266, even when scaled.
      const emotions = mockEmotions.slice(0, 2).map(e => ({ ...e, valence: 0, arousal: 0 }))
      const { onSelect } = renderField({ emotions })
      const svg = document.querySelector('svg')!
      vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue(new DOMRect(18, 30, 200, 200))
      const target = svg.querySelectorAll('circle[fill="transparent"]')[1]
      fireEvent.click(target, { clientX, clientY: 130 })
      expect(onSelect).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id }))
    },
  )

  it('selects an unselected emotion dot via onSelect', () => {
    const { onSelect, onDeselect } = renderField()
    const buttons = document.querySelectorAll('g[role="button"]')
    // Click the first button (happy)
    fireEvent.click(buttons[0])
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'happy' }))
    expect(onDeselect).not.toHaveBeenCalled()
  })

  it.each([['Enter', false], [' ', false], ['Enter', true], [' ', true]] as const)(
    'toggles a dot once with %s (selected=%s) without bubbling', (key, selected) => {
      const onSelect = vi.fn()
      const onDeselect = vi.fn()
      const parentKey = vi.fn()
      render(<LanguageProvider><div onKeyDown={parentKey}>
        <DimensionalField emotions={mockEmotions} selections={selected ? [mockEmotions[0]] : []} onSelect={onSelect} onDeselect={onDeselect} />
      </div></LanguageProvider>)
      const dot = document.querySelector('g[role="button"]')!
      expect(fireEvent.keyDown(dot, { key })).toBe(false)
      expect(selected ? onDeselect : onSelect).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id: 'happy' }))
      expect(selected ? onSelect : onDeselect).not.toHaveBeenCalled()
      expect(parentKey).not.toHaveBeenCalled()
    },
  )

  it('chooses a contrast-safe foreground for selected suggestion colors', () => {
    renderField({ selections: [mockEmotions[1]] })
    const svg = document.querySelector('svg') as SVGSVGElement
    vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue({
      x: 0, y: 0, width: 300, height: 300,
      top: 0, left: 0, right: 300, bottom: 300,
      toJSON: () => ({}),
    } as DOMRect)

    fireEvent.click(svg, { clientX: 71, clientY: 203 })

    expect(screen.getByTestId('dimensional-suggestion-chip-sad').style.getPropertyValue('--emotion-ink'))
      .toBe('#ffffff')
  })

  it('deselected a selected emotion dot via onDeselect', () => {
    const mockOnSelect = vi.fn()
    const mockOnDeselect = vi.fn()

    renderField({
      emotions: mockEmotions,
      onSelect: mockOnSelect,
      onDeselect: mockOnDeselect,
      selections: [{ id: 'happy', label: { ro: 'fericit', en: 'happy' }, color: '#FFEB3B', valence: 0.7 }],
    })

    const buttons = Array.from(document.querySelectorAll('g[role="button"]'))
    expect(buttons.length).toBeGreaterThan(0)

    // Verify the pre-selected dot renders with aria-pressed=true — confirms selections prop flows through.
    expect(buttons[0]).toHaveAttribute('aria-pressed', 'true')

    // Click the happy button — it should deselect since already selected.
    fireEvent.click(buttons[0])
    expect(mockOnDeselect).toHaveBeenCalledWith(expect.objectContaining({ id: 'happy' }))
    expect(mockOnSelect).not.toHaveBeenCalled()
  })

  it('maps left-side click to unpleasant emotion suggestions', () => {
    renderField()
    const svg = document.querySelector('svg') as SVGSVGElement

    vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue({
      x: 0,
      y: 0,
      width: 300,
      height: 300,
      top: 0,
      left: 0,
      right: 300,
      bottom: 300,
      toJSON: () => ({}),
    } as DOMRect)

    // Click in left-upper area → high arousal, low valence ≈ "angry" quadrant.
    fireEvent.click(svg, { clientX: 120, clientY: 50 })
    const tray = screen.getByTestId('dimensional-suggestion-tray')
    expect(tray).toBeInTheDocument()

    // The suggestion tray should include the angry emotion for this coordinate.
    const chipTexts = Array.from(tray.querySelectorAll('button')).map((b) => b.textContent)
    expect(chipTexts.some((t) => t?.includes('angry'))).toBe(true)
  })

  it('calls onSelect when clicking a suggestion chip', () => {
    const mockOnSelect = vi.fn()
    renderField({ onSelect: mockOnSelect })
    const svg = document.querySelector('svg') as SVGSVGElement

    vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue({
      x: 0,
      y: 0,
      width: 300,
      height: 300,
      top: 0,
      left: 0,
      right: 300,
      bottom: 300,
      toJSON: () => ({}),
    } as DOMRect)

    // Click in lower-left area → low valence, high arousal ≈ "sad" direction.
    fireEvent.click(svg, { clientX: 150, clientY: 240 })
    const tray = screen.getByTestId('dimensional-suggestion-tray')
    expect(tray).toBeInTheDocument()

    // Find and click the "sad" suggestion chip via stable data-testid selector.
    const sadChip = screen.getByTestId('dimensional-suggestion-chip-sad') as HTMLButtonElement
    expect(sadChip).toBeInTheDocument()
    fireEvent.click(sadChip)

    expect(mockOnSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'sad' }))
    expect(screen.getByTestId('dimensional-suggestion-tray')).toBeInTheDocument()
  })
})
