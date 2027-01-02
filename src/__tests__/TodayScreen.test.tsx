import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LanguageProvider } from '../context/LanguageContext'
import { storage } from '../data/storage'
import { QuickPicker, TodayScreen } from '../screens/TodayScreen'
import { sessionHistory } from '../data/session-repo'
import { quickEmotions } from '../models/catalog/quick'
import { ACCEPTANCE_HOOKS } from '../../scripts/acceptance/selectors.mjs'

vi.mock('../data/session-repo', () => ({ sessionHistory: { check: vi.fn().mockResolvedValue(true) } }))

function renderToday(language: 'en' | 'ro' = 'en', sessions: React.ComponentProps<typeof TodayScreen>['sessions'] = [], saveSessions = true) {
  storage.set('language', language)
  const onPlaceFeeling = vi.fn()
  const onHelpChoose = vi.fn()
  const onQuickComplete = vi.fn()
  render(
    <LanguageProvider>
      <TodayScreen
        sessions={sessions}
        sessionsLoading={false}
        sessionsError={false}
        saveSessions={saveSessions}
        onPlaceFeeling={onPlaceFeeling}
        onHelpChoose={onHelpChoose}
        onQuickComplete={onQuickComplete}
        onOpenJournal={vi.fn()}
      />
    </LanguageProvider>,
  )
  return { onPlaceFeeling, onHelpChoose, onQuickComplete }
}

describe('TodayScreen quick commitment', () => {
  it('labels revision choices with the revision heading, not the Today alternative', () => {
    render(<LanguageProvider>
      <h1 id="screen-title">Revise my selection</h1>
      <QuickPicker saveSessions={false} revision onQuickComplete={vi.fn()} />
    </LanguageProvider>)
    expect(screen.getByRole('region', { name: 'Revise my selection' })).toBeVisible()
    expect(screen.getAllByRole('heading')).toHaveLength(1)
  })

  it.each([['en', 'Or choose a word'], ['ro', 'Sau alege un cuvânt']] as const)('presents six direct choices in %s', (language, name) => {
    renderToday(language)
    const choices = screen.getByRole('region', { name })
    expect(within(choices).getAllByRole('button')).toHaveLength(6)
    expect(screen.queryByTestId('quick-continue')).not.toBeInTheDocument()
  })

  it('keeps a pending private start when a new choice beats the Settings return check', async () => {
    let release!: (ok: boolean) => void
    vi.mocked(sessionHistory.check).mockReturnValueOnce(new Promise(resolve => { release = resolve }))
    const user = userEvent.setup()
    const onQuickComplete = vi.fn()
    const quickDraftRef = { current: {
      emotion: quickEmotions.find(item => item.id === 'joy')!, startedPrivate: true, revision: null,
    } }
    render(<LanguageProvider><QuickPicker quickDraftRef={quickDraftRef} saveSessions onQuickComplete={onQuickComplete} /></LanguageProvider>)
    expect(screen.queryByTestId('quick-continue')).toBeNull()
    await user.click(screen.getByTestId('quick-feeling-anxiety'))
    await act(async () => release(true))
    await user.click(screen.getByTestId('quick-continue'))
    expect(onQuickComplete).toHaveBeenCalledWith(expect.objectContaining({ id: 'anxiety' }), expect.anything(), true)
  })

  beforeEach(() => localStorage.clear())

  it('selects first and commits only through the explicit continue action', async () => {
    const user = userEvent.setup()
    const { onQuickComplete } = renderToday()
    expect(screen.getByText('Reflections are saved only on this device.')).toBeVisible()
    const anxiety = screen.getByTestId('quick-feeling-anxiety')

    await user.click(anxiety)
    expect(anxiety).toHaveAttribute('aria-pressed', 'true')
    expect(onQuickComplete).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Continue with anxiety' }))
    expect(onQuickComplete).toHaveBeenCalledOnce()
    expect(onQuickComplete).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'anxiety' }),
      expect.objectContaining({ id: 'anxiety' }),
      false,
    )
  })

  it.each([
    ['en', 'Just this time, without saving'],
    ['ro', 'Doar acum, fără salvare'],
  ] as const)('offers a private quick reflection only after selection (%s)', async (language, name) => {
    const user = userEvent.setup()
    const { onQuickComplete } = renderToday(language)
    const privateAction = () => screen.queryByRole('button', { name })
    expect(privateAction()).not.toBeInTheDocument()
    const joy = screen.getByTestId('quick-feeling-joy')
    await user.click(joy)
    expect(privateAction()).toBeVisible()
    await user.click(joy)
    expect(privateAction()).not.toBeInTheDocument()
    await user.click(screen.getByTestId('quick-feeling-anxiety'))
    await user.click(joy)
    expect(onQuickComplete).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name }))
    expect(onQuickComplete).toHaveBeenCalledOnce()
    expect(onQuickComplete).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'joy' }),
      expect.objectContaining({ id: 'joy' }),
      true,
    )
  })

  it('does not duplicate the private action when automatic saving is off', async () => {
    const user = userEvent.setup()
    const { onQuickComplete } = renderToday('en', [], false)
    await user.click(screen.getByTestId('quick-feeling-joy'))
    expect(screen.queryByRole('button', { name: /without saving/i })).not.toBeInTheDocument()
    await user.click(screen.getByTestId('quick-continue'))
    expect(onQuickComplete).toHaveBeenCalledWith(expect.anything(), expect.anything(), true)
  })

  it('never backfills a quick choice across an unseen off-on cycle', async () => {
    const user = userEvent.setup()
    const { onQuickComplete } = renderToday()
    await user.click(screen.getByTestId('quick-feeling-joy'))
    storage.set('saveSessions', 'false')
    storage.set('saveSessions', 'true')
    await user.click(screen.getByTestId('quick-continue'))
    expect(onQuickComplete).toHaveBeenCalledWith(expect.anything(), expect.anything(), true)
  })

  it('keeps the first private choice across changes until the selection is cleared', async () => {
    const user = userEvent.setup()
    const { onQuickComplete } = renderToday()
    storage.set('saveSessions', 'false')
    await user.click(screen.getByTestId('quick-feeling-anxiety'))
    storage.set('saveSessions', 'true')
    await user.click(screen.getByTestId('quick-feeling-joy'))
    expect(screen.getByText('This reflection will not be kept.')).toBeVisible()
    expect(screen.queryByRole('button', { name: /without saving/i })).not.toBeInTheDocument()
    await user.click(screen.getByTestId('quick-continue'))
    expect(onQuickComplete).toHaveBeenLastCalledWith(expect.anything(), expect.anything(), true)
    await user.click(screen.getByTestId('quick-feeling-joy'))
    expect(screen.getByText('Reflections are saved only on this device.')).toBeVisible()
  })

  it('reveals the commitment action after selection without moving focus or submitting', async () => {
    const user = userEvent.setup()
    const scrollIntoView = vi.fn()
    const originalScrollIntoView = Element.prototype.scrollIntoView
    Element.prototype.scrollIntoView = scrollIntoView

    try {
      const { onQuickComplete } = renderToday()
      const anxiety = screen.getByTestId('quick-feeling-anxiety')

      await user.click(anxiety)

      const commitment = screen.getByRole('button', { name: 'Continue with anxiety' })
      await waitFor(() => {
        expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' })
      })
      expect(anxiety).toHaveFocus()
      expect(commitment).not.toHaveFocus()
      expect(onQuickComplete).not.toHaveBeenCalled()
    } finally {
      Element.prototype.scrollIntoView = originalScrollIntoView
    }
  })

  it('allows correction before commitment and normalizes visible casing', async () => {
    const user = userEvent.setup()
    renderToday()

    expect(screen.getByTestId('quick-feeling-numb')).toHaveTextContent('numb')
    await user.click(screen.getByTestId('quick-feeling-anxiety'))
    await user.click(screen.getByTestId('quick-feeling-joy'))

    expect(screen.getByTestId('quick-feeling-anxiety')).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByTestId('quick-feeling-joy')).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Continue with joy' })).toBeVisible()
  })

  it('provides the same explicit commitment in Romanian', async () => {
    const user = userEvent.setup()
    renderToday('ro')

    await user.click(screen.getByTestId('quick-feeling-anxiety'))
    expect(screen.getByRole('button', { name: 'Continuă cu anxietate' })).toBeVisible()
  })

  it('starts placement directly and keeps route guidance separate', async () => {
    const user = userEvent.setup()
    const { onPlaceFeeling, onHelpChoose } = renderToday()

    const place = screen.getByRole('button', { name: 'Place the feeling' })
    const help = screen.getByRole('button', { name: 'Help me choose' })
    expect(screen.getByTestId(ACCEPTANCE_HOOKS.todayGuidedEntry)).toBe(help)
    expect(place.compareDocumentPosition(help) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()

    await user.click(place)
    expect(onPlaceFeeling).toHaveBeenCalledOnce()
    expect(onHelpChoose).not.toHaveBeenCalled()

    await user.click(help)
    expect(onHelpChoose).toHaveBeenCalledOnce()
  })

  it('exposes the direct and guided actions in Romanian', () => {
    renderToday('ro')

    expect(screen.getByRole('button', { name: 'Plasează starea' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Ajută-mă să aleg' })).toBeVisible()
  })

  it.each([true, false])('keeps earlier rejected choices distinct with saving=%s', async saveSessions => {
    renderToday('en', [{
      id: 'rejected',
      timestamp: 1,
      modelId: 'quick-check-in',
      entryRoute: 'quick',
      selections: [],
      results: [{ id: 'anxiety', label: { en: 'anxiety', ro: 'anxietate' }, color: '#000' }],
      crisisTier: 'none',
      reflectionAnswer: 'no',
    }], saveSessions)

    expect(screen.getByText(saveSessions ? 'Reflections are saved only on this device.' : 'Automatic saving is off.')).toBeVisible()
    const recent = document.querySelector('.recent-thread')!
    const user = userEvent.setup()
    const toggle = within(recent).getByRole('button', { name: 'Show latest reflection', expanded: false })
    expect(recent.querySelector('.recent-thread-main')).toBeNull()
    await user.click(toggle)
    expect(await within(recent).findByText('Initial choice: anxiety')).toBeInTheDocument()
    expect(within(recent).queryByText('anxiety', { exact: true })).not.toBeInTheDocument()
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await user.keyboard('{Enter}')
    expect(toggle).toHaveFocus()
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(recent).not.toHaveTextContent('anxiety')
  })
})
