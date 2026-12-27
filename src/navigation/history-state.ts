import type { AppDestination } from './types'

const HISTORY_STATE_KEY = 'emotIdNavigation'

export interface AppNavigationSnapshot {
  navigationId: string
  stack: AppDestination[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isAppDestination(value: unknown): value is AppDestination {
  if (!isRecord(value) || typeof value.name !== 'string') return false

  switch (value.name) {
    case 'today':
    case 'explore':
    case 'journal':
    case 'settings':
    case 'privacy':
    case 'support':
    case 'granularity':
      return true
    case 'reflection':
      return (value.view === undefined || value.view === 'result' || value.view === 'exploration' || value.view === 'step' || value.view === 'revise')
        && (value.sessionId === undefined || typeof value.sessionId === 'string')
    case 'arrival':
      return value.guideStep === undefined || value.guideStep === 'closed' || value.guideStep === 'body' || value.guideStep === 'placement'
    case 'chain':
      return (value.view === undefined || value.view === 'entries')
        && (value.entryId === undefined || (value.view === 'entries' && typeof value.entryId === 'string' && value.entryId.length > 0))
    case 'check-in':
      if (value.bodyStep !== undefined) {
        return value.route === 'body' && (value.bodyStep === 'sensation' || value.bodyStep === 'intensity')
      }
      return value.route === 'body' || value.route === 'affect' || value.route === 'words' || value.route === 'plutchik'
    case 'session':
      return typeof value.sessionId === 'string'
    default:
      return false
  }
}

export function createNavigationId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `${Date.now()}-${Math.random()}`
}

export function createBrowserHistoryState(
  snapshot: AppNavigationSnapshot,
  currentState: unknown,
): Record<string, unknown> {
  const base = isRecord(currentState) ? currentState : {}
  return { ...base, [HISTORY_STATE_KEY]: snapshot }
}

export function readNavigationSnapshot(state: unknown): AppNavigationSnapshot | null {
  if (!isRecord(state)) return null
  const snapshot = state[HISTORY_STATE_KEY]
  if (!isRecord(snapshot) || typeof snapshot.navigationId !== 'string' || !Array.isArray(snapshot.stack)) {
    return null
  }
  if (snapshot.stack.length === 0 || !snapshot.stack.every(isAppDestination)) return null
  return {
    navigationId: snapshot.navigationId,
    stack: snapshot.stack,
  }
}
