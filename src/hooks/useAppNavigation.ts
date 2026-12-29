import { useCallback, useEffect, useRef, useState } from 'react'
import type { AppDestination, BodyStep, GuideStep } from '../navigation/types'
import {
  createBrowserHistoryState,
  createNavigationId,
  readNavigationSnapshot,
  type AppNavigationSnapshot,
} from '../navigation/history-state'

const ROOT: AppDestination = { name: 'today' }

export function useAppNavigation() {
  const [snapshot, setSnapshot] = useState<AppNavigationSnapshot>(() => {
    const state = window.history.state
    const retry = state?.emotIdRetrySettings === true && readNavigationSnapshot(state)
    if (retry && retry.stack.length > 1 && retry.stack.at(-1)?.name === 'settings') return retry
    return { navigationId: createNavigationId(), stack: [ROOT] }
  })
  const snapshotRef = useRef(snapshot)
  const returningToRegions = useRef<number | null>(null)

  const writeHistory = useCallback((next: AppNavigationSnapshot, mode: 'push' | 'replace') => {
    const state = createBrowserHistoryState(next, window.history.state)
    if (mode === 'push') window.history.pushState(state, '')
    else window.history.replaceState(state, '')
    snapshotRef.current = next
    setSnapshot(next)
  }, [])

  useEffect(() => {
    const state = createBrowserHistoryState(snapshotRef.current, window.history.state)
    delete state.emotIdRetrySettings
    window.history.replaceState(state, '')
    const onPopState = (event: PopStateEvent) => {
      const restored = readNavigationSnapshot(event.state)
      const current = snapshotRef.current
      const parentDepth = returningToRegions.current
      returningToRegions.current = null
      if (restored?.navigationId === current.navigationId) {
        if (restored.stack.length === parentDepth) {
          writeHistory({ ...restored, stack: [...restored.stack, { name: 'check-in', route: 'body' }] }, 'push')
          return
        }
        snapshotRef.current = restored
        setSnapshot(restored)
        return
      }
      window.history.replaceState(createBrowserHistoryState(current, event.state), '')
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [writeHistory])

  const navigate = useCallback((destination: AppDestination) => {
    const current = snapshotRef.current
    writeHistory({ ...current, stack: [...current.stack, destination] }, 'push')
  }, [writeHistory])

  const changeGuideStep = useCallback((guideStep: GuideStep) => {
    const { stack } = snapshotRef.current
    const current = stack.at(-1)
    if (current?.name !== 'arrival' || (current.guideStep ?? 'body') === guideStep) return
    // Reuse the method list when it was the entry point into the guide.
    if (guideStep === 'closed') {
      const list = stack.findIndex(entry => entry.name === 'arrival' && entry.guideStep === 'closed')
      if (list >= 0) return window.history.go(list + 1 - stack.length)
    }
    navigate({ name: 'arrival', guideStep })
  }, [navigate])

  const changeBodyStep = useCallback((step: BodyStep) => {
    if (returningToRegions.current !== null) return
    const { stack } = snapshotRef.current
    const current = stack.at(-1)
    if (current?.name !== 'check-in' || current.route !== 'body') return
    if (step === 'region') {
      // Re-enter from the parent so Forward cannot reopen a discarded or committed draft.
      const parentDepth = stack.findIndex(entry =>
        entry.name === 'check-in' && entry.route === 'body' && !entry.bodyStep)
      if (parentDepth < 1) return
      returningToRegions.current = parentDepth
      window.history.go(parentDepth - stack.length)
    } else if ((!current.bodyStep && step === 'sensation') ||
      (current.bodyStep === 'sensation' && step === 'intensity')) {
      navigate({ name: 'check-in', route: 'body', bodyStep: step })
    }
  }, [navigate])

  const replace = useCallback((destination: AppDestination) => {
    const current = snapshotRef.current
    writeHistory({ ...current, stack: [...current.stack.slice(0, -1), destination] }, 'replace')
  }, [writeHistory])

  const reset = useCallback((destination: AppDestination) => {
    writeHistory({ navigationId: createNavigationId(), stack: [destination] }, 'replace')
  }, [writeHistory])

  const back = useCallback(() => {
    if (snapshotRef.current.stack.length <= 1 || returningToRegions.current !== null) return
    window.history.back()
  }, [])

  const leaveMissingSession = useCallback(() => {
    const { stack } = snapshotRef.current
    if (stack.at(-1)?.name !== 'session') return
    if (stack.at(-2)?.name === 'journal') back()
    else replace({ name: 'journal' })
  }, [back, replace])

  const stack = snapshot.stack

  const retrySettings = useCallback(() => {
    // Reload clears the rejected lazy import. Only this history entry opts in.
    window.history.replaceState({ ...window.history.state, emotIdRetrySettings: true }, '')
    window.location.reload()
  }, [])

  return {
    destination: stack[stack.length - 1],
    canGoBack: stack.length > 1,
    leaveMissingSession,
    retrySettings,
    changeBodyStep,
    changeGuideStep,
    navigate,
    replace,
    reset,
    back,
  }
}
