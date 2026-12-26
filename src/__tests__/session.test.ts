import { afterEach, describe, expect, it, vi } from 'vitest'
import en from '../i18n/en.json'
import { addReflectionDetail, createSession } from '../data/session'
import { getEmotionDisplayLabel, getSessionResultHeading } from '../data/session-presentation'
import { getResultRelationship, isSessionEligibleForPatterns } from '../data/session-policy'
import type { AnalysisResult, BaseEmotion } from '../models/types'
import { buildCheckInCompletion } from '../features/check-in/workflow/build-completion'

const emotion: BaseEmotion = {
  id: 'happy',
  label: { en: 'Happy', ro: 'Fericit' },
  color: '#ffe066',
}

const result: AnalysisResult = {
  id: 'happy',
  label: emotion.label,
  color: emotion.color,
}

describe('session mapping', () => {
  afterEach(() => vi.restoreAllMocks())

  it('formats Romanian body suggestions without rewriting stored or English labels', () => {
    const session = createSession(buildCheckInCompletion({
      route: 'body', modelId: 'somatic', selections: [],
      results: [
        { ...result, id: 'love', label: { en: 'love', ro: 'iubire' } },
        { ...result, id: 'tenderness', label: { en: 'Tenderness', ro: 'Tandrețe' } },
      ],
    }))
    expect(getSessionResultHeading(session, 'ro', '', '')).toBe('iubire, tandrețe')
    expect(getSessionResultHeading(session, 'en', '', '')).toBe('love, Tenderness')
    expect(session.results[1].label.ro).toBe('Tandrețe')
  })

  it('uses current canonical copy for historical results with a stored fallback', () => {
    expect(getEmotionDisplayLabel({ id: 'repelled', label: { en: 'Repelled', ro: 'Respins' } }, 'ro')).toBe('Repulsie')
    expect(getEmotionDisplayLabel({ id: 'rejected', label: { en: 'Rejected', ro: 'Respins' } }, 'ro')).toBe('Respins')
    expect(getEmotionDisplayLabel({ id: 'repelled', label: { en: 'Repelled', ro: 'Respins' } }, 'en')).toBe('Repelled')
    expect(getEmotionDisplayLabel({
      id: 'overwhelmed',
      label: { ro: 'Coplesit', en: 'Overwhelmed' },
    }, 'ro')).toBe('Copleșit')
    expect(getEmotionDisplayLabel({
      id: 'legacy-custom',
      label: { ro: 'Etichetă veche', en: 'Legacy label' },
    }, 'ro')).toBe('Etichetă veche')
  })

  it('keeps one identity while optional reflection details are added', () => {
    vi.spyOn(crypto, 'randomUUID').mockReturnValue('session-id')
    vi.spyOn(Date, 'now').mockReturnValue(1234)
    const base = createSession(buildCheckInCompletion({
      route: 'words',
      modelId: 'wheel',
      selections: [emotion],
      results: [result],
    }))
    const enriched = addReflectionDetail(base, {
      reflectionAnswer: 'yes',
      selectedNeed: 'rest',
      selectedNeedId: 'rest',
      nextStep: 'Pause',
      nextStepId: 'pause',
    })

    expect(base).toMatchObject({ id: 'session-id', timestamp: 1234, entryRoute: 'words' })
    expect(enriched).toMatchObject({
      id: base.id,
      timestamp: base.timestamp,
      reflectionAnswer: 'yes',
      selectedNeed: 'rest',
      selectedNeedId: 'rest',
      nextStep: 'Pause',
      nextStepId: 'pause',
    })
    expect(base.reflectionAnswer).toBeUndefined()
    expect(addReflectionDetail(enriched, { reflectionAnswer: 'no' })).toMatchObject({
      selectedNeedId: undefined, nextStepId: undefined, selectedNeed: undefined, nextStep: undefined,
    })
  })

  it('distinguishes chosen words from unconfirmed generated suggestions', () => {
    const chosen = createSession(buildCheckInCompletion({
      route: 'words',
      modelId: 'wheel',
      selections: [emotion],
      results: [result],
    }), { id: 'chosen', timestamp: 1 })
    const suggested = { ...chosen, id: 'suggested', entryRoute: 'affect' as const }

    expect(getResultRelationship(chosen)).toBe('named')
    expect(getResultRelationship(suggested)).toBe('suggested')
    expect(getResultRelationship({ ...suggested, reflectionAnswer: 'no' })).toBe('rejected')
    expect(isSessionEligibleForPatterns(chosen)).toBe(true)
    expect(isSessionEligibleForPatterns(suggested)).toBe(false)
    expect(isSessionEligibleForPatterns({ ...suggested, reflectionAnswer: 'partly' })).toBe(false)
    expect(isSessionEligibleForPatterns({ ...suggested, reflectionAnswer: 'yes' })).toBe(true)
    for (const answer of ['yes', 'partly', 'no'] as const) {
      const withChoices = addReflectionDetail(suggested, { reflectionAnswer: answer, selectedNeedId: 'rest', nextStepId: 'pause' })
      expect(isSessionEligibleForPatterns(withChoices)).toBe(answer === 'yes')
    }
  })

  it.each([[3, ''], [4, ' +1'], [5, ' +2']] as const)('counts hidden rejected words at %i without confirming them', (count, suffix) => {
    const results = ['one', 'two', 'three', 'four', 'five'].slice(0, count).map(label => ({
      id: 'legacy-' + label, label: { en: label, ro: label }, color: '#000',
    }))
    const session = addReflectionDetail(createSession(buildCheckInCompletion({
      route: 'words', modelId: 'wheel', selections: [emotion], results,
    })), { reflectionAnswer: 'no' })
    expect(getSessionResultHeading(session, 'en', '', 'Initial choice: {result}', en.dimensional))
      .toBe('Initial choice: one, two, three' + suffix)
    expect(isSessionEligibleForPatterns(session)).toBe(false)
  })

  it('presents rejected results as suggestions without changing other result headings', () => {
    const named = createSession(buildCheckInCompletion({
      route: 'words',
      modelId: 'wheel',
      selections: [emotion],
      results: [result],
    }), { id: 'named', timestamp: 1 })
    const rejected = { ...named, entryRoute: 'affect' as const, reflectionAnswer: 'no' as const }

    expect(getSessionResultHeading(named, 'en', 'Suggested result: {result}', 'Initial choice: {result}')).toBe('Happy')
    expect(getSessionResultHeading(rejected, 'en', 'Suggested result: {result}', 'Initial choice: {result}')).toBe('Suggested result: Happy')
    expect(getSessionResultHeading(rejected, 'ro', 'Rezultat sugerat: {result}', 'Alegerea inițială: {result}')).toBe('Rezultat sugerat: Fericit')

    const fourResults = {
      ...rejected,
      results: ['one', 'two', 'three', 'four'].map((label) => ({
        id: `legacy-${label}`,
        label: { en: label, ro: label },
        color: '#000',
      })),
    }
    expect(getSessionResultHeading(fourResults, 'en', 'Suggested result: {result}', 'Initial choice: {result}'))
      .toBe('Suggested result: one, two, three +1')
    for (const reflectionAnswer of ['yes', 'partly', undefined] as const) {
      expect(getSessionResultHeading({ ...fourResults, reflectionAnswer }, 'en', '', ''))
        .toBe('one, two, three +1')
    }
    expect(getSessionResultHeading({ ...fourResults, selectedResultIds: [] }, 'en', '{result}', ''))
      .toBe('one, two, three +1')
    const group = { ...fourResults, reflectionAnswer: 'partly' as const }
    expect(getSessionResultHeading({ ...named, results: fourResults.results }, 'en', '', ''))
      .toBe('one, two, three +1')
    expect(getSessionResultHeading(group, 'en', '', '')).toBe('one, two, three +1')
    expect(getSessionResultHeading({ ...group, results: group.results.slice(0, 3) }, 'en', '', ''))
      .toBe('one, two, three')
    expect(getSessionResultHeading({ ...group, selectedResultIds: ['legacy-one'] }, 'en', '', ''))
      .toBe('one')
  })
})
