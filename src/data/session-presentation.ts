import type { Session } from './types'
import { formatResultLabel, type LabelContext } from './result-label'
import { getCanonicalEmotion } from '../models/catalog'
import type { AnalysisResult } from '../models/types'
import { getResultRelationship, getSessionResults, isNamedRoute } from './session-policy'

export type DisplayLanguage = 'ro' | 'en'

export function getEmotionDisplayLabel(
  emotion: Pick<AnalysisResult, 'id' | 'label'>,
  language: DisplayLanguage,
  context?: LabelContext,
): string {
  const label = getCanonicalEmotion(emotion.id)?.label[language] ?? emotion.label[language]
  return formatResultLabel(label, language, context)
}

export function getJournalRelationship(session: Session) {
  const relationship = getResultRelationship(session)
  return relationship === 'named' && session.results.length > 1 ? 'chosen' : relationship
}

export function getSessionResultHeading(
  session: Session,
  language: DisplayLanguage,
  rejectedTemplate: string,
  initialChoice: string,
): string {
  if (session.outcome === 'body-observation') return session.selections.map((item) => item.label[language]).join(', ')
  const result = (session.selectedResultIds?.length === 0 ? session.results : getSessionResults(session))
    .slice(0, 3)
    .map((item) => getEmotionDisplayLabel(item, language, session.entryRoute))
    .join(', ')
  return getResultRelationship(session) === 'rejected'
    ? (isNamedRoute(session.entryRoute) ? initialChoice : rejectedTemplate).replace('{result}', result)
    : result
}
