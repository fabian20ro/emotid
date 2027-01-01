import { lazy, useCallback, useEffect, useMemo, useRef, useState, type ComponentProps } from 'react'
import { usePrivateDisclosure } from './hooks/usePrivateDisclosure'
import { ScreenHeader } from './components/ScreenHeader'
import { AppShell } from './components/AppShell'
import { StorageBoundary } from './components/StorageBoundary'
import { Onboarding } from './components/Onboarding'
import { LazyRouteBoundary, RouteLoading } from './components/LazyRouteBoundary'
import { TodayScreen, type QuickChoice } from './screens/TodayScreen'
import { useAppNavigation } from './hooks/useAppNavigation'
import { useSessionHistory } from './hooks/useSessionHistory'
import { useHistoryPage } from './hooks/useHistoryPage'
import { useChainAnalysis } from './hooks/useChainAnalysis'
import { useChainDraft } from './hooks/useChainDraft'
import type { PracticeDraft } from './components/GranularityTraining'
import { useLanguage } from './context/LanguageContext'
import { storage } from './data/storage'
import { usePrivacyPreference } from './hooks/usePrivacyPreference'
import { sessionHistory } from './data/session-repo'
import { exerciseHistory } from './data/chain-analysis-repo'
import type { AnalysisResult, BaseEmotion } from './models/types'
import type { AppDestination, CheckInRoute, AppTab } from './navigation/types'
import { preloadCheckInFeature } from './features/check-in/registry'
import { useCheckInWorkflow } from './features/check-in/workflow/useCheckInWorkflow'
import { CheckInDraftContext } from './features/check-in/workflow/draft'

const CheckInFlowHost = lazy(async () => {
  const module = await import('./features/check-in/workflow/CheckInFlowHost')
  return { default: module.CheckInFlowHost }
})

const ExploreScreen = lazy(async () => {
  const module = await import('./screens/ExploreScreen')
  return { default: module.ExploreScreen }
})
const JournalScreen = lazy(async () => {
  const module = await import('./screens/JournalScreen')
  return { default: module.JournalScreen }
})
const SessionDetailScreen = lazy(async () => {
  const module = await import('./screens/SessionDetailScreen')
  return { default: module.SessionDetailScreen }
})
const SettingsScreen = lazy(async () => {
  const module = await import('./screens/SettingsScreen')
  return { default: module.SettingsScreen }
})
const PrivacyDataScreen = lazy(async () => {
  const module = await import('./screens/PrivacyDataScreen')
  return { default: module.PrivacyDataScreen }
})
const SupportScreen = lazy(async () => {
  const module = await import('./screens/SupportScreen')
  return { default: module.SupportScreen }
})
const GranularityTraining = lazy(async () => {
  const module = await import('./components/GranularityTraining')
  return { default: module.GranularityTraining }
})

type ExerciseModule = typeof import('./components/ChainAnalysis')
let loadedExercise: ExerciseModule | undefined

// Commit on import resolution instead of waiting for a Suspense retry after navigation.
function ChainAnalysis(props: ComponentProps<ExerciseModule['ChainAnalysis']>) {
  const [module, setModule] = useState(() => loadedExercise)
  const [error, setError] = useState<Error>()
  useEffect(() => {
    if (module) return
    let active = true
    void import('./components/ChainAnalysis').then(
      loaded => {
        loadedExercise = loaded
        if (active) setModule(loaded)
      },
      cause => { if (active) setError(new Error('Exercise import failed', { cause })) },
    )
    return () => { active = false }
  }, [module])
  if (error) throw error
  return module ? <module.ChainAnalysis {...props} /> : <RouteLoading />
}

export default function App() {
  return <StorageBoundary><AppContent /></StorageBoundary>
}

function useJournalCheckPending(destination: AppDestination, history: typeof sessionHistory) {
  const [checked, setChecked] = useState<AppDestination | null>(null)
  useEffect(() => {
    if (destination.name !== 'journal') {
      setChecked(null)
      return
    }
    let active = true
    // The history subscription removes stale rows or reports failure before check resolves.
    void history.check().then(() => {
      if (active) setChecked(destination)
    })
    return () => { active = false }
  }, [destination, history])
  return checked !== destination
}

function AppContent() {
  const { setLanguage, section } = useLanguage()
  const navigation = useAppNavigation()
  const quickDraftRef = useRef<QuickChoice | null>(null)
  const practiceDraftRef = useRef<PracticeDraft | null>(null)
  const [onboardingMode, setOnboardingMode] = useState<'initial' | 'replay' | null>(() => storage.get('onboarded') !== 'true' ? 'initial' : null)
  const [isOffline, setIsOffline] = useState(() => typeof navigator !== 'undefined' && !navigator.onLine)
  const onboardingReturnFocusRef = useRef<HTMLElement | null>(null)

  const { sessions, loading: sessionsLoading, error: sessionsError, retry: retrySessions, save: saveSession, remove: removeSession, clearAll: clearAllSessions } = useSessionHistory()
  const { entries: chainEntries, loading: chainLoading, error: chainError, retry: retryExercises, save: saveChainEntry, clearAll: clearAllChains, remove: removeChainEntry } = useChainAnalysis()
  const chainDraft = useChainDraft(saveChainEntry)
  const [saveSessions, setSaving, unconfirmedSaving] = usePrivacyPreference('saveSessions')
  const [allowExternalAI, setExternalAI, unconfirmedAI] = usePrivacyPreference('allowExternalAI')
  const [theme, setTheme] = useState<'light' | 'dark'>(() => storage.get('theme') === 'dark' ? 'dark' : 'light')

  const showReflection = useCallback((sessionId: string) => {
    const current = navigation.destination
    if (current.name === 'reflection' && current.view === 'revise') {
      navigation.replace({ name: 'reflection', sessionId })
    } else {
      navigation.navigate({ name: 'reflection', sessionId })
    }
  }, [navigation])

  const returnToday = useCallback(() => {
    navigation.reset({ name: 'today' })
  }, [navigation])

  const {
    state: checkInState,
    draft: checkInDraft,
    privateDraft,
    currentSession,
    begin: beginCheckIn,
    complete: completeCheckIn,
    saveReflection,
    retryBaseSave,
    finish: finishCheckIn,
    runExclusiveReset,
  } = useCheckInWorkflow({
    verifiedSessions: sessionsLoading || sessionsError ? undefined : sessions,
    saveSessions,
    saveSession,
    onShowReflection: showReflection,
    onReturnToday: returnToday,
  })

  const completion = checkInState.phase === 'reflecting'
    ? checkInState.completion
    : undefined
  const sessionSaveState = checkInState.phase === 'reflecting' && (checkInState.saveState === 'removed' || (saveSessions && !privateDraft))
    ? checkInState.saveState
    : 'disabled'
  // A private reflection stays private on Back, even if another tab enables saving.
  const canSaveCheckIn = checkInState.phase === 'reflecting'
    ? sessionSaveState !== 'disabled' && sessionSaveState !== 'removed'
    : saveSessions && !privateDraft
  const sessionCaptured = checkInState.phase === 'reflecting'
    ? checkInState.sessionCaptured
    : false

  useEffect(() => {
    const online = () => setIsOffline(false)
    const offline = () => setIsOffline(true)
    window.addEventListener('online', online)
    window.addEventListener('offline', offline)
    return () => {
      window.removeEventListener('online', online)
      window.removeEventListener('offline', offline)
    }
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    storage.set('theme', theme)
  }, [theme])

  const startRoute = useCallback((route: Exclude<CheckInRoute, 'quick'>) => {
    preloadCheckInFeature(route)
    beginCheckIn()
    navigation.navigate({ name: 'check-in', route })
  }, [beginCheckIn, navigation])

  const completeQuick = useCallback((
    selection: BaseEmotion,
    result: AnalysisResult,
    startedPrivate: boolean,
  ) => {
    completeCheckIn('quick', 'quick-check-in', [selection], [result], startedPrivate ? 'new-private' : 'new')
  }, [completeCheckIn])

  const clearData = useCallback(async () => {
    quickDraftRef.current = null
    practiceDraftRef.current = null
    await runExclusiveReset(async () => {
      const results = await Promise.allSettled([clearAllSessions(), clearAllChains()])
      chainDraft.reset()
      const failures = results.filter((result) => result.status === 'rejected')
      if (failures.length) throw new AggregateError(failures.map((result) => result.reason), 'Local data was not fully deleted')
    })
  }, [chainDraft, clearAllChains, clearAllSessions, runExclusiveReset])

  const resetPreferences = useCallback(() => {
    if (!storage.resetPreferences()) return false
    setLanguage(navigator.language.startsWith('ro') ? 'ro' : 'en')
    setTheme('light')
    return true
  }, [setLanguage])

  const destination = navigation.destination
  const inSettings = destination.name === 'settings' || destination.name === 'privacy' || destination.name === 'support'
  useEffect(() => {
    if (inSettings) return
    if (destination.name !== 'today') quickDraftRef.current = null
    if (destination.name !== 'granularity') practiceDraftRef.current = null
  }, [destination.name, inSettings])
  useEffect(() => {
    const choice = quickDraftRef.current
    if (!saveSessions && choice && !choice.startedPrivate) {
      quickDraftRef.current = { ...choice, startedPrivate: true }
    }
  }, [saveSessions])
  const inJournal = destination.name === 'journal' || destination.name === 'session' || destination.name === 'chain'
  const [journalShown, setJournalShown] = usePrivateDisclosure(true, inJournal)
  const masked = inJournal && !journalShown
  const journalLoading = useJournalCheckPending(destination, sessionHistory)
  const exercisesLoading = useJournalCheckPending(destination, exerciseHistory)
  const [verified, setVerified] = useState<typeof destination | null>(null)
  const returnId = destination.name === 'journal' && verified?.name === 'session' && !journalLoading && !sessionsLoading
    ? verified.sessionId : undefined
  const journalPagination = useHistoryPage(sessions.length,
    returnId ? sessions.findIndex(session => session.id === returnId) : -1)
  useEffect(() => {
    if (returnId) setVerified(null)
  }, [returnId])
  const { leaveMissingSession, back, navigate } = navigation
  const openExercise = useCallback((entryId: string) => {
    navigate({ name: 'chain', view: 'entries', entryId })
  }, [navigate])
  useEffect(() => {
    let active = true
    if (destination.name === 'session') {
      void sessionHistory.check(destination.sessionId, () => active).then(exists => {
        if (!active) return
        if (exists) setVerified(destination)
        else leaveMissingSession()
      })
    } else if (destination.name === 'chain' && destination.entryId) {
      void exerciseHistory.check(destination.entryId, () => active).then(exists => {
        if (!active) return
        if (exists) setVerified(destination)
        else back()
      })
    } else {
      if (destination.name !== 'journal') setVerified(null)
      if (destination.name === 'chain') void exerciseHistory.check()
    }
    return () => { active = false }
  }, [destination, leaveMissingSession, back])
  const selectedSession = destination.name === 'session'
    ? sessions.find(session => session.id === destination.sessionId) : undefined
  useEffect(() => {
    if (destination.name === 'session' && verified === destination && !sessionsLoading && !selectedSession) {
      leaveMissingSession()
    }
    if (destination.name === 'chain' && destination.entryId && verified === destination && !chainLoading
      && !chainEntries.some(entry => entry.id === destination.entryId)) back()
  }, [destination, verified, selectedSession, sessionsLoading, leaveMissingSession, chainEntries, chainLoading, back])
  const staleReflection = destination.name === 'reflection' && (!completion || destination.sessionId !== currentSession?.id)
  useEffect(() => {
    if (staleReflection) navigation.replace({ name: 'today' })
  }, [navigation, staleReflection])
  const activeTab: AppTab | null = destination.name === 'today' || destination.name === 'explore' || destination.name === 'journal' ? destination.name : null
  const showTabs = destination.name === 'today' || destination.name === 'explore' || destination.name === 'journal' || destination.name === 'arrival'

  const content = useMemo(() => {
    switch (destination.name) {
      case 'today':
        return <TodayScreen quickDraftRef={quickDraftRef} sessions={sessions} sessionsLoading={sessionsLoading} sessionsError={sessionsError} saveSessions={saveSessions} onPlaceFeeling={() => startRoute('affect')} onHelpChoose={() => navigation.navigate({ name: 'arrival' })} onQuickComplete={completeQuick} onOpenJournal={() => navigation.reset({ name: 'journal' })} />
      case 'arrival':
      case 'check-in':
      case 'reflection':
        if (staleReflection) {
          return <TodayScreen sessions={sessions} sessionsLoading={sessionsLoading} sessionsError={sessionsError} saveSessions={saveSessions} onPlaceFeeling={() => startRoute('affect')} onHelpChoose={() => navigation.navigate({ name: 'arrival' })} onQuickComplete={completeQuick} onOpenJournal={() => navigation.reset({ name: 'journal' })} />
        }
        return (
          <CheckInFlowHost destination={destination} onBodyStepChange={navigation.changeBodyStep} completion={completion} allowExternalAI={allowExternalAI} saveSessions={canSaveCheckIn} saveState={sessionSaveState} sessionCaptured={sessionCaptured} onBack={navigation.back} onQuickComplete={completeQuick} onReflectionViewChange={(view) => { if (destination.name === 'reflection') navigation.navigate({ ...destination, view }) }} onGuideStepChange={navigation.changeGuideStep} onChoose={startRoute} onComplete={completeCheckIn} onRetryBaseSave={retryBaseSave} onSaveReflection={saveReflection} onFinish={finishCheckIn} />
        )
      case 'explore':
        return <ExploreScreen onChoose={startRoute} onPractice={() => navigation.navigate({ name: 'granularity' })} />
      case 'journal':
        return <JournalScreen
          onRetrySessions={retrySessions} onRetryExercises={retryExercises}
          draftStatus={chainDraft.hasDraft ? chainDraft.status : undefined}
          returnId={returnId}
          pagination={journalPagination}
          sessions={sessions}
          loading={sessionsLoading || journalLoading}
          error={sessionsError}
          chainEntries={chainEntries}
          chainLoading={chainLoading || exercisesLoading}
          chainError={chainError}
          saveSessions={saveSessions}
          onOpenSession={(sessionId) => navigation.navigate({ name: 'session', sessionId })}
          onOpenChain={(view) => {
            if (!view && chainDraft.status === 'saved') chainDraft.reset()
            navigation.navigate({ name: 'chain', view })
          }}
        />
      case 'session':
        return verified === destination && selectedSession
          ? <SessionDetailScreen session={selectedSession} onBack={navigation.back} onDelete={removeSession} />
          : null
      case 'settings':
        return (
          <SettingsScreen theme={theme} onBack={navigation.back} onThemeChange={setTheme} onOpenPrivacy={() => navigation.navigate({ name: 'privacy' })} onOpenSupport={() => navigation.navigate({ name: 'support' })} onReplayIntroduction={(trigger) => {
            onboardingReturnFocusRef.current = trigger
            setOnboardingMode('replay')
          }} />
        )
      case 'privacy':
        return <PrivacyDataScreen hasExerciseDraft={chainDraft.hasDraft} unconfirmedSaving={unconfirmedSaving} unconfirmedAI={unconfirmedAI} saveSessions={saveSessions} allowExternalAI={allowExternalAI} onBack={navigation.back} onSaveSessionsChange={setSaving} onExternalAIChange={setExternalAI} onClear={clearData} onResetPreferences={resetPreferences} />
      case 'support':
        return <SupportScreen onBack={navigation.back} />
      case 'granularity':
        return <GranularityTraining draftRef={practiceDraftRef} onClose={navigation.back} />
      case 'chain':
        return <ChainAnalysis isOpen={!masked} view={destination.view} onClose={navigation.back}
          onViewChange={view => navigation.replace({ name: 'chain', view })}
          selectedId={destination.entryId} verified={verified === destination} onSelect={openExercise}
          entries={chainEntries} loading={chainLoading} historyError={chainError}
          draft={chainDraft} onClearAll={() => chainDraft.clearSaved(clearAllChains)} onDelete={removeChainEntry} />
      default:
        return null
    }
  }, [allowExternalAI, canSaveCheckIn, chainDraft, chainEntries, chainError, chainLoading, clearAllChains, clearData, resetPreferences, completeCheckIn, completeQuick, completion, destination, exercisesLoading, finishCheckIn, journalPagination, journalLoading, masked, navigation, openExercise, retryBaseSave, retrySessions, retryExercises, returnId, saveReflection, saveSessions, sessionCaptured, sessionSaveState, sessions, sessionsError, sessionsLoading, setExternalAI, setSaving, startRoute, theme, removeChainEntry, removeSession, staleReflection, unconfirmedSaving, unconfirmedAI, verified, selectedSession])

  if (onboardingMode === 'initial') {
    return (
      <Onboarding
        mode="initial"
        onComplete={() => setOnboardingMode(null)}
        saveSessions={saveSessions}
        unconfirmedSaving={unconfirmedSaving}
        onSaveSessionsChange={setSaving}
      />
    )
  }

  return (
    <>
      <AppShell
        activeTab={activeTab}
        isOffline={isOffline}
        isBlocked={onboardingMode === 'replay'}
        showTabs={showTabs}
        showSettings={!inSettings && destination.name !== 'check-in' && destination.name !== 'reflection'}
        screenKey={`${destination.name}:${destination.name === 'check-in' ? destination.route : destination.name === 'session' ? destination.sessionId : ''}`}
        onTabChange={(tab) => navigation.reset({ name: tab })}
        onOpenSettings={() => navigation.navigate({ name: 'settings' })}
      >
        <CheckInDraftContext.Provider value={checkInDraft}>
          {destination.name === 'today' ? content : (
            <LazyRouteBoundary
              key={destination.name}
              onBack={navigation.canGoBack ? navigation.back : returnToday}
              onRetry={destination.name === 'settings' ? navigation.retrySettings : undefined}
            >
              {masked && <div className="screen">
                <ScreenHeader title={section('journalScreen').hiddenTitle} />
                <button type="button" className="primary-button" onClick={() => setJournalShown(true)}>
                  {section('journalScreen').reveal}
                </button>
                {!showTabs && <button type="button" className="text-button" onClick={returnToday}>{section('navigation').today}</button>}
              </div>}
              {(!masked || destination.name === 'chain') && content}
            </LazyRouteBoundary>
          )}
        </CheckInDraftContext.Provider>
      </AppShell>
      {onboardingMode === 'replay' && (
        <Onboarding
          mode="replay"
          onComplete={() => setOnboardingMode(null)}
          saveSessions={saveSessions}
          unconfirmedSaving={unconfirmedSaving}
          onSaveSessionsChange={setSaving}
          onClose={() => setOnboardingMode(null)}
          returnFocusRef={onboardingReturnFocusRef}
        />
      )}
    </>
  )
}
