import type { Session } from './types'

export function isNamedRoute(route: Session['entryRoute']): boolean {
  return route === 'quick' || route === 'words'
}

export function isSuggestionGroup(session: Session, selectedIds: Session['selectedResultIds']) {
  return session.entryRoute !== undefined && !isNamedRoute(session.entryRoute)
    && session.results.length > 1 && selectedIds === undefined
}
