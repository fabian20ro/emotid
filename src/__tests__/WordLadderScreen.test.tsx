import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LanguageProvider } from '../context/LanguageContext'
import { WordLadderScreen } from '../screens/WordLadderScreen'
import type { AnalysisResult, BaseEmotion } from '../models/types'
import { wheelModel } from '../models/wheel'

function renderScreen() {
  const onBack = vi.fn()
  const onComplete = vi.fn<(modelId: string, selections: BaseEmotion[], results: AnalysisResult[]) => void>()
  render(
    <LanguageProvider>
      <WordLadderScreen model={wheelModel} onBack={onBack} onComplete={onComplete} />
    </LanguageProvider>,
  )
  return { onBack, onComplete }
}

describe('WordLadderScreen', () => {
  it.each([
    ['Fearful', 'Weak', ['Worthless', 'Insignificant']],
    ['Fearful', 'Insecure', ['Inferior']],
    ['Sad', 'Depressed', ['Inferior']],
  ] as const)('separates self-worth from feelings under %s / %s', async (root, branch, leaves) => {
    const user = userEvent.setup()
    renderScreen()
    for (const word of [root, branch]) {
      await user.click(screen.getByRole('button', { name: 'Explore more specific words under ' + word }))
    }
    for (const word of leaves) {
      expect(screen.getByRole('button', { name: 'Select ' + word, exact: true }))
        .toHaveAccessibleDescription('How you feel does not define your worth.')
    }
  })

  it('keeps a removed branch explorable but waits for an explicit answer', async () => {
    const user = userEvent.setup()
    const { onComplete } = renderScreen()
    const click = (name: string) => user.click(screen.getByRole('button', { name }))
    const explore = (word: string) => click('Explore more specific words under ' + word)
    await explore('Happy')
    await click('Choose Happy as the answer')
    await explore('Happy')
    await click('Remove Happy')
    expect(screen.queryByRole('button', { name: /Continue with/ })).not.toBeInTheDocument()
    await explore('Playful')
    expect(screen.getByRole('button', { name: 'Continue with Playful' })).toBeVisible()
    await click('Back one level')
    expect(screen.queryByRole('button', { name: /Continue with/ })).not.toBeInTheDocument()
    await click('Back one level')
    await explore('Happy')
    expect(screen.queryByRole('button', { name: /Continue with/ })).not.toBeInTheDocument()
    await click('Choose Happy as the answer')
    await click('Continue with Happy')
    expect(onComplete.mock.calls[0][1].map(item => item.id)).toEqual(['happy'])
  })

  it('moves to the next removal, then the previous one, then the original category', async () => {
    const user = userEvent.setup()
    renderScreen()
    const button = (name: string) => screen.getByRole('button', { name, exact: true })
    for (const word of ['Happy', 'Sad', 'Surprised']) {
      await user.click(button('Explore more specific words under ' + word))
      await user.click(button('Choose ' + word + ' as the answer'))
    }
    button('Remove Sad').focus()
    await user.keyboard('{Enter}')
    expect(button('Remove Surprised')).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(button('Remove Happy')).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(button('Explore more specific words under Happy')).toHaveFocus()
  })

  it('returns to the open category at root after clearing all words', async () => {
    const user = userEvent.setup()
    renderScreen()
    const button = (name: string) => screen.getByRole('button', { name, exact: true })
    await user.click(button('Explore more specific words under Happy'))
    await user.click(button('Choose Happy as the answer'))
    await user.click(button('Explore more specific words under Sad'))
    await user.click(button('Clear all'))
    expect(button('Explore more specific words under Sad')).toHaveFocus()
  })

  it('does not restore the last removed choice when backing out of another branch', async () => {
    const user = userEvent.setup()
    renderScreen()
    const button = (name: string) => screen.getByRole('button', { name, exact: true })
    await user.click(button('Explore more specific words under Happy'))
    await user.click(button('Choose Happy as the answer'))
    await user.click(button('Explore more specific words under Sad'))
    await user.click(button('Remove Happy'))
    expect(button('Continue with Sad')).toHaveFocus()
    await user.click(button('Back one level'))
    expect(button('Explore more specific words under Sad')).toHaveFocus()
    expect(screen.queryByRole('button', { name: 'Remove Happy' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Continue with Happy' })).not.toBeInTheDocument()
  })

  it('removes a repeated leaf with a single action', async () => {
    const user = userEvent.setup()
    renderScreen()
    const button = (name: string) => screen.getByRole('button', { name, exact: true })
    for (let i = 0; i < 2; i++) {
      await user.click(button('Explore more specific words under Happy'))
      await user.click(button('Explore more specific words under Playful'))
      await user.click(button('Select Energized'))
    }
    await user.click(button('Remove Energized'))
    expect(button('Explore more specific words under Happy')).toHaveFocus()
    expect(screen.queryByRole('region', { name: 'Selected words' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Continue with/ })).not.toBeInTheDocument()
  })

  it('hands focus to Continue after a branch answer and a leaf without submitting', async () => {
    const user = userEvent.setup()
    const { onComplete } = renderScreen()
    const button = (name: string) => screen.getByRole('button', { name, exact: true })
    await user.click(button('Explore more specific words under Happy'))
    button('Choose Happy as the answer').focus()
    await user.keyboard('{Enter}')
    expect(button('Continue with Happy')).toHaveFocus()
    await user.click(button('Explore more specific words under Sad'))
    await user.click(button('Explore more specific words under Vulnerable'))
    await user.click(button('Select Helpless'))
    expect(button('Continue with Happy, Helpless')).toHaveFocus()
    expect(onComplete).not.toHaveBeenCalled()
  })

  it('previews the ordered answers, replacing a revisited word only once', async () => {
    const user = userEvent.setup()
    const { onComplete } = renderScreen()
    const button = (name: string) => screen.getByRole('button', { name })
    for (const word of ['Happy', 'Sad']) {
      await user.click(button('Explore more specific words under ' + word))
      await user.click(button('Choose ' + word + ' as the answer'))
    }
    await user.click(button('Explore more specific words under Happy'))
    const action = button('Continue with Sad, Happy')
    expect(action).toHaveTextContent('Continue with Sad, Happy')
    await user.click(action)
    expect(onComplete).toHaveBeenCalledTimes(1)
    expect(onComplete.mock.calls[0][1].map(item => item.id)).toEqual(['sad', 'happy'])
  })

  it('retains the traversed branch when committing a multi-parent leaf', async () => {
    const user = userEvent.setup()
    const { onComplete } = renderScreen()
    await user.click(screen.getByRole('button', { name: 'Explore more specific words under Sad' }))
    await user.click(screen.getByRole('button', { name: 'Explore more specific words under Vulnerable' }))
    await user.click(screen.getByRole('button', { name: 'Select Helpless', exact: true }))
    await user.click(screen.getByRole('button', { name: 'Continue with Helpless', exact: true }))
    expect(onComplete.mock.calls[0][2][0].hierarchyPath?.map((item) => item.en))
      .toEqual(['Sad', 'Vulnerable', 'Helpless'])
  })
  for (const language of ['en', 'ro'] as const) it(`shows all Stressed meanings before selection and compares leaves (${language})`, async () => {
    window.localStorage.setItem('emot-id-language', language)
    const ro = language === 'ro'
    const user = userEvent.setup()
    renderScreen()
    const bad = screen.getByRole('button', { name: ro ? 'Explorează cuvinte mai precise sub Rău' : 'Explore more specific words under Bad', exact: true })
    expect(bad).toHaveAccessibleDescription(ro ? 'O stare dificilă, nu o judecată despre tine' : 'A difficult state, not a judgment of you')
    await user.click(bad)
    await user.click(screen.getByRole('button', { name: ro ? 'Explorează cuvinte mai precise sub Stresat' : 'Explore more specific words under Stressed' }))
    await user.click(screen.getByText(ro ? 'Sensurile acestor cuvinte' : 'Meanings of these words', { exact: true }))
    expect(screen.getByText(ro ? /senzația că emoțiile/ : /the feeling that emotions/)).toBeVisible()
    await user.click(screen.getByRole('button', { name: ro ? 'Alege Copleșit' : 'Select Overwhelmed', exact: true }))
    await user.click(screen.getByRole('button', { name: ro ? 'Compară cuvinte apropiate' : 'Compare nearby words' }))
    await user.click(screen.getByRole('button', { name: ro ? 'Compară cu Irascibil' : 'Compare with Irritable' }))
    expect(screen.getByRole('group', { name: ro ? 'Copleșit și Irascibil' : 'Overwhelmed and Irritable' })).toBeVisible()
  })

  it('keeps an earlier selected word when finishing at another intermediate word', async () => {
    const user = userEvent.setup()
    const { onComplete } = renderScreen()
    await user.click(screen.getByRole('button', { name: 'Explore more specific words under Happy' }))
    await user.click(screen.getByRole('button', { name: 'Choose Happy as the answer' }))
    await user.click(screen.getByRole('button', { name: 'Explore more specific words under Sad' }))
    await user.click(screen.getByRole('button', { name: 'Continue with Happy, Sad' }))
    expect(onComplete.mock.calls[0][1].map((emotion) => emotion.id)).toEqual(['happy', 'sad'])
  })
  beforeEach(() => window.localStorage.clear())

  it('starts at broad words without showing a premature completion action', () => {
    renderScreen()

    expect(document.body).toHaveFocus()
    expect(screen.getByTestId('words-screen')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Explore more specific words under Happy' })).toBeInTheDocument()
    expect(screen.queryByText(/broad pleasant state/i)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Use my current choice' })).not.toBeInTheDocument()
  })

  it('returns focus to the category instead of Continue with an earlier selection', async () => {
    const user = userEvent.setup()
    const { onComplete } = renderScreen()
    const button = (name: string) => screen.getByRole('button', { name, exact: true })
    await user.click(button('Explore more specific words under Happy'))
    await user.click(button('Choose Happy as the answer'))
    await user.click(button('Explore more specific words under Sad'))
    await user.click(button('Back one level'))
    expect(button('Explore more specific words under Sad')).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(button('Continue with Happy, Sad')).toHaveFocus()
    expect(onComplete).not.toHaveBeenCalled()
  })

  it('returns exactly one hierarchy level at a time', async () => {
    const user = userEvent.setup()
    renderScreen()

    await user.click(screen.getByRole('button', { name: 'Explore more specific words under Happy' }))
    await user.click(screen.getByRole('button', { name: 'Explore more specific words under Playful' }))
    expect(screen.getByRole('button', { name: 'Choose Happy as the answer' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Choose Playful as the answer' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Back one level' }))
    expect(screen.getByRole('button', { name: 'Choose Happy as the answer' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Choose Playful as the answer' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Explore more specific words under Playful' })).toHaveFocus()

    await user.click(screen.getByRole('button', { name: 'Back one level' }))
    expect(screen.queryByRole('button', { name: 'Back one level' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Explore more specific words under Happy' })).toHaveFocus()
  })

  it('selects any path level and completes through the wheel analyzer', async () => {
    const user = userEvent.setup()
    const { onComplete } = renderScreen()

    await user.click(screen.getByRole('button', { name: 'Explore more specific words under Happy' }))
    await user.click(screen.getByRole('button', { name: 'Explore more specific words under Playful' }))
    await user.click(screen.getByRole('button', { name: 'Choose Happy as the answer' }))

    const selected = screen.getByRole('region', { name: 'Selected words' })
    expect(within(selected).getByRole('button', { name: /happy/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Compare nearby words' })).toHaveAttribute('aria-expanded', 'false')
    await user.click(screen.getByRole('button', { name: 'Continue with Happy' }))

    expect(onComplete).toHaveBeenCalledTimes(1)
    expect(onComplete.mock.calls[0][0]).toBe('wheel')
    expect(onComplete.mock.calls[0][1].map((emotion) => emotion.id)).toEqual(['happy'])
    expect(onComplete.mock.calls[0][2].map((result) => result.id)).toEqual(['happy'])
  })

  it('explains that an intermediary word can finish the check-in in one action', async () => {
    const user = userEvent.setup()
    const { onComplete } = renderScreen()

    await user.click(screen.getByRole('button', { name: 'Explore more specific words under Happy' }))
    await user.click(screen.getByRole('button', { name: 'Explore more specific words under Playful' }))

    expect(screen.getByRole('button', { name: 'Choose Playful as the answer' })).toHaveTextContent('Playful')
    expect(screen.getByText('This word can be your answer')).toBeInTheDocument()
    expect(screen.getByText('Or choose a more specific word below.')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'This word can be your answer: Playful' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Continue with Playful' })).toHaveFocus()
    expect(screen.getByRole('button', { name: 'Continue with Playful' })).toHaveAccessibleDescription('Or choose a more specific word below.')
    await user.click(screen.getByRole('button', { name: 'Continue with Playful' }))

    expect(onComplete).toHaveBeenCalledOnce()
    expect(onComplete.mock.calls[0][1].map((emotion) => emotion.id)).toEqual(['playful'])
  })

  it('selects a precise leaf and allows removing it', async () => {
    const user = userEvent.setup()
    renderScreen()

    await user.click(screen.getByRole('button', { name: 'Explore more specific words under Happy' }))
    await user.click(screen.getByRole('button', { name: 'Explore more specific words under Playful' }))
    await user.click(screen.getByRole('button', { name: 'Select Energized' }))

    const selected = screen.getByRole('region', { name: 'Selected words' })
    await user.click(within(selected).getByRole('button', { name: /energized/i }))
    expect(screen.queryByRole('region', { name: 'Selected words' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Compare nearby words' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Use my current choice' })).not.toBeInTheDocument()
  })

  it('distinguishes expandable branches from addable leaves before selection', async () => {
    const user = userEvent.setup()
    renderScreen()

    expect(screen.getByRole('button', { name: 'Explore more specific words under Happy' }).querySelector('.lucide-chevron-right')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Explore more specific words under Happy' }))
    await user.click(screen.getByRole('button', { name: 'Explore more specific words under Playful' }))

    const leaf = screen.getByRole('button', { name: 'Select Energized' })
    expect(leaf.querySelector('.lucide-plus')).toBeInTheDocument()
    expect(leaf.querySelector('.lucide-check')).not.toBeInTheDocument()
  })

  it('compares a broad selection with a user-chosen word from the same level', async () => {
    const user = userEvent.setup()
    renderScreen()

    await user.click(screen.getByRole('button', { name: 'Explore more specific words under Happy' }))
    await user.click(screen.getByRole('button', { name: 'Explore more specific words under Playful' }))
    await user.click(screen.getByRole('button', { name: 'Choose Happy as the answer' }))
    await user.click(screen.getByRole('button', { name: 'Compare nearby words' }))

    expect(screen.queryByRole('button', { name: 'Compare with Happy' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Compare with Sad' }))

    const comparison = screen.getByRole('group', { name: 'Happy and Sad' })
    expect(within(comparison).getByRole('heading', { name: 'Happy' })).toBeInTheDocument()
    expect(within(comparison).getByRole('heading', { name: 'Sad' })).toBeInTheDocument()
    expect(within(comparison).getAllByText(/\S+/).length).toBeGreaterThan(2)
    expect(screen.getByText('Notice which description, if either, feels closer.')).toBeInTheDocument()
  })

  it('compares a reviewed intermediary with a sibling from the same root family', async () => {
    const user = userEvent.setup()
    renderScreen()

    await user.click(screen.getByRole('button', { name: 'Explore more specific words under Happy' }))
    await user.click(screen.getByRole('button', { name: 'Explore more specific words under Playful' }))
    await user.click(screen.getByRole('button', { name: 'Choose Playful as the answer' }))
    await user.click(screen.getByRole('button', { name: 'Compare nearby words' }))

    expect(screen.queryByRole('button', { name: 'Compare with Sad' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Compare with Content' }))
    expect(screen.getByRole('group', { name: 'Playful and Content' })).toBeInTheDocument()
  })

  it('does not offer comparison for a sibling group without complete reviewed descriptions', async () => {
    const user = userEvent.setup()
    renderScreen()

    await user.click(screen.getByRole('button', { name: 'Explore more specific words under Happy' }))
    await user.click(screen.getByRole('button', { name: 'Explore more specific words under Playful' }))
    await user.click(screen.getByRole('button', { name: 'Select Energized' }))
    expect(screen.queryByRole('button', { name: 'Compare nearby words' })).not.toBeInTheDocument()
  })

  it('replaces an earlier choice in place using its own level, even after an unreviewed choice', async () => {
    const user = userEvent.setup()
    const { onComplete } = renderScreen()
    const click = (name: string) => user.click(screen.getByRole('button', { name }))
    const explore = (word: string) => click('Explore more specific words under ' + word)
    await explore('Happy')
    await explore('Playful')
    await click('Choose Playful as the answer')
    await explore('Sad')
    await click('Choose Sad as the answer')
    await explore('Happy')
    await explore('Playful')
    await click('Select Energized')
    await click('Compare nearby words')
    await click('Compare with Happy')
    await click('Start from Playful')
    expect(screen.queryByRole('group', { name: 'Sad and Happy' })).not.toBeInTheDocument()
    await click('Compare with Content')
    expect(screen.getByRole('button', { name: 'Continue with Playful, Sad, Energized' })).toBeVisible()
    await click('Replace Playful with Content')
    const next = screen.getByRole('button', { name: 'Continue with Content, Sad, Energized' })
    expect(next).toHaveFocus()
    await explore('Happy')
    await explore('Content')
    await click('Choose Content as the answer')
    await click('Continue with Content, Sad, Energized')
    expect(onComplete.mock.calls[0][1].map(item => item.navigationPath)).toEqual([
      ['happy', 'content'], ['sad'], ['happy', 'playful', 'aroused'],
    ])
  })

  it('keeps both choices when the alternative is already selected', async () => {
    const user = userEvent.setup()
    renderScreen()
    const click = (name: string) => user.click(screen.getByRole('button', { name }))
    for (const word of ['Happy', 'Sad']) {
      await click('Explore more specific words under ' + word)
      await click('Choose ' + word + ' as the answer')
    }
    await click('Compare nearby words')
    await click('Compare with Happy')
    expect(screen.getByText('Happy is already selected.')).toBeVisible()
    expect(screen.queryByRole('button', { name: /Replace/ })).not.toBeInTheDocument()
    await click('Remove Happy')
    await click('Replace Sad with Happy')
    await click('Explore more specific words under Sad')
    expect(screen.getByRole('button', { name: 'Continue with Happy' })).toBeVisible()
  })

  it('localizes hierarchy controls in Romanian', async () => {
    window.localStorage.setItem('emot-id-language', 'ro')
    const user = userEvent.setup()
    renderScreen()

    await user.click(screen.getByRole('button', { name: 'Explorează cuvinte mai precise sub Fericit' }))
    expect(screen.getByRole('button', { name: 'Alege Fericit ca răspuns' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Înapoi cu un nivel' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Alege Fericit ca răspuns' }))
    await user.click(screen.getByRole('button', { name: 'Compară cuvinte apropiate' }))
    await user.click(screen.getByRole('button', { name: 'Compară cu Trist' }))
    expect(screen.getByRole('group', { name: 'Fericit și Trist' })).toBeInTheDocument()
    expect(screen.getByText('Observă care descriere, dacă vreuna, pare mai apropiată.')).toBeInTheDocument()
  })
})
