import { expect, it } from 'vitest'
import { addReflectionDetail, createSession } from '../data/session'
import { buildCheckInCompletion } from '../features/check-in/workflow/build-completion'
import { decodeSessions } from '../data/record-validation'
import { getExplicitFit, getSessionResults, isSessionEligibleForPatterns } from '../data/session-policy'
import { getJournalSummary } from '../data/journal-evidence'

const results = ['love', 'pride', 'tenderness', 'gratitude'].map((id) => ({
  id, label: { en: id, ro: id }, color: '#000000', valence: 0.6,
}))
const base = createSession(buildCheckInCompletion({ route: 'body', modelId: 'somatic', selections: [results[0]], results }))

it('marks only new individual No answers and removes the marker on revision', () => {
  const no = { reflectionAnswer: 'no' as const }
  const individual = addReflectionDetail(base, { ...no, selectedResultIds: ['love'] })
  expect(decodeSessions([individual])[0].categoricalNo).toBe(true)
  expect(addReflectionDetail(base, no).categoricalNo).toBeUndefined()
  expect(addReflectionDetail(base, { ...no, selectedResultIds: [] }).categoricalNo).toBeUndefined()
  expect(addReflectionDetail(individual, {}).categoricalNo).toBeUndefined()
  expect(addReflectionDetail(individual, { reflectionAnswer: 'yes' }).categoricalNo).toBeUndefined()
  expect(() => decodeSessions([{ ...individual, reflectionAnswer: 'yes' }])).toThrow()
})

it('marks new group answers without changing single, named or legacy empty-selection records', () => {
  const answer = { reflectionAnswer: 'yes' as const }
  expect(addReflectionDetail(base, answer).explicitFit).toBe(true)
  expect(addReflectionDetail({ ...base, results: [results[0]] }, answer).explicitFit).toBeUndefined()
  expect(addReflectionDetail({ ...base, entryRoute: 'words' }, answer).explicitFit).toBeUndefined()
  expect(addReflectionDetail(base, { ...answer, selectedResultIds: [] }).explicitFit).toBeUndefined()
})

it('distinguishes explicit fit from old automatic values after decoding', () => {
  const detail = { reflectionAnswer: 'partly' as const, selectedResultIds: ['gratitude'] }
  const [old, current] = decodeSessions([{ ...base, ...detail }, addReflectionDetail(base, detail)])
  expect(getExplicitFit(old)).toBeUndefined()
  expect(getExplicitFit(current)).toBe('partly')
  expect(addReflectionDetail(current, { selectedResultIds: ['love'] }).explicitFit).toBeUndefined()
  expect(() => decodeSessions([{ ...old, explicitFit: 'true' }])).toThrow()
})

it('keeps partial words in detail and body observations without unlocking word summaries', () => {
  const choice = { selectedResultIds: ['gratitude'] }
  const firstTwo = ['a', 'b'].map(id => addReflectionDetail({ ...base, id }, choice))
  const [partial] = decodeSessions([addReflectionDetail(base, { ...choice, reflectionAnswer: 'partly' })])
  expect(getSessionResults(partial).map(word => word.id)).toEqual(['gratitude'])
  const summary = getJournalSummary([...firstTwo, partial])
  expect(summary.evidence).toEqual({ vocabulary: false, valence: false, somatic: true })
  expect(summary.somatic.totalSomaticSessions).toBe(3)
  expect(summary.vocab.topActiveEmotions[0].count).toBe(2)
  expect(summary.valence).toMatchObject({ entries: 2, total: 2 })

  const confirmed = addReflectionDetail(partial, { ...choice, reflectionAnswer: 'yes' })
  expect(getJournalSummary([...firstTwo, confirmed]).evidence).toEqual({
    vocabulary: true, valence: true, somatic: true,
  })
})

it.each([undefined, 'partly'] as const)('counts only explicitly chosen words with fit %s', reflectionAnswer => {
  const session = { ...base, reflectionAnswer, selectedResultIds: ['gratitude'] }
  expect(decodeSessions([session])).toEqual([session])
  expect(session.results).toHaveLength(4)
  expect(getSessionResults(session).map((result) => result.id)).toEqual(['gratitude'])
  expect(isSessionEligibleForPatterns(session)).toBe(true)
  const { vocab, valence } = getJournalSummary([session])
  expect(vocab.topActiveEmotions.map((result) => result.id)).toEqual(['gratitude'])
  expect(valence.total).toBe(1)
})

it.each([
  { selected: undefined },
  { selected: ['gratitude'] },
  { selected: results.map(item => item.id) },
])('withdrawal keeps only independently selected words for patterns: $selected', ({ selected }) => {
  const confirmed = addReflectionDetail(base, { reflectionAnswer: 'yes', selectedResultIds: selected })
  const [withdrawn] = decodeSessions([addReflectionDetail(confirmed, { selectedResultIds: selected })])
  expect(withdrawn.reflectionAnswer).toBeUndefined()
  expect(withdrawn.explicitFit).toBeUndefined()
  expect(withdrawn.selectedResultIds).toEqual(selected)
  expect(isSessionEligibleForPatterns(withdrawn)).toBe(!!selected)
  const { valence } = getJournalSummary([withdrawn])
  expect(valence.entries).toBe(selected ? 1 : 0)
  expect(valence.total).toBe(selected?.length ?? 0)
})

it('distinguishes untouched, none, rejected and legacy global answers', () => {
  expect(isSessionEligibleForPatterns(base)).toBe(false)
  expect(isSessionEligibleForPatterns({ ...base, reflectionAnswer: 'partly' })).toBe(false)
  expect(isSessionEligibleForPatterns({ ...base, reflectionAnswer: 'yes' })).toBe(true)
  expect(isSessionEligibleForPatterns({ ...base, reflectionAnswer: 'yes', selectedResultIds: [] })).toBe(false)
  expect(isSessionEligibleForPatterns({ ...base, reflectionAnswer: 'no', selectedResultIds: ['gratitude'] })).toBe(false)
})

it('rejects unknown, duplicate and malformed accepted IDs', () => {
  for (const selectedResultIds of [['unknown'], ['gratitude', 'gratitude'], [4], 'gratitude']) {
    expect(() => decodeSessions([{ ...base, selectedResultIds }])).toThrow()
  }
})
