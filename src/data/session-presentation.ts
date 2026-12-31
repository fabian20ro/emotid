import type { Session } from './types'
import { describePlacement } from '../models/dimensional/placement'
import type { Strings } from '../context/language-context'
import { formatResultLabel, type LabelContext } from './result-label'
import { getCanonicalEmotion } from '../models/catalog'
import type { AnalysisResult } from '../models/types'
import { getExplicitFit, getResultRelationship, getSessionResults } from './session-policy'
import { isNamedRoute, isSuggestionGroup } from './fit-scope'

export type DisplayLanguage = 'ro' | 'en'

export function getEmotionDisplayLabel(
  emotion: Pick<AnalysisResult, 'id' | 'label'>,
  language: DisplayLanguage,
  context?: LabelContext,
): string {
  const label = getCanonicalEmotion(emotion.id)?.label[language] ?? emotion.label[language]
  return formatResultLabel(label, language, context)
}

export function getDetailRelationship(session: Session) {
  const relationship = getResultRelationship(session)
  // Preserve the softer pre-categorical wording, not inferred checkbox answers or group prompts.
  if (relationship === 'rejected' && !session.categoricalNo && getExplicitFit(session) === 'no'
    && !(session.explicitFit && isSuggestionGroup(session, session.selectedResultIds))) return 'legacyNo'
  // An answer about the set does not establish which individual suggestions fit.
  if (relationship === 'partial' && isSuggestionGroup(session, session.selectedResultIds)) return 'groupPartial'
  return relationship
}

export function getJournalRelationship(session: Session) {
  const relationship = getDetailRelationship(session)
  return relationship === 'named' && session.results.length > 1 ? 'chosen' : relationship
}

export function getSessionResultHeading(
  session: Session,
  language: DisplayLanguage,
  rejectedTemplate: string,
  initialChoice: string,
  dimensional: Strings['dimensional'],
): string {
  if (session.placement) return describePlacement(session.placement, dimensional).summary
  if (session.outcome === 'body-observation') return session.selections.map((item) => item.label[language]).join(', ')
  const results = session.selectedResultIds?.length === 0 ? session.results : getSessionResults(session)
  const visible = results.slice(0, 3)
  let result = visible
    .map((item) => getEmotionDisplayLabel(item, language, session.entryRoute))
    .join(', ')
  const relationship = getResultRelationship(session)
  if (results.length > visible.length) {
    result += ` +${results.length - visible.length}`
  }
  return relationship === 'rejected'
    ? (isNamedRoute(session.entryRoute) ? initialChoice : rejectedTemplate).replace('{result}', result)
    : result
}
