import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LanguageProvider } from '../context/LanguageContext'
import { PrivacyDataScreen } from '../screens/PrivacyDataScreen'

function renderPrivacy(overrides: Partial<React.ComponentProps<typeof PrivacyDataScreen>> = {}) {
  const props: React.ComponentProps<typeof PrivacyDataScreen> = {
    saveSessions: true,
    hasExerciseDraft: false,
    allowExternalAI: true,
    onBack: vi.fn(),
    onSaveSessionsChange: vi.fn(),
    onExternalAIChange: vi.fn(),
    onExport: vi.fn().mockResolvedValue({ preferencesUnavailable: false }),
    onClear: vi.fn().mockResolvedValue(undefined),
    onResetPreferences: () => true,
    ...overrides,
  }
  return { ...render(<LanguageProvider><PrivacyDataScreen {...props} /></LanguageProvider>), props }
}

describe('PrivacyDataScreen', () => {
  beforeEach(() => localStorage.clear())

  it('describes the Google handoff on the switch itself', () => {
    renderPrivacy()
    expect(screen.getByRole('switch', { name: 'Allow Google AI Mode links' }))
      .toHaveAccessibleDescription(/sends the full question shown.*Google Search/)
  })

  it('warns while preparing and cancels the pending export on exit', () => {
    const onExport = vi.fn((_signal: AbortSignal) => new Promise<{ preferencesUnavailable: boolean }>(() => {}))
    const { unmount } = renderPrivacy({ onExport })
    const trigger = screen.getByRole('button', { name: 'Export my data' })
    trigger.focus()
    fireEvent.click(trigger)
    expect(trigger).toHaveFocus()
    expect(trigger).toHaveAttribute('aria-disabled', 'true')
    expect(trigger).not.toBeDisabled()
    fireEvent.click(trigger)
    expect(onExport).toHaveBeenCalledOnce()
    expect(screen.getByText(/leaving this screen cancels/i)).toHaveAttribute('aria-live', 'polite')
    const [signal] = onExport.mock.calls[0]
    expect(signal.aborted).toBe(false)
    unmount()
    expect(signal.aborted).toBe(true)
  })

  it('explains the separate copy before exporting once', async () => {
    const { props } = renderPrivacy()
    const button = screen.getByRole('button', { name: 'Export my data' })
    expect(button).toHaveAccessibleDescription(/reflections.*exercises.*preferences.*deleting.*does not delete/i)
    expect(props.onExport).not.toHaveBeenCalled()
    await userEvent.click(button)
    expect(props.onExport).toHaveBeenCalledOnce()
    expect(button).toHaveFocus()
    expect(button).not.toHaveAttribute('aria-disabled', 'true')
  })

  it.each([false, true])('describes draft loss only for an active exercise draft (%s)', hasExerciseDraft => {
    renderPrivacy({ hasExerciseDraft })
    fireEvent.click(screen.getByRole('button', { name: 'Delete all local data' }))
    const dialog = screen.getByRole('dialog')
    if (hasExerciseDraft) expect(dialog).toHaveAccessibleDescription(/unsaved exercise draft/)
    else expect(dialog).not.toHaveAccessibleDescription(/unsaved exercise draft/)
  })

  it('keeps preference recovery across cancellation, failed export and repeated failure', async () => {
    const onResetPreferences = vi.fn().mockReturnValueOnce(false).mockReturnValueOnce(false).mockReturnValue(true)
    const { props } = renderPrivacy({ onResetPreferences, onExport: vi.fn().mockRejectedValue(new Error()) })
    const button = (name: string) => screen.getByRole('button', { name })
    fireEvent.click(button('Delete all local data'))
    fireEvent.click(button('Delete everything'))
    await screen.findByRole('alert')
    fireEvent.click(button('Delete all local data'))
    fireEvent.click(button('Cancel'))
    const retry = button('Retry preference reset')
    fireEvent.click(button('Export my data'))
    expect(retry).toBeDisabled()
    await screen.findByText(/action could not be completed/i)
    expect(retry).toBeEnabled()
    fireEvent.click(retry)
    expect(screen.getByRole('alert')).toHaveTextContent('could not verify')
    fireEvent.click(retry)
    expect(retry).not.toBeInTheDocument()
    expect(props.onClear).toHaveBeenCalledOnce()
    expect(onResetPreferences).toHaveBeenCalledTimes(3)
  })

  it('retries only preferences after confirmed journal deletion', async () => {
    const onResetPreferences = vi.fn().mockReturnValueOnce(false).mockReturnValue(true)
    const { props } = renderPrivacy({ onResetPreferences })
    fireEvent.click(screen.getByRole('button', { name: 'Delete all local data' }))
    expect(screen.getByRole('dialog')).toHaveTextContent('Google AI Mode')
    fireEvent.click(screen.getByRole('button', { name: 'Delete everything' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('could not verify')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Retry preference reset' }))
    expect(screen.getByRole('status')).toHaveTextContent('Preferences reset')
    expect(props.onClear).toHaveBeenCalledOnce()
    expect(onResetPreferences).toHaveBeenCalledTimes(2)
  })

  it('reports incomplete deletion inside the open dialog and permits retry', async () => {
    const onClear = vi.fn().mockRejectedValueOnce(new Error('partial failure')).mockResolvedValue(undefined)
    renderPrivacy({ onClear })
    fireEvent.click(screen.getByRole('button', { name: 'Delete all local data' }))
    fireEvent.click(screen.getByRole('button', { name: 'Delete everything' }))
    const dialog = screen.getByRole('dialog')
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Some data may already have been deleted')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Delete everything' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByRole('status')).toHaveTextContent('Local data was deleted')
  })

  it.each(['cancel', 'escape', 'success'])('restores a non-focused touch opener after %s', async (action) => {
    renderPrivacy()
    const trigger = screen.getByRole('button', { name: 'Delete all local data' })
    // Safari taps need not make the trigger document.activeElement.
    fireEvent.click(trigger)
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()
    if (action === 'escape') fireEvent.keyDown(document, { key: 'Escape' })
    else fireEvent.click(screen.getByRole('button', { name: action === 'cancel' ? 'Cancel' : 'Delete everything' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await waitFor(() => expect(trigger).toHaveFocus())
  })

  it('portals and focus-traps destructive confirmation, then clears all data', async () => {
    const user = userEvent.setup()
    const onClear = vi.fn().mockResolvedValue(undefined)
    renderPrivacy({ onClear })
    const trigger = screen.getByRole('button', { name: 'Delete all local data' })

    trigger.focus()
    await user.click(trigger)
    const dialog = screen.getByRole('dialog', { name: 'Delete all local data?' })
    expect(document.body).toContainElement(dialog)
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()

    await user.click(screen.getByRole('button', { name: 'Delete everything' }))
    await waitFor(() => expect(onClear).toHaveBeenCalledOnce())
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Local data was deleted')
  })

  it('closes confirmation with Escape and restores focus', async () => {
    const user = userEvent.setup()
    renderPrivacy()
    const trigger = screen.getByRole('button', { name: 'Delete all local data' })

    await user.click(trigger)
    await user.keyboard('{Escape}')

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await waitFor(() => expect(trigger).toHaveFocus())
  })

  it('reports export failures without opening a download', async () => {
    const user = userEvent.setup()
    renderPrivacy({ onExport: vi.fn().mockRejectedValue(new Error('failed')) })

    await user.click(screen.getByRole('button', { name: 'Export my data' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('The action could not be completed')
  })
})
