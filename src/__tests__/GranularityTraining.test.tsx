import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { GranularityTraining } from '../components/GranularityTraining'
import { LanguageProvider } from '../context/LanguageContext'
import en from '../i18n/en.json'
import ro from '../i18n/ro.json'
import practiceContrasts from '../i18n/practice-contrasts.json'
import { GRANULARITY_SETS } from '../data/granularity-triads'
import { sessionHistory } from '../data/session-repo'

function renderTraining(props: Partial<React.ComponentProps<typeof GranularityTraining>> = {}) {
  const defaults: React.ComponentProps<typeof GranularityTraining> = {
    draftRef: { current: null },
    onClose: vi.fn(),
    ...props,
  }

  return {
    ...render(
      <LanguageProvider>
        <GranularityTraining {...defaults} />
      </LanguageProvider>,
    ),
    props: defaults,
  }
}

describe('GranularityTraining', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    localStorage.removeItem('emot-id-language')
  })

  it('discards an unverified draft before revealing answers', async () => {
    let release!: (ok: boolean) => void
    vi.spyOn(sessionHistory, 'check').mockReturnValueOnce(new Promise(resolve => { release = resolve }))
    const draftRef = { current: { stepIndex: 1, answers: ['anxiety', 'annoyance'], completed: false } }
    renderTraining({ draftRef })
    expect(screen.queryByRole('progressbar')).toBeNull()
    release(false)
    expect(await screen.findByRole('progressbar')).toHaveAttribute('value', '1')
    expect(screen.queryByRole('button', { pressed: true })).toBeNull()
    expect(draftRef.current).toBeNull()
  })

  it('resumes the edited step and later answers across a language change', async () => {
    vi.spyOn(sessionHistory, 'check').mockResolvedValueOnce(true)
    const user = userEvent.setup()
    const draftRef = { current: null }
    const { unmount } = renderTraining({ draftRef })
    const click = (name: string) => user.click(screen.getByRole('button', { name, exact: true }))
    await click('anxiety')
    await click(en.granularity.continue)
    await click(en.granularity.none)
    await click(en.granularity.continue)
    await click(en.granularity.notSure)
    await click(en.granularity.previous)
    await click('annoyance')
    unmount()
    localStorage.setItem('emot-id-language', 'ro')
    renderTraining({ draftRef })
    await waitFor(() => expect(screen.getByRole('progressbar')).toHaveAttribute('value', '2'))
    expect(screen.getByRole('button', { pressed: true })).toHaveTextContent('iritare')
    await click(ro.granularity.continue)
    expect(screen.getByRole('button', { pressed: true })).toHaveTextContent(ro.granularity.notSure)
    await click(ro.navigation.back)
    expect(draftRef.current).toBeNull()
  })

  it('replaces one answer without losing later choices or advancing twice', async () => {
    const user = userEvent.setup()
    const { props } = renderTraining()
    const click = (name: string) => user.click(screen.getByRole('button', { name, exact: true }))
    const expectStep = (step: number, answer: string) => {
      expect(screen.getByRole('progressbar')).toHaveAttribute('value', String(step))
      expect(screen.getByRole('button', { pressed: true })).toHaveAccessibleName(answer)
    }
    const previous = 'Previous step'
    const t = en.granularity
    expect(screen.queryByRole('button', { name: previous })).toBeNull()
    for (const answer of ['anxiety', t.none, t.notSure]) {
      await click(answer)
      await click(t.continue)
    }
    await click(previous)
    expectStep(3, t.notSure)
    await click(previous)
    expectStep(2, t.none)
    await click('annoyance')
    await click(previous)
    expectStep(1, 'anxiety')
    await click(t.continue)
    expectStep(2, 'annoyance')
    await click(t.continue)
    expectStep(3, t.notSure)
    await click(t.continue)
    expect(screen.getByRole('button', { name: t.continue })).toBeDisabled()
    await click('guilt')
    await click(t.continue)
    await click('interest')
    await click(previous)
    expectStep(4, 'guilt')
    await click(t.continue)
    expectStep(5, 'interest')
    expect(props.onClose).not.toHaveBeenCalled()
    await click(t.finish)
    expect(screen.getByRole('heading', { name: t.completedTitle })).toBeVisible()
    await click(t.restart)
    for (let step = 1; step <= 5; step++) {
      expect(screen.queryByRole('button', { pressed: true })).toBeNull()
      if (step < 5) {
        await click(t.none)
        await click(t.continue)
      }
    }
  })

  it('hands focus to each prompt, completion and restart rather than the removed Continue action', async () => {
    const user = userEvent.setup()
    renderTraining()
    for (let step = 0; step < 5; step += 1) {
      await waitFor(() => expect(screen.getByRole('heading', { name: en.granularity.prompt })).toHaveFocus())
      await user.click(screen.getByRole('button', { name: en.granularity.notSure }))
      await user.tab()
      if (step > 0) {
        expect(screen.getByRole('button', { name: en.granularity.previous })).toHaveFocus()
        await user.tab()
      }
      expect(screen.getByRole('button', { name: step === 4 ? 'Finish practice' : 'Continue' })).toHaveFocus()
      await user.keyboard('{Enter}')
      const name = step === 4 ? en.granularity.completedTitle : en.granularity.prompt
      await waitFor(() => expect(screen.getByRole('heading', { name })).toHaveFocus())
    }
    await user.tab()
    expect(screen.getByRole('button', { name: en.granularity.restart })).toHaveFocus()
    await user.keyboard('{Enter}')
    await waitFor(() => expect(screen.getByRole('heading', { name: en.granularity.prompt })).toHaveFocus())
  })
  for (const [language, copy] of [['en', en], ['ro', ro]] as const) {
    it(`keeps practice contrasts out of startup translations (${language})`, () => {
      expect(copy.granularity).not.toHaveProperty('contrasts')
    })

    it(`distinguishes no match, uncertainty and a word in one live region (${language})`, async () => {
      localStorage.setItem('emot-id-language', language)
      renderTraining()
      const user = userEvent.setup()
      const button = (name: string) => screen.getByRole('button', { name })
      const none = button(language === 'en' ? 'None of these' : 'Niciunul dintre acestea')
      const status = screen.getByRole('status')
      expect(status).toBeEmptyDOMElement()
      await user.click(none)
      expect(status).toHaveTextContent(language === 'en' ? 'None of these words fit.' : 'Niciun cuvânt nu se potrivește.')
      expect(button(copy.granularity.continue)).toBeEnabled()
      await user.click(button(copy.granularity.notSure))
      expect(none).toHaveAttribute('aria-pressed', 'false')
      expect(status).toHaveTextContent(copy.granularity.feedbackNotSure)
      const word = screen.getAllByRole('button', { pressed: false })[0]
      await user.click(word)
      expect(screen.getByRole('status')).toBe(status)
      expect(status.textContent).toBe(language === 'en'
        ? `You chose ${word.textContent}. You can choose another word.`
        : `Ai ales ${word.textContent}. Poți alege alt cuvânt.`)
      expect(screen.getByRole('button', { pressed: true })).toBe(word)
    })

    it(`offers a collapsed comparison and example before each choice (${language})`, async () => {
      localStorage.setItem('emot-id-language', language)
      const user = userEvent.setup()
      renderTraining()
      const contrasts = practiceContrasts[language]
      expect(Object.keys(contrasts).sort()).toEqual(GRANULARITY_SETS.map(set => set.id).sort())
      for (const [index, { id }] of GRANULARITY_SETS.entries()) {
        const contrast = contrasts[id as keyof typeof contrasts]
        const summary = screen.getByText(language === 'en' ? 'Differences and example' : 'Diferențe și exemplu')
        expect(screen.getByText(contrast.meaning)).not.toBeVisible()
        expect(screen.getByText(contrast.example)).not.toBeVisible()
        await user.click(summary)
        expect(screen.getByText(contrast.meaning)).toBeVisible()
        expect(screen.getByText(contrast.example)).toBeVisible()
        expect(screen.queryByRole('button', { pressed: true })).toBeNull()
        await user.click(screen.getByRole('button', { name: copy.granularity.notSure }))
        const finish = language === 'en' ? 'Finish practice' : 'Încheie exercițiul'
        await user.click(screen.getByRole('button', { name: index === GRANULARITY_SETS.length - 1 ? finish : copy.granularity.continue }))
      }
      expect(screen.getByText(copy.granularity.completedTitle)).toBeInTheDocument()
    })
  }
  it('renders step progress and keeps continue disabled until a response is selected', () => {
    renderTraining()

    expect(screen.getByText('Step 1 of 5')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAccessibleName('Step 1 of 5')
    expect(screen.getByRole('heading', { name: en.granularity.prompt })).toHaveAccessibleDescription('Step 1 of 5')
    expect(screen.getByRole('button', { name: 'Continue' })).toBeDisabled()
  })

  it('shows normalized lowercase options in practice mode', () => {
    renderTraining()

    expect(screen.getByRole('button', { name: 'anxiety' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'apprehension' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'fear' })).toBeInTheDocument()
  })

  it('shows immediate feedback after selecting an emotion option', async () => {
    const user = userEvent.setup()
    renderTraining()

    await user.click(screen.getByRole('button', { name: 'anxiety' }))

    expect(screen.getByText(/You chose anxiety/i)).toBeInTheDocument()
    expect(screen.getByText(/not a fixed intensity ladder/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Continue' })).toBeEnabled()
  })

  it('shows dedicated non-judgmental feedback for not-sure path', async () => {
    const user = userEvent.setup()
    renderTraining()

    await user.click(screen.getByRole('button', { name: 'Not sure yet' }))

    expect(screen.getByText('You can continue without choosing among these words.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Continue' })).toBeEnabled()
  })

  it('completes after 5 steps without scoring answers and can restart', async () => {
    const user = userEvent.setup()
    renderTraining()

    const choices = ['anxiety', 'annoyance', 'sadness', 'guilt', 'interest']

    for (const [index, choice] of choices.entries()) {
      await user.click(screen.getByRole('button', { name: choice }))
      await user.click(screen.getByRole('button', { name: index === choices.length - 1 ? 'Finish practice' : 'Continue' }))
    }

    expect(screen.getByText('Practice session completed')).toBeInTheDocument()
    expect(screen.queryByText('Clear choices')).not.toBeInTheDocument()
    expect(screen.queryByText('Unsure choices')).not.toBeInTheDocument()
    expect(screen.queryByText(/^5$/)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Restart' }))
    expect(screen.getByText('Step 1 of 5')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Continue' })).toBeDisabled()
  })

  it('finishes the not-sure path without reporting it as a result', async () => {
    const user = userEvent.setup()
    renderTraining()

    // Select some emotions and use "not-sure" for others
    await user.click(screen.getByRole('button', { name: 'anxiety' }))
    await user.click(screen.getByRole('button', { name: 'Continue' }))

    await user.click(screen.getByText('Not sure yet'))
    await user.click(screen.getByRole('button', { name: 'Continue' }))

    // Continue through remaining steps with selections
    const remaining = ['sadness', 'guilt', 'interest']
    for (const [index, choice] of remaining.entries()) {
      await user.click(screen.getByRole('button', { name: choice }))
      await user.click(screen.getByRole('button', { name: index === remaining.length - 1 ? 'Finish practice' : 'Continue' }))
    }

    expect(screen.getByText('Practice session completed')).toBeInTheDocument()
    expect(screen.queryByText('Clear choices')).not.toBeInTheDocument()
    expect(screen.queryByText('Unsure choices')).not.toBeInTheDocument()
    expect(screen.queryByText(/^1$/)).not.toBeInTheDocument()
  })

  it('renders as a routed screen with a Back affordance', () => {
    renderTraining()

    expect(screen.getByTestId('granularity-screen')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Back' })).toBeInTheDocument()
  })
})
