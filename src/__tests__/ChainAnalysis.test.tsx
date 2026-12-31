import { describe, expect, it, vi } from 'vitest'
import { useState } from 'react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ChainAnalysis } from '../components/ChainAnalysis'
import { LanguageProvider } from '../context/LanguageContext'
import { useChainDraft } from '../hooks/useChainDraft'
import type { ChainAnalysisEntry } from '../data/types'

type TestProps = Omit<React.ComponentProps<typeof ChainAnalysis>, 'draft' | 'onSelect' | 'verified' | 'selectedId' | 'onViewChange'> & { onSave: (entry: ChainAnalysisEntry) => Promise<void> }
function ChainHarness({ onSave, ...props }: TestProps) {
  const draft = useChainDraft(onSave)
  const [id, setId] = useState<string>()
  const [view, setView] = useState(props.view)
  return <LanguageProvider><ChainAnalysis {...props} draft={draft} selectedId={id} verified onSelect={setId}
    view={view} onViewChange={setView}
    onClose={id ? () => setId(undefined) : props.onClose} /></LanguageProvider>
}

function renderChain(overrides: Partial<TestProps> = {}) {
  const defaults: TestProps = {
    isOpen: true,
    onClose: vi.fn(),
    entries: [],
    loading: false,
    onSave: vi.fn().mockResolvedValue(undefined),
    onClearAll: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  }

  return {
    ...render(<ChainHarness {...defaults} />),
    props: defaults,
  }
}

describe('ChainAnalysis', () => {
  it('withdraws confirmation only when readable history excludes the saved ID', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn<(entry: ChainAnalysisEntry) => Promise<void>>().mockResolvedValue(undefined)
    const { props, rerender } = renderChain({ onSave, loading: true })
    await user.type(screen.getByLabelText('What happened?'), 'New')
    await user.click(screen.getByRole('button', { name: 'Save reflection' }))
    const saved = screen.getByRole('heading', { name: 'Saved' })
    expect(saved).toHaveFocus()
    const entry = onSave.mock.calls[0][0]
    const other = { ...entry, id: 'other' }
    rerender(<ChainHarness {...props} loading={false} historyError />)
    expect(saved).toBeVisible()
    rerender(<ChainHarness {...props} loading={false} entries={[other, entry]} />)
    rerender(<ChainHarness {...props} loading={false} entries={[entry]} />)
    expect(saved).toBeVisible()
    rerender(<ChainHarness {...props} loading={false} entries={[other]} />)
    expect(saved).not.toBeInTheDocument()
    expect(screen.getByLabelText('What happened?')).toHaveValue('')
    expect(document.getElementById('screen-title')).toHaveFocus()
    rerender(<ChainHarness {...props} loading={false} entries={[entry]} />)
    expect(screen.queryByRole('heading', { name: 'Saved' })).not.toBeInTheDocument()
  })

  it('respects focus moved outside the withdrawn confirmation', async () => {
    const user = userEvent.setup()
    const { props, rerender } = renderChain({ loading: true })
    await user.type(screen.getByLabelText('What happened?'), 'New')
    await user.click(screen.getByRole('button', { name: 'Save reflection' }))
    const back = screen.getByRole('button', { name: 'Back' })
    back.focus()
    rerender(<ChainHarness {...props} loading={false} />)
    expect(screen.getByLabelText('What happened?')).toHaveValue('')
    expect(back).toHaveFocus()
  })

  it('returns focus to the empty history after clearing a later page', async () => {
    const user = userEvent.setup()
    const entries: ChainAnalysisEntry[] = Array.from({ length: 21 }, (_, index) => ({
      id: `entry-${index}`, timestamp: 1000 - index, version: 2,
      situation: `Moment ${index}`, noticed: '', response: '', outcome: '',
    }))
    const { rerender, props } = renderChain({ entries, view: 'entries' })
    await user.click(screen.getAllByRole('button', { name: 'Last page' })[0])
    await user.click(screen.getByRole('button', { name: 'Delete journal exercises' }))
    await user.click(screen.getByRole('button', { name: 'Delete exercises', exact: true }))
    rerender(<ChainHarness {...props} entries={[]} />)
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Recent reflections' })).toHaveFocus())
    expect(screen.queryByRole('spinbutton')).not.toBeInTheDocument()
  })

  it('pages saved exercises while retaining the draft and selected record', async () => {
    const user = userEvent.setup()
    const entries: ChainAnalysisEntry[] = Array.from({ length: 41 }, (_, index) => ({
      id: `entry-${index}`, timestamp: 1000 - index, version: 2,
      situation: `Moment ${index}`, noticed: '', response: '', outcome: '',
    }))
    renderChain({ entries })
    await user.type(screen.getByLabelText('What happened?'), 'Keep this draft')
    expect(document.querySelectorAll('.guided-recent-list button')).toHaveLength(20)
    await user.click(screen.getAllByRole('button', { name: 'Last page' })[1])
    expect(screen.getByText('Entries 41–41 of 41')).toHaveFocus()
    await user.click(screen.getByRole('button', { name: /^Read exercise 41\b/ }))
    expect(screen.getByTestId('chain-entry-detail')).toHaveTextContent('Moment 40')
    await user.click(screen.getByRole('button', { name: 'Back', exact: true }))
    expect(document.querySelectorAll('.guided-recent-list button')).toHaveLength(1)
    expect(screen.getByRole('button', { name: /^Read exercise 41\b/ })).toHaveFocus()
    expect(screen.getByLabelText('What happened?')).toHaveValue('Keep this draft')
    expect(screen.getByText('Entries 41–41 of 41')).toBeInTheDocument()
  })

  it('does not reformat saved history while typing an unrelated draft', async () => {
    const legacyFormat = vi.spyOn(Date.prototype, 'toLocaleString')
    const formatterRead = vi.spyOn(Intl.DateTimeFormat.prototype, 'format', 'get')
    try {
      renderChain({ entries: [{ id: 'old', timestamp: 1, version: 2,
        situation: 'Saved moment', noticed: '', response: '', outcome: '' }] })
      legacyFormat.mockClear()
      formatterRead.mockClear()
      await userEvent.setup().type(screen.getByLabelText('What happened?'), 'abc')
      expect(screen.getByLabelText('What happened?')).toHaveValue('abc')
      expect(screen.getByRole('button', { name: /^Read exercise 1\b/ })).toBeInTheDocument()
      expect(legacyFormat).not.toHaveBeenCalled()
      expect(formatterRead).not.toHaveBeenCalled()
    } finally { legacyFormat.mockRestore(); formatterRead.mockRestore() }
  })
  it('requires confirmation to discard a draft, without deleting saved entries', async () => {
    const user = userEvent.setup()
    const { props } = renderChain()
    await user.type(screen.getByLabelText('What happened?'), 'Keep until confirmed')
    await user.click(screen.getByRole('button', { name: 'Discard draft' }))
    const dialog = screen.getByRole('dialog', { name: 'Discard this draft?' })
    expect(dialog).not.toHaveAccessibleDescription(/will stay in the form/i)
    expect(dialog.parentElement?.parentElement).toBe(document.body)
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.getByLabelText('What happened?')).toHaveValue('Keep until confirmed')
    await user.click(screen.getByRole('button', { name: 'Discard draft' }))
    await user.click(screen.getByRole('dialog').querySelector('button.danger-button')!)
    expect(screen.getByLabelText('What happened?')).toHaveValue('')
    expect(props.onClearAll).not.toHaveBeenCalled()
  })

  it('describes the two alternatives and the two optional details', () => {
    renderChain()
    for (const name of ['What happened?', 'What did you notice?']) {
      const field = screen.getByRole('textbox', { name })
      expect(field).not.toBeRequired()
      expect(field).toHaveAccessibleDescription('Write what happened, what you noticed, or both.')
    }
    for (const name of ['What did you do?', 'What followed, or what might help next?']) {
      const field = screen.getByRole('textbox', { name })
      expect(field).not.toBeRequired()
      expect(field).toHaveAccessibleDescription('Optional')
    }
  })

  it('accepts a trimmed observation without a situation; rejects optional-only and whitespace submissions', async () => {
    const user = userEvent.setup()
    const { props } = renderChain({ loading: true })
    const situation = screen.getByLabelText('What happened?')
    const noticed = screen.getByLabelText('What did you notice?')
    const save = screen.getByRole('button', { name: 'Save reflection' })
    await user.click(situation)
    await user.tab()
    expect(screen.queryByRole('alert')).toBeNull()
    await user.type(noticed, '   ')
    expect(screen.queryByRole('alert')).toBeNull()
    await user.tab()
    const error = screen.getByRole('alert')
    expect(noticed).toHaveAccessibleDescription(error.textContent!)
    expect(noticed).toHaveAttribute('aria-invalid', 'true')
    await user.type(screen.getByLabelText('What did you do?'), 'Pause')
    expect(save).toBeDisabled()
    fireEvent.submit(save.closest('form')!)
    expect(props.onSave).not.toHaveBeenCalled()
    await user.type(noticed, 'Warmth  ')
    expect(screen.queryByRole('alert')).toBeNull()
    expect(noticed).not.toHaveAttribute('aria-invalid', 'true')
    expect(save).toBeEnabled()
    await user.click(save)
    expect(props.onSave).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      version: 2, situation: '', noticed: 'Warmth', response: 'Pause', outcome: '',
    }))
  })

  it('explains why an optional detail alone cannot save without marking it invalid', async () => {
    const user = userEvent.setup()
    renderChain()
    const response = screen.getByLabelText('What did you do?')
    await user.type(response, 'Paused')
    await user.tab()
    const error = screen.getByRole('alert')
    expect(error.closest('label')).toBeNull()
    for (const field of screen.getAllByRole('textbox').slice(0, 2)) {
      expect(field).toHaveAccessibleDescription(error.textContent!)
      expect(field).not.toHaveAttribute('aria-required', 'true')
    }
    expect(response).not.toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('button', { name: 'Save reflection' })).toHaveAccessibleDescription(
      expect.stringContaining(error.textContent!))
    await user.type(screen.getByLabelText('What happened?'), '  ')
    expect(error).toBeVisible()
    await user.type(screen.getByLabelText('What happened?'), 'Meeting')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it.each([false, true])('restores the draft and only lost focus after failure (moved: %s)', async moved => {
    let reject!: (error: Error) => void
    const onSave = vi.fn(() => new Promise<void>((_, fail) => { reject = fail }))
    const user = userEvent.setup()
    renderChain({ onSave })
    await user.type(screen.getByLabelText('What happened?'), 'Snapshot')
    const save = screen.getByRole('button', { name: 'Save reflection' })
    const back = screen.getByRole('button', { name: 'Back' })
    await user.click(save)
    expect(screen.getAllByRole('textbox').every((input) => (input as HTMLTextAreaElement).disabled)).toBe(true)
    // jsdom keeps focus on disabled controls, unlike Chromium.
    back.focus()
    if (!moved) back.blur()
    expect(moved ? back : document.body).toHaveFocus()
    await act(async () => reject(new Error('retry later')))
    expect(moved ? back : save).toHaveFocus()
    expect(screen.getByLabelText('What happened?')).toBeEnabled()
    expect(screen.getByLabelText('What happened?')).toHaveValue('Snapshot')
  })

  it('announces a delayed failure in the list without moving focus or revealing text', async () => {
    const user = userEvent.setup()
    let reject!: (error: Error) => void
    renderChain({
      entries: [{ id: 'old', timestamp: 1, version: 2, situation: 'Old', noticed: '', response: '', outcome: '' }],
      onSave: () => new Promise<void>((_, fail) => { reject = fail }),
    })
    await user.type(screen.getByLabelText('What happened?'), 'Private draft')
    await user.click(screen.getByRole('button', { name: 'Save reflection' }))
    await user.click(screen.getByRole('button', { name: 'Read saved reflections' }))
    const resume = screen.getByRole('button', { name: 'Continue this draft' })
    resume.focus()
    await act(async () => reject(new Error('abort')))
    expect(screen.getByRole('alert')).toHaveTextContent('This reflection could not be saved')
    expect(resume).toHaveFocus()
    expect(document.body).not.toHaveTextContent('Private draft')
    await user.click(resume)
    expect(screen.getByLabelText('What happened?')).toHaveValue('Private draft')
    expect(screen.getAllByRole('alert')).toHaveLength(1)
  })

  it('preserves the current draft when visiting saved reflections', async () => {
    const user = userEvent.setup()
    renderChain({ entries: [{ id: 'old', timestamp: 1, version: 2, situation: 'Old entry', noticed: '', response: '', outcome: '' }] })
    await user.type(screen.getByLabelText('What happened?'), 'Unfinished thought')
    await user.type(screen.getByLabelText('What did you notice?'), 'Tension')
    await user.click(screen.getByRole('button', { name: 'Read saved reflections' }))
    await user.click(screen.getByRole('button', { name: /Write a new reflection|Continue this draft/ }))
    expect(screen.getByLabelText('What happened?')).toHaveValue('Unfinished thought')
    expect(screen.getByLabelText('What did you notice?')).toHaveValue('Tension')
  })

  it('saves a situation without an observation', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn().mockResolvedValue(undefined)
    const { props, rerender } = renderChain({ onSave, loading: true })

    expect(screen.getAllByRole('textbox')).toHaveLength(4)
    expect(screen.getByLabelText('What happened?')).not.toBeRequired()
    expect(screen.getByLabelText('What did you notice?')).not.toBeRequired()
    expect(screen.getByLabelText('What did you do?')).not.toBeRequired()
    expect(screen.getByLabelText('What followed, or what might help next?')).not.toBeRequired()
    const save = screen.getByRole('button', { name: 'Save reflection' })
    expect(save).toBeDisabled()
    expect(save).toHaveAccessibleDescription(/this exercise.*this device.*automatic saving is off/i)

    await user.type(screen.getByLabelText('What happened?'), 'I received difficult feedback.')
    await user.click(screen.getByRole('button', { name: 'Save reflection' }))

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1))
    rerender(<ChainHarness {...props} loading={false} entries={[onSave.mock.calls[0][0]]} />)
    const saved = screen.getByRole('heading', { name: 'Saved' })
    expect(saved).toHaveFocus()
    expect(saved.closest('[aria-live]')).toBeNull()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Done' })).toHaveFocus()
    expect(onSave.mock.calls[0][0]).toMatchObject({
      version: 2,
      situation: 'I received difficult feedback.',
      noticed: '',
      response: '',
      outcome: '',
    })
  })

  it('saves all optional parts when provided', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn().mockResolvedValue(undefined)
    renderChain({ onSave })

    await user.type(screen.getByLabelText('What happened?'), 'A meeting changed suddenly.')
    await user.type(screen.getByLabelText('What did you notice?'), 'Tension, worry, and an urge to leave.')
    await user.type(screen.getByLabelText('What did you do?'), 'I asked for five minutes.')
    await user.type(screen.getByLabelText('What followed, or what might help next?'), 'A short pause helped.')
    await user.click(screen.getByRole('button', { name: 'Save reflection' }))

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1))
    expect(onSave.mock.calls[0][0]).toMatchObject({
      situation: 'A meeting changed suddenly.',
      noticed: 'Tension, worry, and an urge to leave.',
      response: 'I asked for five minutes.',
      outcome: 'A short pause helped.',
    })
  })

  it('keeps legacy seven-field records readable without rewriting them', async () => {
    const legacyEntry = {
      id: 'legacy-1',
      timestamp: Date.now(),
      triggeringEvent: 'message',
      vulnerabilityFactors: 'little sleep',
      promptingEvent: 'feedback',
      emotion: 'anxiety',
      urge: 'avoid',
      action: 'paused',
      consequence: 'felt steadier',
    }
    renderChain({ entries: [legacyEntry] })

    expect(screen.queryByText('anxiety')).not.toBeInTheDocument()
    expect(screen.queryByText('felt steadier')).not.toBeInTheDocument()
    await userEvent.setup().click(screen.getByRole('button', { name: /^Read exercise 1\b/ }))
    for (const text of ['message', 'little sleep', 'feedback', 'anxiety', 'avoid', 'paused', 'felt steadier']) {
      expect(screen.getByText(text, { exact: true })).toBeInTheDocument()
    }
    expect(legacyEntry).not.toHaveProperty('version')
  })

  it('keeps an individual exercise open when deletion fails and never falls back to bulk deletion', async () => {
    const onDelete = vi.fn().mockRejectedValue(new Error('disk unavailable'))
    const onClearAll = vi.fn()
    renderChain({ view: 'entries', onDelete, onClearAll, entries: [{
      id: 'one', timestamp: Date.now(), version: 2,
      situation: 'A distinct moment', noticed: 'Tension', response: 'Paused', outcome: 'More time',
    }] })
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /^Read exercise 1\b/ }))
    await user.click(screen.getByRole('button', { name: 'Delete this exercise', exact: true }))
    await user.click(screen.getByRole('dialog').querySelector('button.danger-button')!)
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(onDelete).toHaveBeenCalledWith('one')
    expect(onClearAll).not.toHaveBeenCalled()
    expect(screen.getByText('Tension')).toBeInTheDocument()
  })

  it('keeps entered text out of the list and its accessible names', () => {
    renderChain({ entries: [{
      id: 'current-1',
      timestamp: Date.now(),
      version: 2,
      situation: 'A plan changed.',
      noticed: 'I felt tense.',
      response: '',
      outcome: 'A pause might help.',
    }] })

    const row = screen.getByRole('button', { name: /^Read exercise 1\b/ })
    expect(row).not.toHaveTextContent(/plan changed|pause might help|felt tense/)
    expect(row).not.toHaveAccessibleName(/plan changed|pause might help|felt tense/)
  })

  it('guards an already open collection confirmation while saving', async () => {
    const user = userEvent.setup()
    let finish!: () => void
    const { props } = renderChain({
      entries: [{ id: 'old', version: 2, timestamp: 1, situation: 'Old', noticed: '', response: '', outcome: '' }],
      onSave: () => new Promise<void>(resolve => { finish = resolve }),
    })
    const field = screen.getByLabelText('What happened?')
    await user.type(field, 'Pending')
    await user.click(screen.getByRole('button', { name: 'Delete journal exercises' }))
    const confirm = screen.getByRole('button', { name: 'Delete exercises' })
    const cancel = screen.getByRole('button', { name: 'Cancel' })
    act(() => field.closest('form')!.requestSubmit())
    expect(confirm).toBeDisabled()
    expect(cancel).toHaveFocus()
    confirm.click()
    expect(props.onClearAll).not.toHaveBeenCalled()
    await act(async () => { finish() })
    expect(cancel).toHaveFocus()
    expect(confirm).toBeEnabled()
    await user.click(cancel)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Delete journal exercises' })).toHaveFocus())
  })

  it('confirms deletion, restores focus on cancel, and clears only after confirmation', async () => {
    const user = userEvent.setup()
    const onClearAll = vi.fn().mockResolvedValue(undefined)
    renderChain({
      entries: [{
        id: 'current-1',
        timestamp: Date.now(),
        version: 2,
        situation: 'A plan changed.',
        noticed: '',
        response: '',
        outcome: '',
      }],
      onClearAll,
    })

    const trigger = screen.getByRole('button', { name: 'Delete journal exercises' })
    await user.click(trigger)
    const dialog = screen.getByRole('dialog', { name: 'Delete journal exercises?' })
    expect(dialog).not.toHaveAccessibleDescription(/unsaved text/i)
    expect(dialog.parentElement?.parentElement).toBe(document.body)
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()
    expect(onClearAll).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(trigger).toHaveFocus())
    await user.click(trigger)
    await user.click(screen.getByRole('button', { name: 'Delete exercises' }))
    await waitFor(() => expect(onClearAll).toHaveBeenCalledTimes(1))
  })

  it('explains draft retention and preserves text when deletion fails', async () => {
    const user = userEvent.setup()
    const onClearAll = vi.fn().mockRejectedValue(new Error('write failed'))
    renderChain({
      entries: [{
        id: 'current-1',
        timestamp: Date.now(),
        version: 2,
        situation: 'A plan changed.',
        noticed: '',
        response: '',
        outcome: '',
      }],
      onClearAll,
    })

    const field = screen.getByLabelText('What did you notice?')
    await user.type(field, 'Unfinished')
    await user.click(screen.getByRole('button', { name: 'Delete journal exercises' }))
    expect(screen.getByRole('dialog')).toHaveAccessibleDescription(/Your unsaved text will stay in the form\./)
    await user.click(screen.getByRole('button', { name: 'Delete exercises' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The journal exercises could not be deleted. Your saved emotion reflections were not changed.',
    )
    expect(field).toHaveValue('Unfinished')
    expect(screen.getByRole('dialog', { name: 'Delete journal exercises?' })).toBeInTheDocument()
    expect(document.querySelectorAll('.guided-recent-list button')).toHaveLength(1)
  })

  it('shows an inline alert when saving fails and preserves entered text', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn().mockRejectedValue(new Error('local write failed'))
    renderChain({ onSave })

    await user.type(screen.getByLabelText('What happened?'), 'A difficult moment.')
    await user.click(screen.getByRole('button', { name: 'Save reflection' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('This reflection could not be saved on this device.')
    expect(screen.queryByText('local write failed')).not.toBeInTheDocument()
    expect(screen.getByLabelText('What happened?')).toHaveValue('A difficult moment.')
  })

  it('renders nothing when closed and hides recent entries when empty', () => {
    const { rerender } = renderChain({ entries: [] })
    expect(screen.queryByText('Recent reflections')).not.toBeInTheDocument()

    rerender(<ChainHarness isOpen={false} onClose={vi.fn()} entries={[]} loading={false} onSave={vi.fn()} onClearAll={vi.fn()} />)
    expect(screen.queryByTestId('chain-screen')).not.toBeInTheDocument()
  })
})
