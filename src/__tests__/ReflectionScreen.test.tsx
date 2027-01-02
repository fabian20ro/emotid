import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ReflectionScreen } from '../screens/ReflectionScreen'
import { LanguageProvider, useLanguage } from '../context/LanguageContext'
import { storage } from '../data/storage'
import type { AnalysisResult } from '../models/types'
import type { CheckInCompletion, ReflectionDetail, ReflectionSaveOutcome } from '../navigation/types'
import { ACCEPTANCE_HOOKS } from '../../scripts/acceptance/selectors.mjs'
import en from '../i18n/en.json'
import ro from '../i18n/ro.json'
import { useState } from 'react'
import { quickEmotions } from '../models/catalog/quick'
import { somaticRegions } from '../models/somatic'
import { needOptions, type NeedOptionId } from '../models/catalog/guidance/need-options'
import type { ReflectionView } from '../navigation/types'

function ReflectionHarness(props: Omit<React.ComponentProps<typeof ReflectionScreen>, 'view' | 'onViewChange'>) {
  const [view, setView] = useState<ReflectionView>('result')
  return <ReflectionScreen {...props} view={view} onViewChange={setView} onBack={() => {
    if (view === 'result') props.onBack()
    else setView(view === 'step' ? 'exploration' : 'result')
  }} />
}

function ChangeLanguage() {
  const { language, setLanguage } = useLanguage()
  return <button onClick={() => setLanguage(language === 'en' ? 'ro' : 'en')}>Change language</button>
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise
    reject = rejectPromise
  })
  return { promise, resolve, reject }
}

function result(id: string, needId?: NeedOptionId): AnalysisResult {
  return {
    id,
    label: { en: id, ro: id },
    color: '#176b60',
    description: { en: `${id} description`, ro: `descriere ${id}` },
    needs: needId ? needOptions[needId] : undefined,
    needId,
  }
}

function completion(results: AnalysisResult[], crisisTier: CheckInCompletion['crisisTier'] = 'none'): CheckInCompletion {
  return {
    route: 'quick',
    modelId: 'test',
    selections: results,
    results,
    crisisTier,
  }
}

function renderReflection(
  results: AnalysisResult[],
  options: {
    route?: CheckInCompletion['route']
    outcome?: CheckInCompletion['outcome']
    selections?: CheckInCompletion['selections']
    crisisTier?: CheckInCompletion['crisisTier']
    language?: 'en' | 'ro'
    saveSessions?: boolean
    allowExternalAI?: boolean
    saveState?: React.ComponentProps<typeof ReflectionScreen>['saveState']
    sessionCaptured?: boolean
    onSave?: (detail: ReflectionDetail) => Promise<ReflectionSaveOutcome>
  } = {},
) {
  storage.set('language', options.language ?? 'en')
  const onSave = vi.fn<(detail: ReflectionDetail) => Promise<ReflectionSaveOutcome>>(options.onSave ?? (() => Promise.resolve(options.saveSessions === false ? 'not-saved' : 'saved')))
  const onBack = vi.fn()
  const onReturn = vi.fn()
  const onRetryBaseSave = vi.fn()
  const onFitChange = vi.fn<(detail: ReflectionDetail) => Promise<ReflectionSaveOutcome>>().mockResolvedValue('saved')
  render(
    <LanguageProvider>
      <ChangeLanguage />
      <ReflectionHarness
        completion={{ ...completion(results, options.crisisTier), route: options.route ?? 'affect', outcome: options.outcome, selections: options.selections ?? results }}
        allowExternalAI={options.allowExternalAI ?? false}
        saveState={options.saveState ?? (options.saveSessions === false ? 'disabled' : 'saved')}
        sessionCaptured={options.sessionCaptured ?? options.saveSessions !== false}
        onBack={onBack}
        onRetryBaseSave={onRetryBaseSave}
        onSave={onSave}
        onFitChange={onFitChange}
        onReturn={onReturn}
      />
    </LanguageProvider>,
  )
  return { onSave, onBack, onReturn, onRetryBaseSave, onFitChange }
}

function button(name: string) {
  return screen.getByRole('button', { name })
}

describe('ReflectionScreen word ownership', () => {
  it('labels checked words as a previous selection only while rejected', async () => {
    renderReflection([result('love'), result('gratitude')], { route: 'body' })
    const user = userEvent.setup()
    const t = en.reflectionScreen
    const choices = screen.getByRole('group', { name: t.chooseWords })
    for (const word of screen.getAllByRole('checkbox')) await user.click(word)
    await user.click(screen.getByRole('button', { name: t.partly }))
    expect(choices).toHaveAccessibleName(t.chooseWords)
    const reject = screen.getByRole('button', { name: t.no })
    await user.click(reject)
    expect(choices).toHaveAccessibleName('Choose again (optional)')
    expect(choices).toHaveAccessibleDescription('Your previous selection: love, gratitude')
    expect(screen.queryByRole('checkbox', { checked: true })).not.toBeInTheDocument()
    await user.click(reject)
    expect(choices).toHaveAccessibleName(t.chooseWords)
    expect(choices).not.toHaveAccessibleDescription()
    expect(screen.getAllByRole('checkbox', { checked: true })).toHaveLength(2)
  })

  it('explains the scope of All only until a word replaces it', async () => {
    const user = userEvent.setup()
    renderReflection([result('love'), result('gratitude')], { route: 'body' })
    const choices = screen.getByRole('group', { name: en.reflectionScreen.chooseWords })
    await user.click(button('All'))
    expect(choices).toHaveAccessibleDescription('All words fit. If you check any, only those words count.')
    await user.click(screen.getByRole('checkbox', { name: 'love' }))
    expect(choices).not.toHaveAccessibleDescription()
    expect(screen.queryByRole('button', { pressed: true })).not.toBeInTheDocument()
  })

  it.each([[undefined, 'yes'], [undefined, 'partly'], ['yes', 'partly'], ['partly', 'yes'], ['yes', undefined], ['partly', undefined]] as const)(
    'keeps the step pending on %s to %s without committing it', async (from, to) => {
      const { onSave, onFitChange } = renderReflection([result('anxiety')], { route: 'quick' })
      const t = en.reflectionScreen
      const user = userEvent.setup()
      if (from) await user.click(button(t[from]))
      for (const name of [t.exploreMore, t.nextStep, t.stepWrite, 'Back', 'Back', t[to ?? from]]) {
        await user.click(button(name))
      }
      expect(button(t.done)).toHaveAccessibleDescription(t.pendingStep.replace('{step}', t.stepWrite))
      expect(onFitChange.mock.lastCall?.[0]).toStrictEqual({ reflectionAnswer: to, selectedResultIds: undefined })
      await user.click(button(t.done))
      expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
        reflectionAnswer: to, nextStep: undefined, nextStepId: undefined,
      }))
    },
  )

  it.each(['reject', 'change words'])('clears a pending step after refinement: %s', async action => {
    renderReflection([result('love'), result('gratitude')], { route: 'body' })
    const user = userEvent.setup()
    const t = en.reflectionScreen
    const notice = 'You changed the words, so the previous step was cleared.'
    await user.click(screen.getByRole('checkbox', { name: 'love' }))
    expect(screen.queryByText(notice)).toBeNull()
    for (const name of [t.yes, t.exploreMore, t.nextStep, t.stepWrite, 'Back', 'Back', t.partly]) {
      await user.click(button(name))
    }
    expect(button(t.reviewStep)).toBeVisible()
    if (action === 'change words') {
      await user.click(screen.getByRole('checkbox', { name: 'gratitude' }))
      expect(screen.getByText(notice)).toHaveAttribute('role', 'status')
      expect(button(t.nextStep)).toHaveAccessibleDescription(notice)
    } else {
      await user.click(button(t.no))
      expect(screen.queryByText(notice)).toBeNull()
      await user.click(button(t.yes))
      await user.click(button(t.exploreMore))
    }
    expect(screen.queryByRole('button', { name: t.reviewStep })).not.toBeInTheDocument()
    await user.click(button(t.nextStep))
    expect(button(t.stepWrite)).toHaveAttribute('aria-pressed', 'false')
    await user.click(button('Back'))
    expect(screen.queryByText(notice)).toBeNull()
  })

  it.each([true, false])('keeps a need only while a checked source remains (saving: %s)', async saveSessions => {
    const user = userEvent.setup()
    const { onSave, onFitChange } = renderReflection([
      result('tired', 'rest'), result('drained', 'rest'), result('sad', 'support'),
    ], { route: 'body', saveSessions })
    const t = en.reflectionScreen
    const toggle = (name: string) => user.click(screen.getByRole('checkbox', { name }))
    await toggle('tired')
    for (const name of [t.exploreMore, needOptions.rest.en, 'Back']) await user.click(button(name))
    await toggle('drained')
    await toggle('sad')
    await toggle('tired')
    expect(onFitChange.mock.lastCall?.[0]).toStrictEqual({ selectedResultIds: ['drained', 'sad'] })
    await user.click(button(t.exploreMore))
    expect(button(needOptions.rest.en)).toHaveAttribute('aria-pressed', 'true')
    await user.click(button('Back'))
    await toggle('drained')
    await toggle('tired')
    await user.click(button(t.exploreMore))
    expect(button(needOptions.rest.en)).toHaveAttribute('aria-pressed', 'false')
    await user.click(button(t.done))
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ selectedNeedId: undefined, selectedNeed: undefined }))
  })

  it('does not restore the need from unfiltered suggestions after clearing the last check', async () => {
    const user = userEvent.setup()
    renderReflection([result('tired', 'rest'), result('sad', 'support')], { route: 'body' })
    const tired = () => screen.getByRole('checkbox', { name: 'tired' })
    await user.click(tired())
    for (const name of [en.reflectionScreen.exploreMore, needOptions.rest.en, 'Back']) await user.click(button(name))
    await user.click(tired())
    await user.click(button(en.reflectionScreen.exploreMore))
    expect(button(needOptions.rest.en)).toHaveAttribute('aria-pressed', 'false')
  })

  it('distinguishes all, some and none without attributing individual choices', async () => {
    const user = userEvent.setup()
    const { onFitChange } = renderReflection([result('love'), result('gratitude')], { route: 'body' })
    for (const [label, answer] of [['All', 'yes'], ['Some', 'partly'], ['None', 'no']]) {
      await user.click(button(label))
      expect(button(label)).toHaveAttribute('aria-pressed', 'true')
      expect(onFitChange).toHaveBeenLastCalledWith({ reflectionAnswer: answer, selectedResultIds: undefined })
      if (answer === 'partly') expect(screen.getByText(en.reflectionScreen.partlyHint)).toBeVisible()
      expect(screen.queryByRole('checkbox', { checked: true })).not.toBeInTheDocument()
      if (answer !== 'no') expect(button('Explore further')).toBeEnabled()
    }
    expect(screen.getByText(en.reflectionScreen.mismatchTitle)).toBeVisible()
    expect(screen.getByRole('group', { name: en.reflectionScreen.chooseWords })).toBeVisible()
    expect(screen.queryByText('Explore further')).not.toBeInTheDocument()
    await user.click(button('None'))
    expect(onFitChange).toHaveBeenLastCalledWith({ reflectionAnswer: undefined, selectedResultIds: undefined })
  })

  it('unlocks the result after returning from exploration during a failed finish', async () => {
    const user = userEvent.setup()
    const pending = deferred<ReflectionSaveOutcome>()
    const { onFitChange, onReturn } = renderReflection([result('love'), result('gratitude')], {
      route: 'body', onSave: () => pending.promise,
    })
    await user.click(button('Explore further'))
    await user.click(button('Done for now'))
    await user.click(button('Back'))
    const word = screen.getByRole('checkbox', { name: 'love' })
    expect(word).toBeDisabled()
    expect(button('All')).toBeDisabled()
    await act(async () => pending.reject(new Error('blocked')))
    expect(onReturn).not.toHaveBeenCalled()
    await user.click(word)
    await user.click(button('Yes'))
    expect(onFitChange).toHaveBeenLastCalledWith({ selectedResultIds: ['love'], reflectionAnswer: 'yes' })
  })

  it('locks fit and words only during finalization, including a retry', async () => {
    const user = userEvent.setup()
    const first = deferred<ReflectionSaveOutcome>()
    const retry = deferred<ReflectionSaveOutcome>()
    const { onSave, onFitChange, onReturn } = renderReflection([result('love'), result('gratitude')], {
      route: 'body', saveState: 'saving', onSave: () => first.promise,
    })
    const word = () => screen.getByRole('checkbox', { name: 'gratitude' })
    const answer = (name: string) => screen.getByRole('button', { name })
    await user.click(word())
    await user.click(answer('Yes'))
    await user.click(answer('Done for now'))
    const checkLock = async () => {
      expect(word()).toBeDisabled()
      expect(answer('No')).toBeDisabled()
      await user.click(word())
      await user.click(answer('No'))
      expect(word()).toBeChecked()
      expect(answer('Yes')).toHaveAttribute('aria-pressed', 'true')
      expect(onFitChange).toHaveBeenCalledTimes(2)
    }
    await checkLock()
    await act(async () => first.reject(new Error('blocked')))
    expect(onReturn).not.toHaveBeenCalled()
    onSave.mockReturnValueOnce(retry.promise)
    await user.click(answer('Try saving again'))
    await checkLock()
    expect(onSave.mock.calls[1][0]).toEqual(onSave.mock.calls[0][0])
    await act(async () => retry.resolve('saved'))
    expect(onReturn).toHaveBeenCalledOnce()
  })

  it('keeps the preview and submitted need aligned until a failed write can be retried', async () => {
    const user = userEvent.setup()
    let fail!: (error: Error) => void
    const pending = new Promise<ReflectionSaveOutcome>((_, reject) => { fail = reject })
    const { onSave } = renderReflection([result('tired', 'rest')], { onSave: () => pending })
    const t = en.reflectionScreen
    await user.click(button(t.exploreMore))
    const need = needOptions.rest.en
    const option = button(need)
    await user.click(option)
    expect(button(t.done)).toHaveAccessibleDescription(t.journalNeed.replace('{need}', need))
    await user.click(button(t.done))
    expect(option).toBeDisabled()
    expect(button(t.removeNeed.replace('{need}', need))).toBeDisabled()
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ selectedNeedId: 'rest' }))
    await act(async () => fail(new Error('blocked')))
    expect(screen.getByRole('alert')).toHaveTextContent(t.detailSaveErrorBody)
    onSave.mockResolvedValueOnce('saved')
    await user.click(button('Try saving again'))
    expect(onSave.mock.calls[1][0]).toEqual(onSave.mock.calls[0][0])
  })

  it.each([
    { toggle: 'pride', expected: ['pride'] },
    { toggle: 'love', expected: ['love'] },
  ])('does not silently accept rejected words when toggling $toggle', async ({ toggle, expected }) => {
    const user = userEvent.setup()
    const { onSave, onFitChange } = renderReflection([result('love'), result('gratitude'), result('pride')], { route: 'body' })
    const word = (name: string) => screen.getByRole('checkbox', { name })
    await user.click(word('love'))
    await user.click(word('gratitude'))
    await user.click(button(en.reflectionScreen.no))
    await user.click(word(toggle))
    expect(word('love')).toHaveProperty('checked', toggle === 'love')
    expect(word('gratitude')).not.toBeChecked()
    expect(onFitChange).toHaveBeenLastCalledWith({ selectedResultIds: expected })
    await user.click(button(en.reflectionScreen.done))
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
      reflectionAnswer: undefined, selectedResultIds: expected,
    }))
  })

  it('lets the user explicitly choose a previously rejected word again', async () => {
    const user = userEvent.setup()
    const { onFitChange } = renderReflection([result('love'), result('gratitude')], { route: 'body' })
    const word = screen.getByRole('checkbox', { name: 'love' })
    await user.click(word)
    await user.click(screen.getByRole('button', { name: en.reflectionScreen.no }))
    expect(word).not.toBeChecked()
    await user.click(word)
    expect(word).toBeChecked()
    expect(onFitChange).toHaveBeenLastCalledWith({ selectedResultIds: ['love'] })
  })

  it.each(['yes', 'partly', 'no'] as const)('withdraws %s without dropping a checked word', async answer => {
    const user = userEvent.setup()
    const { onFitChange, onSave } = renderReflection([result('love'), result('gratitude')], { route: 'body' })
    const t = en.reflectionScreen
    const chosen = screen.getByRole('checkbox', { name: 'gratitude' })
    await user.click(chosen)
    const button = screen.getByRole('button', { name: t[answer] })
    await user.click(button)
    expect(button).toHaveAttribute('aria-pressed', 'true')
    onFitChange.mockClear()
    await user.keyboard('{Enter}')
    expect(button).toHaveFocus()
    expect(screen.queryByRole('button', { pressed: true })).not.toBeInTheDocument()
    expect(screen.queryByText(t.mismatchTitle)).not.toBeInTheDocument()
    expect(chosen).toBeChecked()
    const detail = { reflectionAnswer: undefined, selectedResultIds: ['gratitude'] }
    expect(onFitChange).toHaveBeenCalledExactlyOnceWith(detail)
    await user.click(screen.getByRole('button', { name: t.done }))
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining(detail))
  })

  it('switches answers directly and removes the partial hint when withdrawn', async () => {
    const user = userEvent.setup()
    const { onFitChange } = renderReflection([result('love')])
    const t = en.reflectionScreen
    await user.click(screen.getByRole('button', { name: t.yes }))
    const partly = screen.getByRole('button', { name: t.partly })
    await user.click(partly)
    const hint = 'This word may capture only part of what you feel.'
    expect(screen.getByText(hint)).toBeVisible()
    expect(screen.queryByText(t.partlyHint)).not.toBeInTheDocument()
    await user.click(partly)
    expect(screen.queryByText(hint)).not.toBeInTheDocument()
    expect(onFitChange.mock.calls.map(([detail]) => detail.reflectionAnswer)).toEqual(['yes', 'partly', undefined])
  })

  it('does not describe a rejected word as a suggested label', async () => {
    renderReflection([result('anxiety')], { route: 'words' })
    await userEvent.click(screen.getByRole('button', { name: en.reflectionScreen.no }))
    expect(screen.queryByText(en.reflectionScreen.mismatchBody)).not.toBeInTheDocument()
    expect(screen.getByText('You can choose another word or stop here.')).toBeVisible()
  })

  it.each(['quick', 'words'] as const)('lets %s finish before rating an explicit choice', async route => {
    const { onSave } = renderReflection([result('anxiety')], { route })
    expect(screen.getByRole('heading', { name: 'Your choice', level: 1 })).toBeVisible()
    expect(screen.queryByText(en.reflectionScreen.eyebrow)).not.toBeInTheDocument()
    expect(screen.queryByText(/You chose:/)).not.toBeInTheDocument()
    const done = screen.getByRole('button', { name: en.reflectionScreen.done })
    const fit = screen.getByRole('group', { name: 'Does it still fit? (optional)' })
    expect(done.compareDocumentPosition(fit) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    await userEvent.click(done)
    expect(onSave.mock.calls[0][0].reflectionAnswer).toBeUndefined()
  })

  it.each(['body', 'affect', 'plutchik'] as const)('keeps %s suggestions distinct from choices', route => {
    renderReflection([result('anxiety')], { route })
    expect(screen.getByRole('heading', { name: en.reflectionScreen.title })).toBeVisible()
    expect(screen.getByText(en.reflectionScreen.eyebrow)).toBeVisible()
    const fit = screen.getByRole('group', { name: en.reflectionScreen.fit })
    const done = screen.getByRole('button', { name: en.reflectionScreen.done })
    expect(fit.compareDocumentPosition(done) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
})

describe('ReflectionScreen need selection', () => {
  it('explains shared and distinct suggestions without choosing or saving a need', async () => {
    const user = userEvent.setup()
    const { onSave } = renderReflection([
      result('tired', 'rest'), result('sad', 'support'), result('drained', 'rest'), result('curious'),
    ])
    await user.click(screen.getByRole('button', { name: 'Explore further' }))
    await user.click(screen.getByText(en.reflectionScreen.needSources))
    expect(screen.getAllByRole('term').map(el => el.textContent)).toEqual([needOptions.rest.en, needOptions.support.en])
    expect(screen.getAllByRole('definition').map(el => el.textContent)).toEqual(['tired, drained', 'sad'])
    expect(screen.queryByRole('button', { pressed: true })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Done for now' }))
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ selectedNeed: undefined }))
  })

  it.each(['quick', 'affect'] as const)('can remove a pending need from the %s result without losing fit', async route => {
    const user = userEvent.setup()
    const { onSave } = renderReflection([result('anxiety', 'grounding')], { route })
    const t = en.reflectionScreen
    for (const name of [t.partly, t.exploreMore, 'grounding', en.navigation.back]) await user.click(button(name))
    expect(button(t.done)).toHaveAccessibleDescription('For your journal: grounding')
    await user.click(button('Remove need: grounding'))
    expect(button(t.done)).toHaveFocus()
    expect(button(t.done)).not.toHaveAccessibleDescription()
    await user.click(button(t.done))
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
      reflectionAnswer: 'partly', selectedNeedId: undefined, selectedNeed: undefined,
    }))
  })

  it('does not offer to journal a need when saving is off', async () => {
    const user = userEvent.setup()
    renderReflection([result('anxiety', 'grounding')], { saveSessions: false })
    for (const name of [en.reflectionScreen.exploreMore, 'grounding', en.navigation.back]) {
      await user.click(screen.getByRole('button', { name }))
    }
    expect(screen.queryByText(/grounding/)).not.toBeInTheDocument()
  })

  it('can remove the journal need on the step screen without changing the step', async () => {
    const user = userEvent.setup()
    const { onSave } = renderReflection([result('anxiety', 'grounding')])
    const t = en.reflectionScreen
    for (const name of [t.exploreMore, 'grounding', t.nextStep, t.stepWrite]) await user.click(button(name))
    for (const name of [t.keepStep, t.finishWithoutStep]) {
      expect(button(name)).toHaveAccessibleDescription('For your journal: grounding')
    }
    await user.click(button(t.removeNeed.replace('{need}', 'grounding')))
    expect(button(t.finishWithoutStep)).toHaveFocus()
    expect(button(t.keepStep)).not.toHaveAttribute('aria-describedby')
    await user.click(button(t.keepStep))
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ selectedNeedId: undefined, nextStepId: 'write' }))
  })

  it.each([0, 1, 2])('omits a previewed step after %i back actions but keeps the chosen need', async (backs) => {
    const user = userEvent.setup()
    const { onSave } = renderReflection([result('anxiety', 'grounding')])
    const click = (name: string) => user.click(screen.getByRole('button', { name }))
    const t = en.reflectionScreen
    await click(t.exploreMore)
    await click('grounding')
    await click(t.nextStep)
    await click(t.stepWrite)
    for (let i = 0; i < backs; i++) await click(en.navigation.back)
    if (backs) {
      expect(screen.getByRole('button', { name: t.done })).toHaveAccessibleDescription(/If you finish now, this step won’t be saved/)
      expect(screen.getByRole('button', { name: 'Review step' })).toBeEnabled()
      expect(onSave).not.toHaveBeenCalled()
    }
    await click(backs ? t.done : 'Finish without a step')
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
      selectedNeedId: 'grounding', nextStepId: undefined, nextStep: undefined,
    }))
  })

  it.each([true, false])('retries the submitted step decision (keep=%s)', async (keep) => {
    const user = userEvent.setup()
    const save = vi.fn().mockRejectedValueOnce(new Error('disk')).mockResolvedValueOnce('saved')
    renderReflection([result('calm')], { onSave: save })
    const t = en.reflectionScreen
    for (const name of [t.exploreMore, t.nextStep, t.stepWrite, keep ? t.keepStep : 'Finish without a step', t.retrySave]) {
      await user.click(screen.getByRole('button', { name }))
    }
    expect(save).toHaveBeenCalledTimes(2)
    expect(save.mock.calls[1][0]).toEqual(save.mock.calls[0][0])
    expect(save.mock.calls[1][0]).toMatchObject({
      nextStepId: keep ? 'write' : undefined, nextStep: keep ? t.stepWrite : undefined,
    })
  })

  it.each([false, true])('keeps the need and step cleared after rejection (withdrawn: %s)', async withdrawn => {
    const { onSave } = renderReflection([result('anxiety', 'grounding')])
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: en.reflectionScreen.exploreMore }))
    await user.click(screen.getByRole('button', { name: 'grounding' }))
    await user.click(screen.getByRole('button', { name: en.reflectionScreen.nextStep }))
    await user.click(screen.getByRole('button', { name: en.reflectionScreen.stepConnect }))
    await user.click(screen.getByRole('button', { name: en.navigation.back }))
    await user.click(screen.getByRole('button', { name: en.navigation.back }))
    const reject = screen.getByRole('button', { name: en.reflectionScreen.no })
    await user.click(reject)
    if (withdrawn) await user.click(reject)
    await user.click(screen.getByRole('button', { name: withdrawn ? en.reflectionScreen.done : en.reflectionScreen.finishWithoutLabel }))
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ reflectionAnswer: withdrawn ? undefined : 'no',
      selectedNeedId: undefined, selectedNeed: undefined, nextStepId: undefined, nextStep: undefined }))
  })
  it.each(['en', 'ro'] as const)('keeps a chosen need across a language change from %s', async (language) => {
    const { onSave } = renderReflection([quickEmotions.find((emotion) => emotion.id === 'anxiety')!], { language })
    const user = userEvent.setup()
    const before = language === 'en' ? en : ro
    const after = language === 'en' ? ro : en
    await user.click(screen.getByRole('button', { name: before.reflectionScreen.exploreMore }))
    await user.click(screen.getByRole('button', { name: language === 'en' ? 'grounding' : 'ancorare' }))
    await user.click(screen.getByRole('button', { name: 'Change language' }))
    const translated = language === 'en' ? 'ancorare' : 'grounding'
    expect(screen.getByRole('button', { name: translated })).toHaveAttribute('aria-pressed', 'true')
    await user.click(screen.getByRole('button', { name: after.reflectionScreen.done }))
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ selectedNeedId: 'grounding', selectedNeed: translated }))
  })
  it('keeps the selected next step when the language changes, and saves its identity', async () => {
    const { onSave } = renderReflection([result('calm')])
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: en.reflectionScreen.exploreMore }))
    await user.click(screen.getByRole('button', { name: en.reflectionScreen.nextStep }))
    await user.click(screen.getByRole('button', { name: en.reflectionScreen.stepWrite }))
    await user.click(screen.getByRole('button', { name: 'Change language' }))
    expect(screen.getByRole('button', { name: ro.reflectionScreen.stepWrite })).toHaveAttribute('aria-pressed', 'true')
    await user.click(screen.getByRole('button', { name: ro.reflectionScreen.keepStep }))
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ nextStepId: 'write', nextStep: ro.reflectionScreen.stepWrite }))
  })
  it.each(['exploration', 'step'] as const)('rejects a history request for %s before tier-4 acknowledgment', (view) => {
    storage.set('language', 'en')
    const onBack = vi.fn()
    render(<LanguageProvider><ReflectionScreen
      view={view} onViewChange={vi.fn()} completion={completion([result('despair')], 'tier4')}
      allowExternalAI={false} saveState="saved" sessionCaptured
      onBack={onBack} onRetryBaseSave={vi.fn()} onSave={vi.fn()} onReturn={vi.fn()}
    /></LanguageProvider>)
    expect(screen.getByRole('button', { name: en.reflectionScreen.acknowledge })).toBeVisible()
    expect(screen.queryByTestId('reflection-exploration-screen')).not.toBeInTheDocument()
    expect(screen.queryByTestId('next-step-screen')).not.toBeInTheDocument()
    expect(onBack).toHaveBeenCalledOnce()
  })

  for (const language of ['en', 'ro'] as const) {
    it.each(['tier1', 'tier2', 'tier3', 'tier4'] as const)(`does not attribute suggestions to the person in ${language}: %s`, tier => {
      const copy = language === 'en' ? en : ro
      renderReflection([result('despair'), result('sadness')], { route: 'body', language, crisisTier: tier })
      const message = screen.getByText(copy.crisis[tier])
      expect(message).not.toHaveTextContent(/selected|chosen|you (picked|chose)|selectat|alese|ai ales/i)
      expect(message).toHaveTextContent(/support|sprijin/i)
      if (tier === 'tier4') {
        expect(message).toHaveTextContent(/self-harm|auto-vătămare/i)
        expect(message).toHaveTextContent(/unsure|nu ești sigur/i)
      }
    })

    it.each(['none', 'tier1', 'tier2', 'tier3', 'tier4'] as const)(`keeps support and gating consistent through every reflection substate in ${language}: %s`, async (tier) => {
      const user = userEvent.setup()
      const copy = language === 'en' ? en : ro
      const t = copy.reflectionScreen
      const pending = deferred<ReflectionSaveOutcome>()
      renderReflection([result('despair')], { language, crisisTier: tier, onSave: () => pending.promise })
      const expectSupport = () => {
        const links = screen.queryAllByRole('link', { name: /deprehub/i })
        expect(links).toHaveLength(tier === 'none' ? 0 : 1)
        if (tier !== 'none') {
          expect(screen.getByText(copy.crisis[tier])).toBeInTheDocument()
          expect(links[0]).toHaveAttribute('href', 'tel:+40374456420')
        }
      }
      expectSupport()
      if (tier === 'tier4') {
        expect(screen.queryByRole('button', { name: t.exploreMore })).not.toBeInTheDocument()
        await user.click(screen.getByRole('button', { name: t.acknowledge }))
        expect(screen.getByRole('heading', { name: 'despair' })).toHaveFocus()
      } else {
        expect(screen.queryByRole('button', { name: t.acknowledge })).not.toBeInTheDocument()
      }
      await user.click(screen.getByRole('button', { name: t.exploreMore }))
      expectSupport()
      await user.click(screen.getByRole('button', { name: t.nextStep }))
      expectSupport()
      await user.click(screen.getByRole('button', { name: copy.navigation.back }))
      expectSupport()
      await user.click(screen.getByRole('button', { name: copy.navigation.back }))
      expectSupport()
      expect(screen.getByRole('button', { name: t.exploreMore })).toHaveFocus()
      expect(screen.queryByRole('button', { name: t.acknowledge })).not.toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: t.done }))
      expectSupport()
      await act(async () => pending.reject(new Error('disk unavailable')))
      expect(screen.getByTestId('reflection-save-error-screen')).toBeInTheDocument()
      expectSupport()
    })
  }

  it.each([['gratitude'], ['love', 'gratitude'], ['love', 'love']])('never infers fit after toggling %s', async (...words) => {
    const user = userEvent.setup()
    const { onSave } = renderReflection([result('love'), result('gratitude')], { route: 'body' })
    await user.click(screen.getByRole('button', { name: 'All' }))
    for (const name of words) await user.click(screen.getByRole('checkbox', { name }))
    expect(screen.queryByRole('button', { pressed: true })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Done for now' }))
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
      reflectionAnswer: undefined, selectedResultIds: words[0] === words[1] ? undefined : words,
    }))
  })

  it.each(['no', 'partly'] as const)('keeps the scope of an explicit %s', async answer => {
    const user = userEvent.setup()
    const { onSave } = renderReflection([result('love'), result('gratitude')], { route: 'body' })
    const t = en.reflectionScreen
    await user.click(screen.getByRole('checkbox', { name: 'gratitude' }))
    await user.click(screen.getByRole('button', { name: t[answer] }))
    await user.click(screen.getByRole('button', { name: answer === 'no' ? t.finishWithoutLabel : t.done }))
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ reflectionAnswer: answer, selectedResultIds: ['gratitude'] }))
  })

  it('keeps a chosen subset when the user also confirms its fit', async () => {
    const { onSave } = renderReflection([result('love'), result('gratitude')], { route: 'body' })
    const user = userEvent.setup()
    expect(screen.getAllByText('gratitude')).toHaveLength(1)
    expect(screen.getByRole('group', { name: 'How many of these words fit?' })).toBeVisible()
    await user.click(screen.getByRole('checkbox', { name: 'gratitude' }))
    expect(screen.getByRole('group', { name: 'Does your selection fit?' })).toBeVisible()
    expect(screen.queryByText(en.reflectionScreen.partlyHint)).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Yes' }))
    await user.click(screen.getByRole('button', { name: 'Done for now' }))
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ reflectionAnswer: 'yes', selectedResultIds: ['gratitude'] }))
  })
  beforeEach(() => localStorage.clear())

  it('frames generated labels as rejectable possibilities in both languages', () => {
    renderReflection([result('anxiety')])
    expect(document.body.textContent?.match(/anxiety/g)).toHaveLength(1)
    expect(screen.getByText(en.reflectionScreen.eyebrow)).toBeVisible()
    expect(screen.getByRole('group', { name: 'Does this word fit?' })).toBeVisible()
  })

  it('makes the direct exit primary and records no inferred need without a tap', async () => {
    const user = userEvent.setup()
    const { onSave } = renderReflection([result('tired', 'rest')])
    const done = screen.getByRole('button', { name: 'Done for now' })
    const explore = screen.getByRole('button', { name: 'Explore further' })

    expect(done).toHaveClass('primary-button')
    expect(explore).toHaveClass('secondary-button')
    expect(done.compareDocumentPosition(explore) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Try one small step' })).not.toBeInTheDocument()
    await user.click(done)
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ selectedNeed: undefined }))
  })

  it('keeps inferred guidance behind explicit exploration and restores disclosure focus', async () => {
    const user = userEvent.setup()
    const need = needOptions.rest
    renderReflection([result('tired', 'rest')], { allowExternalAI: true })

    const explore = screen.getByRole('button', { name: 'Explore further' })
    expect(screen.queryByRole('button', { name: need.en })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Try one small step' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Explore in Google AI Mode' })).not.toBeInTheDocument()

    await user.click(explore)
    expect(screen.getByTestId('reflection-exploration-screen')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Explore further' })).toHaveFocus()
    expect(screen.getByRole('button', { name: need.en })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Try one small step' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Explore in Google AI Mode' })).not.toBeInTheDocument()
    expect(screen.getByText(/previous screen is optional/i)).toHaveTextContent(/fits at least in part/i)
    expect(screen.getByRole('heading', { name: 'A possible meaning of “tired”', exact: true })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByTestId('reflection-screen')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Explore further' })).toHaveFocus()

    await user.click(screen.getByRole('button', { name: 'Partly' }))
    await user.click(screen.getByRole('button', { name: 'Explore further' }))
    expect(screen.getByRole('link', { name: 'Explore in Google AI Mode' })).toBeInTheDocument()
  })

  it.each([['happy', 'sad'], ['sad', 'happy']])('gives %s and %s equal access to their own meanings', async (first, second) => {
    const user = userEvent.setup()
    renderReflection([result(first), result(second)], { route: 'words' })
    expect(screen.queryByText(`${first} description`)).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Partly' }))
    await user.click(screen.getByRole('button', { name: 'Explore further' }))
    expect(screen.getByRole('heading', { name: 'Possible meanings' })).toBeVisible()
    for (const word of [first, second]) {
      const label = screen.getByText(word, { selector: 'summary' })
      const description = screen.getByText(`${word} description`)
      expect(label).toBeVisible()
      expect(description).not.toBeVisible()
      await user.click(label)
      expect(description).toBeVisible()
    }
    expect(screen.getByText(`${first} description`)).toBeVisible()
    expect(screen.queryByText('More context')).not.toBeInTheDocument()
  })

  it('labels the only available description and omits empty result rows', async () => {
    const user = userEvent.setup()
    const withoutGuidance = { ...result('empty'), description: undefined }
    renderReflection([withoutGuidance, result('anxiety')])

    await user.click(screen.getByRole('button', { name: 'Explore further' }))
    expect(screen.queryByText('More context')).not.toBeInTheDocument()

    expect(screen.getAllByText('anxiety description')).toHaveLength(1)
    expect(screen.getByText('anxiety', { selector: 'summary' })).toBeVisible()
    expect(screen.queryByText('empty', { selector: 'summary' })).not.toBeInTheDocument()
    expect(screen.queryByText('empty:')).not.toBeInTheDocument()
  })

  it('shows only complete signals on a body observation without interpreting them', async () => {
    const chest = { ...somaticRegions.chest, selectedSensation: 'pressure', selectedIntensity: 1 }
    renderReflection([], { route: 'body', outcome: 'body-observation', selections: [chest, somaticRegions.stomach] })
    expect(screen.getByText('Pressure · Mild')).toBeVisible()
    expect(screen.getByRole('listitem')).toHaveTextContent('Chest')
    expect(screen.queryByRole('button', { name: en.reflectionScreen.exploreMore })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: en.reflectionScreen.yes })).not.toBeInTheDocument()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Change language' }))
    expect(screen.getByRole('listitem')).toHaveTextContent('Piept')
    expect(screen.getByText('Presiune · Ușoară')).toBeVisible()
  })

  it('shows complete body observations once, separate from potential needs and localized on demand', async () => {
    const user = userEvent.setup()
    const chest = { ...somaticRegions.chest, selectedSensation: 'warmth', selectedIntensity: 2 }
    const words = ['love', 'pride'].map(id => ({
      ...result(id, 'rest'), description: undefined, componentLabels: [chest.label],
    }))
    renderReflection(words, { route: 'body', selections: [chest, somaticRegions.stomach] })
    expect(screen.queryByText('Warmth · Moderate')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Explore further' }))
    await user.click(screen.getByText('More context'))
    expect(screen.getByText('Warmth · Moderate')).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Possible needs' })).toBeVisible()
    expect(screen.getAllByText(/Chest/)).toHaveLength(1)
    expect(screen.queryByText(/Stomach/)).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Change language' }))
    expect(screen.getByText('Piept')).toBeVisible()
    expect(screen.getByText('Căldură · Moderată')).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Nevoi posibile' })).toBeVisible()
    expect(screen.queryByText(/Warmth/)).not.toBeInTheDocument()
  })

  it('keeps needs and body regions in context, never as substitute meanings', async () => {
    const user = userEvent.setup()
    const withoutDescription = {
      ...result('tired', 'rest'), description: undefined, componentLabels: [{ en: 'Chest', ro: 'Piept' }],
    }
    renderReflection([withoutDescription, result('sad')], { route: 'body' })
    await user.click(screen.getByRole('button', { name: 'Explore further' }))
    expect(screen.queryByText('tired', { selector: 'summary' })).not.toBeInTheDocument()
    await user.click(screen.getByText('More context'))
    expect(screen.getByText('Chest', { exact: false })).toBeVisible()
    expect(screen.getByText(needOptions.rest.en, { selector: 'p' })).toBeVisible()
    expect(screen.getByText('sad description')).not.toBeVisible()
  })

  it('uses the same uncertainty and agency level in Romanian', () => {
    renderReflection([result('anxietate')], { language: 'ro' })
    expect(document.body.textContent?.match(/anxietate/g)).toHaveLength(1)
    expect(screen.getByText(ro.reflectionScreen.eyebrow)).toBeVisible()
    expect(screen.getByRole('group', { name: 'Ți se potrivește cuvântul?' })).toBeVisible()
  })

  it('omits need selection and saves no need when none are inferred', async () => {
    const user = userEvent.setup()
    const { onSave } = renderReflection([result('calm')])

    expect(screen.queryByRole('group', { name: 'What might help most right now?' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Done for now' }))

    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ selectedNeed: undefined }))
  })

  it('requires explicit consent before persisting the only inferred need', async () => {
    const user = userEvent.setup()
    const need = needOptions.rest
    const { onSave } = renderReflection([result('tired', 'rest')])
    await user.click(screen.getByRole('button', { name: 'Explore further' }))
    const option = screen.getByRole('button', { name: need.en })

    expect(option).toHaveAttribute('aria-pressed', 'false')
    await user.click(option)
    await user.click(screen.getByRole('button', { name: 'Done for now' }))

    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ selectedNeed: need.en }))
  })

  it('requires an explicit choice among deduplicated needs and allows clearing it', async () => {
    const user = userEvent.setup()
    const quiet = needOptions.rest
    const support = needOptions.support
    const { onSave } = renderReflection([result('tired', 'rest'), result('drained', 'rest'), result('sad', 'support')])
    await user.click(screen.getByRole('button', { name: 'Explore further' }))
    const quietOption = screen.getByRole('button', { name: quiet.en })
    const supportOption = screen.getByRole('button', { name: support.en })

    expect(screen.getAllByRole('button', { name: quiet.en })).toHaveLength(1)
    expect(quietOption).toHaveAttribute('aria-pressed', 'false')
    expect(supportOption).toHaveAttribute('aria-pressed', 'false')

    supportOption.focus()
    await user.keyboard('{Enter}')
    expect(supportOption).toHaveAttribute('aria-pressed', 'true')
    expect(quietOption).toHaveAttribute('aria-pressed', 'false')

    await user.click(supportOption)
    expect(supportOption).toHaveAttribute('aria-pressed', 'false')
    await user.click(quietOption)
    await user.click(screen.getByRole('button', { name: 'Try one small step' }))
    expect(screen.getByRole('heading', { name: 'Try one small step' })).toBeInTheDocument()
    expect(screen.getByText(`For your journal: ${quiet.en}`)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Done for now' }))

    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ selectedNeed: quiet.en }))
  })

  it('supports Romanian keyboard selection and save-disabled completion', async () => {
    const user = userEvent.setup()
    const second = needOptions.support
    const { onSave, onReturn } = renderReflection(
      [result('obosit', 'rest'), result('trist', 'support')],
      { language: 'ro', saveSessions: false },
    )
    await user.click(screen.getByRole('button', { name: 'Explorează mai mult' }))
    const option = screen.getByRole('button', { name: second.ro })

    option.focus()
    await user.keyboard('{Enter}')
    await user.click(screen.getByRole('button', { name: 'Gata pentru acum' }))

    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ selectedNeed: second.ro }))
    expect(onReturn).toHaveBeenCalledOnce()
  })

  it('keeps every need control behind tier-4 acknowledgement', async () => {
    const user = userEvent.setup()
    const need = needOptions.support
    renderReflection([result('despair', 'support')], { crisisTier: 'tier4' })

    expect(screen.queryByRole('group', { name: 'What might help most right now?' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Continue to reflection' }))

    expect(screen.getByRole('heading', { level: 2, name: 'despair' })).toHaveFocus()
    expect(screen.queryByRole('group', { name: 'What might help most right now?' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Explore further' }))
    expect(screen.getByRole('group', { name: 'What might help most right now?' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: need.en })).toHaveAttribute('aria-pressed', 'false')
  })

  it('keeps safety support ahead of visible storage feedback', () => {
    renderReflection([result('despair')], { crisisTier: 'tier4', saveState: 'saved' })

    const alert = screen.getByRole('alert')
    const saveStatus = screen.getByTestId('session-save-status')
    expect(alert).toHaveClass('crisis-message')
    expect(alert.closest('.crisis-banner')).toBeInTheDocument()
    expect(saveStatus).toHaveTextContent('Reflection saved. Everything below is optional.')
    expect(alert.compareDocumentPosition(saveStatus) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('clears inferred content and saves no inferred detail when the result is rejected', async () => {
    const user = userEvent.setup()
    const need = needOptions.rest
    const { onSave, onBack } = renderReflection([result('anxiety', 'rest')], { allowExternalAI: true })

    expect(screen.queryByRole('button', { name: need.en })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'No', exact: true }))

    expect(screen.getByRole('heading', { name: 'The result does not fit' })).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'What might help most right now?' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Try one small step' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Explore in Google AI Mode' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Revise my selection' }))
    expect(onBack).toHaveBeenCalledOnce()

    await user.click(screen.getByRole('button', { name: 'Finish without confirming this label' }))
    expect(onSave).toHaveBeenCalledWith({
      reflectionAnswer: 'no',
      selectedNeed: undefined,
      nextStep: undefined,
    })
  })

  it('explains a partial fit and saves only an explicitly chosen neutral step', async () => {
    const user = userEvent.setup()
    const { onSave } = renderReflection([result('anxiety')])

    await user.click(screen.getByRole('button', { name: 'Partly' }))
    expect(screen.getByText(en.reflectionScreen.singlePartlyHint)).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Explore further' }))
    await user.click(screen.getByRole('button', { name: 'Try one small step' }))

    expect(screen.queryByText(/approach what feels scary/i)).not.toBeInTheDocument()
    const keep = screen.getByRole('button', { name: 'Keep this step' })
    expect(keep).toBeDisabled()
    const chosenStep = 'Write down one observation without trying to solve it.'
    await user.click(screen.getByRole('button', { name: chosenStep }))
    expect(keep).toBeEnabled()
    await user.click(keep)

    expect(onSave).toHaveBeenCalledWith({
      reflectionAnswer: 'partly',
      selectedNeed: undefined,
      nextStep: chosenStep,
      nextStepId: 'write',
    })
  })

  it('does not treat a partial answer as permission to include every suggestion', async () => {
    const user = userEvent.setup()
    renderReflection([result('love'), result('gratitude')], { route: 'body', allowExternalAI: true })
    const click = (name: string) => user.click(screen.getByRole('button', { name }))
    await click('Some')
    await click('Explore further')
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(screen.getByText(/checking a word.*your reflection/i)).toBeVisible()
    await click('Back')
    await user.click(screen.getByRole('checkbox', { name: 'gratitude' }))
    await click('Explore further')
    const link = screen.getByRole('link', { name: en.analyze.exploreAI })
    expect(link).toHaveAccessibleDescription(/gratitude/)
    expect(link).not.toHaveAccessibleDescription(/love/)
    expect(new URL(link.getAttribute('href')!).searchParams.get('q')).toBe(en.analyze.aiPrompt.replace('{emotions}', 'gratitude'))
  })

  it('checks durable Google permission again when dragging a stale link', async () => {
    const user = userEvent.setup()
    renderReflection([result('calm')], { allowExternalAI: true })
    await user.click(screen.getByRole('button', { name: 'Yes' }))
    await user.click(screen.getByRole('button', { name: en.reflectionScreen.exploreMore }))
    const link = screen.getByRole('link')
    expect(fireEvent.dragStart(link)).toBe(true)
    storage.set('allowExternalAI', 'false')
    expect(fireEvent.dragStart(link)).toBe(false)
  })

  it.each(['Yes', 'Partly'])('keeps the single-word link after %s', async answer => {
    const user = userEvent.setup()
    renderReflection([result('calm')], { allowExternalAI: true })
    await user.click(screen.getByRole('button', { name: answer }))
    await user.click(screen.getByRole('button', { name: en.reflectionScreen.exploreMore }))
    expect(screen.getByRole('link')).toHaveAccessibleDescription(/calm/)
  })

  it('previews the complete unchanged Google question even for a partial fit', async () => {
    const user = userEvent.setup()
    renderReflection([result('anxiety')], { allowExternalAI: true })
    await user.click(screen.getByRole('button', { name: 'Partly' }))
    await user.click(screen.getByRole('button', { name: 'Explore further' }))

    const link = screen.getByRole('link', { name: 'Explore in Google AI Mode' })
    expect(screen.getByTestId(ACCEPTANCE_HOOKS.externalAiLink)).toBe(link)
    expect(link).toHaveAttribute('href', expect.stringContaining('https://www.google.com/search?udm=50&q='))
    const query = 'I feel anxiety. What does this emotion mean and how can I understand it better?'
    expect(screen.getByText(query)).toBeVisible()
    expect(link).toHaveAccessibleDescription(`You chose “Partly”. “I feel” is the standard wording for this search. ${en.analyze.aiDisclosure} ${query}`)
    expect(link).toHaveAttribute('href', `https://www.google.com/search?udm=50&q=${encodeURIComponent(query)}`)
    expect(screen.getByText(/not a substitute for professional support/i)).toBeInTheDocument()
  })

  it('does not present somatic scores as confidence in a word', () => {
    renderReflection([{
      ...result('grief'),
      matchStrength: { en: 'closer match', ro: 'potrivire mai apropiată' },
    }], { route: 'body' })

    expect(screen.getByText('grief')).toBeVisible()
    expect(screen.queryByText('closer match')).toBeNull()
  })

  it('keeps suggestions neutral and gated until acknowledgment', async () => {
    renderReflection([{
      ...result('grief'),
      matchStrength: { en: 'closer match', ro: 'potrivire mai apropiată' },
    }, result('sadness')], { route: 'body', crisisTier: 'tier4' })
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: en.reflectionScreen.acknowledge }))
    expect(screen.getByRole('group', { name: en.reflectionScreen.chooseWords })).toHaveFocus()
    expect(screen.getByRole('checkbox', { name: 'grief' })).not.toHaveAccessibleDescription()
    expect(screen.queryByText('closer match')).toBeNull()
    expect(screen.getByRole('checkbox', { name: 'sadness' })).not.toHaveAccessibleDescription()
  })

  it('exposes save completion through the stable native acceptance hook', () => {
    renderReflection([result('anxiety')], { saveState: 'saved' })

    expect(screen.getByTestId(ACCEPTANCE_HOOKS.sessionSaveStatus)).toHaveClass('is-saved')
  })

  it('localizes mismatch recovery in Romanian', async () => {
    const user = userEvent.setup()
    renderReflection([result('anxietate', 'support')], { language: 'ro' })

    await user.click(screen.getByRole('button', { name: 'Nu', exact: true }))
    expect(screen.getByRole('heading', { name: 'Rezultatul nu se potrivește' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Încheie fără să confirmi această etichetă' })).toBeInTheDocument()
  })

  it('locks the submitted step until persistence finishes', async () => {
    const pending = deferred<ReflectionSaveOutcome>()
    const user = userEvent.setup()
    const { onSave, onReturn } = renderReflection([result('calm')], { onSave: vi.fn(() => pending.promise) })
    const t = en.reflectionScreen
    for (const name of [t.exploreMore, t.nextStep, t.stepPause, t.keepStep]) await user.click(button(name))
    await user.click(button(t.stepWrite))
    expect(button(t.stepPause)).toHaveAttribute('aria-pressed', 'true')
    for (const option of screen.getByRole('group', { name: t.nextStepChoicePrompt }).querySelectorAll('button')) {
      expect(option).toBeDisabled()
    }
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ nextStepId: 'pause' }))
    await act(async () => pending.resolve('saved'))
    expect(onReturn).toHaveBeenCalledOnce()
  })

  it('shows pending state, waits for persistence, and blocks duplicate submission', async () => {
    const pending = deferred<ReflectionSaveOutcome>()
    const onSave = vi.fn(() => pending.promise)
    const { onReturn } = renderReflection([result('calm')], { onSave })
    const done = screen.getByRole('button', { name: 'Done for now' })

    act(() => {
      done.click()
      done.click()
    })

    expect(onSave).toHaveBeenCalledOnce()
    expect(screen.getByTestId('reflection-screen')).toHaveAttribute('aria-busy', 'true')
    expect(screen.getByRole('button', { name: 'Finishing…' })).toBeDisabled()
    expect(screen.queryByTestId('reflection-close-screen')).not.toBeInTheDocument()

    await act(async () => pending.resolve('saved'))
    expect(onReturn).toHaveBeenCalledOnce()
  })

  it('retries the same reflection after a local save failure', async () => {
    const user = userEvent.setup()
    const save = vi.fn()
      .mockRejectedValueOnce(new Error('IndexedDB unavailable'))
      .mockResolvedValueOnce('saved' as const)
    const { onSave, onReturn } = renderReflection([result('calm')], { onSave: save })

    await user.click(screen.getByRole('button', { name: 'Done for now' }))
    expect(await screen.findByRole('heading', { name: 'The latest details were not saved' })).toBeInTheDocument()
    expect(screen.getByText(/nothing was sent online/i)).toBeInTheDocument()
    expect(screen.queryByTestId('reflection-close-screen')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Try saving again' }))
    expect(onReturn).toHaveBeenCalledOnce()
    expect(onSave).toHaveBeenCalledTimes(2)
    expect(onSave.mock.calls[1][0]).toEqual(onSave.mock.calls[0][0])
  })

  it('allows continuing after failure without claiming the reflection was saved', async () => {
    const user = userEvent.setup()
    const { onReturn } = renderReflection(
      [result('calm')],
      { language: 'ro', onSave: () => Promise.reject(new Error('IndexedDB unavailable')) },
    )

    await user.click(screen.getByRole('button', { name: 'Gata pentru acum' }))
    expect(await screen.findByRole('heading', { name: 'Ultimele detalii nu au fost salvate' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Încheie fără aceste detalii' }))

    expect(onReturn).toHaveBeenCalledOnce()
  })

  it.each([
    ['disabled', true, en.reflectionScreen.changesNotSaved],
    ['disabled', false, null],
    ['removed', true, en.reflectionScreen.removed],
    ['saved', true, null],
  ] as const)('shows the correct journal notice in exploration and step (%s, captured=%s)', async (saveState, sessionCaptured, message) => {
    const user = userEvent.setup()
    renderReflection([result('calm', 'grounding')], { saveState, sessionCaptured })
    for (const name of [en.reflectionScreen.exploreMore, en.reflectionScreen.nextStep]) {
      await user.click(screen.getByRole('button', { name }))
      const notice = screen.queryByTestId('session-save-status')
      if (message) {
        expect(notice).toHaveAttribute('role', 'status')
        expect(notice).toHaveTextContent(message)
      } else expect(notice).toBeNull()
    }
  })

  it('makes early local capture explicit and lets the user retry it', async () => {
    const user = userEvent.setup()
    const { onRetryBaseSave } = renderReflection([result('calm')], {
      saveState: 'error',
      sessionCaptured: false,
    })

    expect(screen.getByRole('alert')).toHaveTextContent('Your latest changes have not been saved yet')
    await user.click(screen.getByRole('button', { name: 'Try saving again' }))
    expect(onRetryBaseSave).toHaveBeenCalledOnce()
    expect(screen.getByTestId('session-save-status')).toHaveFocus()
  })
})
