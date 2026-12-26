import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useState } from 'react'
import type { BodyStep } from '../navigation/types'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BodyCompassScreen } from '../screens/BodyCompassScreen'
import { LanguageProvider } from '../context/LanguageContext'
import type { AnalysisResult, BaseEmotion } from '../models/types'
import { somaticModel } from '../models/somatic'
import { CheckInDraftContext, createCheckInDraft } from '../features/check-in/workflow/draft'

function renderScreen(saveSessions = true) {
  const onBack = vi.fn()
  const onComplete = vi.fn<(modelId: string, selections: BaseEmotion[], results: AnalysisResult[]) => void>()
  function Flow() {
    const [step, setStep] = useState<BodyStep>('region')
    return <BodyCompassScreen model={somaticModel} saveSessions={saveSessions}
      bodyStep={step} onBodyStepChange={setStep} onComplete={onComplete}
      onBack={() => step === 'region' ? onBack() : setStep(step === 'intensity' ? 'sensation' : 'region')} />
  }
  render(
    <LanguageProvider>
      <Flow />
    </LanguageProvider>
  )
  return { onBack, onComplete }
}

async function chooseChest(user: ReturnType<typeof userEvent.setup>) {
  await screen.findByTestId('bodymap-root')
  const chest = document.querySelector('[data-region="chest"]')
  expect(chest).not.toBeNull()
  await user.click(chest!)
}

describe('BodyCompassScreen', () => {
  beforeEach(() => window.localStorage.clear())

  it('moves focus from the empty result to editing without completing', async () => {
    const user = userEvent.setup()
    const { onComplete } = renderScreen()
    await chooseChest(user)
    await user.click(screen.getByRole('button', { name: 'Pressure' }))
    await user.click(screen.getByRole('button', { name: /^Mild/ }))
    await user.click(screen.getByRole('button', { name: 'See what might fit' }))
    expect(screen.getByRole('heading', { name: 'No suggested word this time' })).toHaveFocus()
    await user.click(screen.getByRole('button', { name: 'Change the sensations' }))
    expect(screen.getByRole('button', { name: 'Edit Chest' })).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('button', { name: 'Pressure', pressed: true })).toBeVisible()
    expect(onComplete).not.toHaveBeenCalled()
  })

  it('restores List only within the same draft without treating it as a signal edit', async () => {
    const user = userEvent.setup()
    const draft = { ...createCheckInDraft(), onEdit: vi.fn() }
    const mount = () => render(
      <LanguageProvider>
        <CheckInDraftContext.Provider value={draft}>
          <BodyCompassScreen model={somaticModel} saveSessions onBodyStepChange={vi.fn()} onBack={vi.fn()} onComplete={vi.fn()} />
        </CheckInDraftContext.Provider>
      </LanguageProvider>,
    )
    const first = mount()
    await screen.findByTestId('bodymap-root')
    draft.onEdit.mockClear()
    await user.click(screen.getByRole('button', { name: 'List' }))
    expect(draft.onEdit).not.toHaveBeenCalled()
    first.unmount()
    mount()
    expect(screen.getByRole('button', { name: 'List' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('prefers the active signal when revising multiple observations', async () => {
    const user = userEvent.setup()
    renderScreen()
    const click = (name: string | RegExp) => user.click(screen.getByRole('button', { name }))
    await click('List')
    for (const [area, sensation] of [['Chest', 'Pressure'], ['Stomach / Gut', 'Numbness']]) {
      await click(area)
      await click(sensation)
      await click(/^Mild/)
    }
    await click('Edit Stomach / Gut')
    await click('Back')
    await click('See what might fit')
    expect(screen.getByRole('heading', { name: 'No suggested word this time' })).toHaveFocus()
    await click('Change the sensations')
    expect(screen.getByRole('button', { name: 'Edit Stomach / Gut' })).toHaveFocus()
  })

  it('marks the saved intensity only for the matching area and sensation', async () => {
    const user = userEvent.setup()
    renderScreen()
    const click = (name: string | RegExp) => user.click(screen.getByRole('button', { name }))
    await chooseChest(user)
    await click('Warmth')
    await click(/^Moderate/)
    await click('Edit Chest')
    await click('Warmth')
    expect(screen.getByRole('button', { name: /^Moderate/, pressed: true })).toBeVisible()
    await click('Choose another area')
    await click('List')
    await click('Stomach / Gut')
    await click('Warmth')
    expect(screen.getByRole('button', { name: /^Moderate/, pressed: false })).toBeVisible()
    await click('Choose another area')
    expect(screen.getByTestId('body-signal-chest')).toHaveTextContent('Warmth - Moderate')
  })

  it.each([true, false])('distinguishes continuing from leaving (saving: %s)', async (saving) => {
    const user = userEvent.setup()
    const { onBack, onComplete } = renderScreen(saving)
    await chooseChest(user)
    await user.click(screen.getByRole('button', { name: 'Pressure' }))
    await user.click(screen.getByRole('button', { name: /^Mild/ }))
    await user.click(screen.getByRole('button', { name: 'See what might fit' }))
    const panel = screen.getByTestId('body-no-suggestion')
    if (!saving) expect(panel).not.toHaveTextContent(/keep/i)
    await user.click(within(panel).getByRole('button', { name: saving ? 'Keep this body observation' : 'Continue without saving' }))
    expect(onComplete).toHaveBeenCalledWith('somatic', [expect.objectContaining({ id: 'chest' })], [])
    expect(onBack).not.toHaveBeenCalled()
    await user.click(within(panel).getByRole('button', { name: 'Leave without saving' }))
    expect(onBack).toHaveBeenCalledOnce()
    expect(onComplete).toHaveBeenCalledOnce()
  })

  it('collects a region, sensation, and intensity before completing', async () => {
    const user = userEvent.setup()
    const { onComplete } = renderScreen()

    await chooseChest(user)
    expect(screen.getByRole('heading', { name: 'What do you feel here?' })).toHaveFocus()
    await user.click(screen.getByRole('button', { name: /tension/i }))
    expect(screen.getByRole('heading', { name: 'How intense?' })).toHaveFocus()
    await user.click(screen.getByRole('button', { name: /moderate/i }))

    const signal = screen.getByTestId('body-signal-chest')
    expect(screen.getByRole('heading', { name: 'Where do you notice a body sensation?' })).toBeInTheDocument()
    expect(signal).toHaveTextContent('Chest')
    expect(signal).toHaveTextContent('Tension - Moderate')
    expect(signal).toHaveFocus()
    expect(screen.queryByRole('heading', { name: 'Review your body signals' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'See what might fit' }))

    expect(onComplete).toHaveBeenCalledTimes(1)
    const [modelId, selections, results] = onComplete.mock.calls[0]
    expect(modelId).toBe('somatic')
    expect(selections).toMatchObject([{ id: 'chest', selectedSensation: 'tension', selectedIntensity: 2 }])
    expect(results.some((result) => result.id === 'anxiety')).toBe(true)
  })

  it('offers front, back, and semantic list selection through one region flow', async () => {
    const user = userEvent.setup()
    renderScreen()
    await screen.findByTestId('bodymap-root')

    expect(screen.getByRole('button', { name: 'Front' })).toHaveAttribute('aria-pressed', 'true')
    expect(document.querySelector('[data-region="chest"]')).toBeInTheDocument()
    expect(document.querySelector('[data-region="upper-back"]')).not.toBeInTheDocument()

    const sideSwitcher = screen.getByRole('group', { name: 'Body side' })
    const backSide = within(sideSwitcher).getByRole('button', { name: 'Back', exact: true })
    await user.click(backSide)
    expect(backSide).toHaveAttribute('aria-pressed', 'true')
    expect(document.querySelector('[data-region="upper-back"]')).toBeInTheDocument()
    expect(document.querySelector('[data-region="chest"]')).not.toBeInTheDocument()

    await user.click(within(sideSwitcher).getByRole('button', { name: 'List' }))
    expect(screen.queryByTestId('bodymap-root')).not.toBeInTheDocument()
    const list = screen.getByRole('group', { name: 'Body areas' })
    const chest = within(list).getByRole('button', { name: 'Chest' })
    chest.focus()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('heading', { name: 'What do you feel here?' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('supports step back and abandoning a draft without leaving the route', async () => {
    const user = userEvent.setup()
    const { onBack } = renderScreen()

    await chooseChest(user)
    await user.click(screen.getByRole('button', { name: /tension/i }))
    await user.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByRole('heading', { name: 'What do you feel here?' })).toHaveFocus()

    await user.click(screen.getByRole('button', { name: 'Choose another area' }))
    expect(screen.getByRole('heading', { name: 'Where do you notice a body sensation?' })).toBeInTheDocument()
    expect(onBack).not.toHaveBeenCalled()
  })

  it('edits and removes an inline signal while keeping the region available', async () => {
    const user = userEvent.setup()
    const { onComplete } = renderScreen()

    await chooseChest(user)
    await user.click(screen.getByRole('button', { name: /tension/i }))
    await user.click(screen.getByRole('button', { name: /mild/i }))

    expect(screen.getByTestId('body-signal-chest')).toHaveFocus()

    await user.click(screen.getByRole('button', { name: 'Edit Chest' }))
    await user.click(screen.getByRole('button', { name: /warmth/i }))
    await user.click(screen.getByRole('button', { name: /strong/i }))
    const signal = screen.getByTestId('body-signal-chest')
    expect(signal).toHaveTextContent('Warmth - Strong')
    expect(signal).not.toHaveTextContent('Tension')

    await user.click(screen.getByRole('button', { name: 'See what might fit' }))
    expect(onComplete.mock.calls[0][1]).toHaveLength(1)

    onComplete.mockClear()
    await user.click(screen.getByRole('button', { name: 'Edit Chest' }))
    await user.click(screen.getByRole('button', { name: 'Choose another area' }))
    await user.click(within(screen.getByTestId('body-signal-chest')).getByRole('button', { name: 'Remove Chest' }))
    expect(screen.getByRole('heading', { name: 'Where do you notice a body sensation?' })).toBeInTheDocument()
    expect(screen.queryByTestId('body-signal-chest')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'List' }))
    expect(within(screen.getByRole('group', { name: 'Body areas' })).getByRole('button', { name: 'Chest' })).toBeInTheDocument()
  })
})
