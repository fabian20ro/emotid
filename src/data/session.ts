import type { BaseEmotion } from '../models/types'
import type { CheckInCompletion, ReflectionDetail } from '../navigation/types'
import type { SerializedSelection, Session } from './types'
import { isSuggestionGroup } from './fit-scope'

interface SessionIdentity {
  id: string
  timestamp: number
}

function serializeSelections(selections: BaseEmotion[]): SerializedSelection[] {
  return selections.map((selection) => {
    const item: SerializedSelection = { emotionId: selection.id, label: selection.label }
    if ('selectedSensation' in selection && 'selectedIntensity' in selection) {
      item.extras = {
        sensationType: (selection as BaseEmotion & { selectedSensation: string }).selectedSensation,
        intensity: (selection as BaseEmotion & { selectedIntensity: number }).selectedIntensity,
      }
    }
    return item
  })
}

export function createSession(input: CheckInCompletion, identity?: SessionIdentity): Session {
  return {
    id: identity?.id ?? crypto.randomUUID(),
    timestamp: identity?.timestamp ?? Date.now(),
    modelId: input.modelId,
    entryRoute: input.route,
    ...(input.outcome ? { outcome: input.outcome } : {}),
    ...(input.placement ? { placement: input.placement } : {}),
    selections: serializeSelections(input.selections),
    results: input.results,
    crisisTier: input.crisisTier,
  }
}

export function addReflectionDetail(session: Session, detail: ReflectionDetail): Session {
  const group = isSuggestionGroup(session, detail.selectedResultIds)
  return {
    ...session,
    reflectionAnswer: detail.reflectionAnswer,
    // Mark explicit answers even without checkboxes; older group prompts used different wording.
    explicitFit: detail.reflectionAnswer && (detail.selectedResultIds?.length || group) ? true : undefined,
    categoricalNo: detail.reflectionAnswer === 'no' && !group && detail.selectedResultIds?.length !== 0 ? true : undefined,
    selectedResultIds: detail.selectedResultIds,
    selectedNeed: detail.selectedNeed,
    selectedNeedId: detail.selectedNeedId,
    nextStep: detail.nextStep,
    nextStepId: detail.nextStepId,
  }
}
