import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useEffect } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ArrivalScreen, chooseGuidedRoute } from '../screens/ArrivalScreen'
import { LanguageProvider } from '../context/LanguageContext'
import { storage } from '../data/storage'
import { useAppNavigation } from '../hooks/useAppNavigation'

function renderArrival(language: 'en' | 'ro' = 'en') {
  storage.set('language', language)
  const onChoose = vi.fn()
  function Guide() {
    const { destination, back, changeGuideStep, navigate } = useAppNavigation()
    useEffect(() => navigate({ name: 'arrival', guideStep: 'closed' }), [navigate])
    if (destination.name !== 'arrival') return null
    return <ArrivalScreen guideStep={destination.guideStep ?? 'body'} onGuideStepChange={changeGuideStep} onBack={back} onChoose={onChoose} />
  }
  render(
    <LanguageProvider>
      <Guide />
    </LanguageProvider>,
  )
  return { onChoose }
}

describe('chooseGuidedRoute', () => {
  it.each([
    ['clear', undefined, 'body'],
    ['not-clear', 'can-place', 'affect'],
    ['not-clear', 'need-words', 'words'],
    ['not-clear', undefined, undefined],
    [undefined, 'can-place', undefined],
    [undefined, undefined, undefined],
  ] as const)('maps %s and %s to %s', (bodySignal, placement, expected) => {
    expect(chooseGuidedRoute(bodySignal, placement)).toBe(expected)
  })
})

describe('ArrivalScreen guide', () => {
  beforeEach(() => localStorage.clear())

  it('restores a changed history destination without remounting or navigating again', () => {
    const onGuideStepChange = vi.fn()
    const onBack = vi.fn()
    const view = (guideStep: 'body' | 'placement') => (
      <LanguageProvider>
        <ArrivalScreen guideStep={guideStep} onGuideStepChange={onGuideStepChange} onBack={onBack} onChoose={vi.fn()} />
      </LanguageProvider>
    )
    const { rerender } = render(view('placement'))
    expect(screen.getByTestId('arrival-guide-placement')).toBeVisible()
    rerender(view('body'))
    expect(screen.getByTestId('arrival-guide-body')).toBeVisible()
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
    expect(onGuideStepChange).not.toHaveBeenCalled()
    expect(onBack).not.toHaveBeenCalled()
  })

  it('keeps direct routes unchanged', async () => {
    const user = userEvent.setup()
    const { onChoose } = renderArrival()

    await user.click(screen.getByRole('button', { name: /Find the words/i }))

    expect(onChoose).toHaveBeenCalledWith('words')
  })

  it('puts guided support first and the placement route before other direct methods', () => {
    renderArrival()
    const routes = screen.getByTestId('arrival-unsure').parentElement
    const routeIds = Array.from(routes?.querySelectorAll('[data-testid]') ?? [])
      .map((element) => element.getAttribute('data-testid'))

    expect(routeIds).toEqual([
      'arrival-unsure',
      'arrival-affect',
      'arrival-words',
      'arrival-body',
    ])
  })

  it('hands a clear body signal directly to Body Compass', async () => {
    const user = userEvent.setup()
    const { onChoose } = renderArrival()

    await user.click(screen.getByRole('button', { name: /Guide me/i }))
    await user.click(screen.getByRole('button', { name: /Yes, I can point to an area/i }))

    expect(onChoose).toHaveBeenCalledWith('body')
  })

  it('asks one follow-up and hands placement to the Affect Map', async () => {
    const user = userEvent.setup()
    const { onChoose } = renderArrival()

    await user.click(screen.getByRole('button', { name: /Guide me/i }))
    await user.click(screen.getByRole('button', { name: /Not clearly/i }))
    expect(screen.getByRole('heading', { name: 'Can you roughly place the feeling?' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Yes, I can place it/i }))

    expect(onChoose).toHaveBeenCalledWith('affect')
  })

  it('hands the second answer to broad Words', async () => {
    const user = userEvent.setup()
    const { onChoose } = renderArrival()

    await user.click(screen.getByRole('button', { name: /Guide me/i }))
    await user.click(screen.getByRole('button', { name: /Not clearly/i }))
    await user.click(screen.getByRole('button', { name: /I need broad words first/i }))

    expect(onChoose).toHaveBeenCalledWith('words')
  })

  it('backs up one question and returns to all routes without choosing', async () => {
    const user = userEvent.setup()
    const { onChoose } = renderArrival()

    await user.click(screen.getByRole('button', { name: /Guide me/i }))
    await user.click(screen.getByRole('button', { name: /Not clearly/i }))
    await user.click(screen.getByRole('button', { name: 'Back' }))
    expect(await screen.findByRole('heading', { name: /where you feel something in your body/i })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Show all starting points' }))

    expect(await screen.findByRole('heading', { name: 'What feels easiest to notice?' })).toBeInTheDocument()
    expect(onChoose).not.toHaveBeenCalled()
  })

  it('delegates Back on the first question to the route owner without choosing', async () => {
    const user = userEvent.setup()
    const onChoose = vi.fn()
    const onBack = vi.fn()
    const change = vi.fn()
    render(<LanguageProvider>
      <ArrivalScreen guideStep="body" onGuideStepChange={change} onBack={onBack} onChoose={onChoose} />
    </LanguageProvider>)

    await user.click(screen.getByRole('button', { name: 'Back' }))
    expect(onChoose).not.toHaveBeenCalled()
    expect(change).not.toHaveBeenCalled()
    expect(onBack).toHaveBeenCalledOnce()
  })

  it('supports Romanian copy and keyboard activation', async () => {
    const user = userEvent.setup()
    const { onChoose } = renderArrival('ro')

    await user.click(screen.getByRole('button', { name: /Ghidează-mă/i }))
    const notClear = screen.getByRole('button', { name: /Nu foarte clar/i })
    notClear.focus()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('heading', { name: 'Poți plasa aproximativ starea?' })).toBeInTheDocument()

    const words = screen.getByRole('button', { name: /Am nevoie întâi de termeni generali/i })
    words.focus()
    await user.keyboard(' ')
    expect(onChoose).toHaveBeenCalledWith('words')
  })
})
