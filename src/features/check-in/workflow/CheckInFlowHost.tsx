import { lazy } from 'react'
import { ArrivalScreen } from '../../../screens/ArrivalScreen'
import { CheckInFeatureBoundary } from '../../../components/CheckInFeatureBoundary'
import { LazyRouteBoundary } from '../../../components/LazyRouteBoundary'
import type { AnalysisResult, BaseEmotion } from '../../../models/types'
import type {
  AppDestination,
  BodyStep,
  GuideStep,
  CheckInCompletion,
  CheckInRoute,
  ReflectionDetail,
  ReflectionSaveOutcome,
  SessionSaveState,
  ReflectionView,
} from '../../../navigation/types'

const ReflectionScreen = lazy(async () => {
  const module = await import('../../../screens/ReflectionScreen')
  return { default: module.ReflectionScreen }
})

type CheckInDestination = Extract<
  AppDestination,
  { name: 'arrival' | 'check-in' | 'reflection' }
>

interface CheckInFlowHostProps {
  destination: CheckInDestination
  onBodyStepChange: (step: BodyStep) => void
  completion?: CheckInCompletion
  allowExternalAI: boolean
  saveSessions: boolean
  saveState: SessionSaveState
  sessionCaptured: boolean
  onBack: () => void
  onQuickComplete: (selection: BaseEmotion, result: AnalysisResult, startedPrivate: boolean) => void
  onReflectionViewChange: (view: ReflectionView) => void
  onGuideStepChange: (step: GuideStep) => void
  onChoose: (route: Exclude<CheckInRoute, 'quick'>) => void
  onComplete: (
    route: CheckInRoute,
    modelId: string,
    selections: BaseEmotion[],
    results: AnalysisResult[],
  ) => void
  onRetryBaseSave: () => void
  onSaveReflection: (detail: ReflectionDetail) => Promise<ReflectionSaveOutcome>
  onFinish: () => void
}

export function CheckInFlowHost({
  destination,
  onBodyStepChange,
  completion,
  allowExternalAI,
  saveSessions,
  saveState,
  sessionCaptured,
  onBack,
  onQuickComplete,
  onReflectionViewChange,
  onGuideStepChange,
  onChoose,
  onComplete,
  onRetryBaseSave,
  onSaveReflection,
  onFinish,
}: CheckInFlowHostProps) {
  if (destination.name === 'arrival') {
    return <ArrivalScreen guideStep={destination.guideStep ?? 'body'} onGuideStepChange={onGuideStepChange} onBack={onBack} onChoose={onChoose} />
  }

  if (destination.name === 'check-in') {
    return (
      <CheckInFeatureBoundary
        saveSessions={saveSessions}
        route={destination.route}
        bodyStep={destination.bodyStep}
        onBodyStepChange={onBodyStepChange}
        onBack={onBack}
        onComplete={(modelId, selections, results) => {
          onComplete(destination.route, modelId, selections, results)
        }}
      />
    )
  }

  if (!completion) return null

  return (
    <LazyRouteBoundary onBack={onBack}>
      <ReflectionScreen
        key={destination.sessionId}
        view={destination.view ?? 'result'}
        onQuickComplete={onQuickComplete}
        onViewChange={onReflectionViewChange}
        completion={completion}
        allowExternalAI={allowExternalAI}
        saveState={saveState}
        sessionCaptured={sessionCaptured}
        onBack={onBack}
        onRetryBaseSave={onRetryBaseSave}
        onSave={onSaveReflection}
        onFitChange={onSaveReflection}
        onReturn={onFinish}
      />
    </LazyRouteBoundary>
  )
}
