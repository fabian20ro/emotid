import type { Session } from './types'
import type { AnalysisResult } from '../models/types'

export type ResultRelationship = 'named' | 'chosen' | 'suggested' | 'fit' | 'partial' | 'rejected' | 'legacy' | 'observation' | 'affectObservation'

export function isNamedRoute(route: Session['entryRoute']): boolean {
  return route === 'quick' || route === 'words'
}

// Older versions wrote a count-based answer on every checkbox change.
// Only suppress answers indistinguishable from that automatic value.
export function getExplicitFit(session: Session): Session['reflectionAnswer'] {
  const { selectedResultIds, reflectionAnswer } = session
  if (!selectedResultIds || session.explicitFit) return reflectionAnswer
  const inferred = !selectedResultIds.length ? 'no'
    : selectedResultIds.length === session.results.length ? 'yes' : 'partly'
  return reflectionAnswer === inferred ? undefined : reflectionAnswer
}

export function getResultRelationship(session: Session): ResultRelationship {
  if (session.outcome === 'body-observation') return 'observation'
  if (session.placement) return 'affectObservation'
  const answer = getExplicitFit(session)
  if (session.selectedResultIds?.length === 0) return answer ? 'rejected' : 'suggested'
  if (answer === 'yes') return 'fit'
  if (answer === 'partly') return 'partial'
  if (answer === 'no') return 'rejected'
  if (session.selectedResultIds?.length) return 'chosen'
  if (isNamedRoute(session.entryRoute)) return 'named'
  if (session.entryRoute) return 'suggested'
  return 'legacy'
}

export function getSessionResults(session: Pick<Session, 'selectedResultIds' | 'results'>): AnalysisResult[] {
  return session.selectedResultIds === undefined ? session.results
    : session.results.filter((result) => session.selectedResultIds!.includes(result.id))
}

export function isSessionEligibleForPatterns(session: Session): boolean {
  const relationship = getResultRelationship(session)
  if (relationship === 'rejected' || session.outcome || session.placement) return false
  if (session.selectedResultIds !== undefined) return session.selectedResultIds.length > 0
  return relationship === 'named' || relationship === 'fit' || relationship === 'legacy'
}
