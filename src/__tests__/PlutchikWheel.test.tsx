import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { ModelCheckInScreen } from '../screens/ModelCheckInScreen'
import { PlutchikWheel } from '../components/PlutchikWheel'
import { LanguageProvider } from '../context/LanguageContext'
import { plutchikModel } from '../models/plutchik'

const primaryEmotions = Array.from(plutchikModel.initialState.visibleEmotionIds.keys()).map(
  (id) => plutchikModel.allEmotions[id],
)

function renderWheel(selections = primaryEmotions.slice(0, 0)) {
  const onSelect = vi.fn()
  const onDeselect = vi.fn()
  render(
    <LanguageProvider>
      <PlutchikWheel
        emotions={primaryEmotions}
        selections={selections}
        onSelect={onSelect}
        onDeselect={onDeselect}
      />
    </LanguageProvider>,
  )
  return { onSelect, onDeselect }
}

describe('PlutchikWheel', () => {
  it.each([['anger', 'sadness'], ['sadness', 'anger']])('can reflect on %s and %s without inferring envy', async (first, second) => {
    const onComplete = vi.fn()
    render(<LanguageProvider>
      <ModelCheckInScreen route="plutchik" model={plutchikModel} saveSessions onBack={vi.fn()} onComplete={onComplete} />
    </LanguageProvider>)
    const option = (id: string) => screen.getByTestId('plutchik-emotion-' + id)
    fireEvent.click(await screen.findByTestId('plutchik-emotion-' + first))
    fireEvent.click(option(second))
    expect(onComplete).not.toHaveBeenCalled()
    const pair = screen.getByRole('button', { name: 'Reflect on sadness and anger' })
    fireEvent.click(pair)
    const selections = [first, second].map(id => plutchikModel.allEmotions[id])
    expect(onComplete).toHaveBeenCalledWith('plutchik', selections, selections.flatMap(s => plutchikModel.analyze([s])))
    fireEvent.click(option('anger'))
    fireEvent.click(option('fear'))
    expect(pair).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Explore envy' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Reflect on this combination' }))
    expect(onComplete).toHaveBeenLastCalledWith('plutchik', expect.anything(), [expect.objectContaining({ id: 'despair' })])
  })

  it('returns focus from each removed summary button to its unpressed wheel option', async () => {
    const { container } = render(
      <LanguageProvider>
        <ModelCheckInScreen route="plutchik" model={plutchikModel} saveSessions onBack={vi.fn()} onComplete={vi.fn()} />
      </LanguageProvider>,
    )
    const joy = await screen.findByTestId('plutchik-emotion-joy')
    const trust = screen.getByTestId('plutchik-emotion-trust')
    fireEvent.click(joy)
    fireEvent.click(trust)
    for (const option of [joy, trust]) {
      const remove = container.querySelector<HTMLButtonElement>('.selection-summary button')!
      remove.focus()
      fireEvent.click(remove)
      expect(option).toHaveFocus()
      expect(option).toHaveAttribute('aria-pressed', 'false')
      expect(screen.queryByTestId('plutchik-combination')).not.toBeInTheDocument()
    }
  })

  it('previews every interpretation and removes stale ones when the pair changes', async () => {
    render(
      <LanguageProvider>
        <ModelCheckInScreen route="plutchik" model={plutchikModel} saveSessions onBack={vi.fn()} onComplete={vi.fn()} />
      </LanguageProvider>,
    )
    fireEvent.click(await screen.findByTestId('plutchik-emotion-trust'))
    const sadness = screen.getByTestId('plutchik-emotion-sadness')
    fireEvent.click(sadness)
    const preview = () => within(screen.getByTestId('plutchik-combination'))
      .getAllByRole('listitem').map(item => item.textContent)
    expect(preview()).toEqual(['compassion', 'sentimentality'])
    fireEvent.click(sadness)
    expect(screen.queryByTestId('plutchik-combination')).not.toBeInTheDocument()
    fireEvent.click(screen.getByTestId('plutchik-emotion-joy'))
    expect(preview()).toEqual(['love'])
  })

  it('renders the eight primary emotions in a stable wheel', () => {
    renderWheel()
    expect(screen.getAllByTestId(/^plutchik-emotion-/)).toHaveLength(8)
    expect(screen.getByRole('group', { name: 'Eight starting emotions from the Plutchik model' })).toBeInTheDocument()
  })

  it('selects an available primary emotion', () => {
    const { onSelect } = renderWheel()
    fireEvent.click(screen.getByTestId('plutchik-emotion-joy'))
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'joy' }))
  })

  it('keeps selected emotions removable and gates a third choice', () => {
    const { onDeselect } = renderWheel([plutchikModel.allEmotions.joy, plutchikModel.allEmotions.trust])
    expect(screen.getByTestId('plutchik-emotion-anger')).toBeDisabled()
    expect(screen.getByTestId('plutchik-emotion-joy')).not.toBeDisabled()
    fireEvent.click(screen.getByTestId('plutchik-emotion-joy'))
    expect(onDeselect).toHaveBeenCalledWith(expect.objectContaining({ id: 'joy' }))
  })
})
