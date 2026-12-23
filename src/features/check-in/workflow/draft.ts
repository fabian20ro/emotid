import { createContext, useContext, useLayoutEffect, useState } from 'react'
import type { BaseEmotion, ModelState } from '../../../models/types'
import type { SomaticRegion, SensationType } from '../../../models/somatic/types'
import type { ReflectionAnswer } from '../../../navigation/types'
import type { NextStepId } from '../../../data/reflection-choices'
import type { NeedOptionId } from '../../../models/catalog/guidance/need-options'

interface DraftFields {
  activeRegion: SomaticRegion | null
  draftSensation: SensationType | null
  selections: BaseEmotion[]
  modelState: ModelState
  wordPath: BaseEmotion[]
  wordHistory: { emotions: BaseEmotion[]; selections: BaseEmotion[]; state: ModelState }[]
  wordComparison: { selected: BaseEmotion; siblings: BaseEmotion[] } | null
  placement: import('../../../models/dimensional/placement').AffectPlacement | null
  useSliders: boolean
  fit: ReflectionAnswer | undefined
  selectedResultIds: string[] | undefined
  selectedNeedId: NeedOptionId | undefined
  nextStepId: NextStepId | undefined
  tier4Acknowledged: boolean
}

export function createCheckInDraft(startedPrivate = false) {
  const fields: Partial<DraftFields> = {}
  return {
    startedPrivate,
    has: (key: keyof DraftFields) => key in fields,
    get: <K extends keyof DraftFields>(key: K) => fields[key],
    set: <K extends keyof DraftFields>(key: K, value: DraftFields[K]) => { fields[key] = value },
  }
}
export type CheckInDraft = ReturnType<typeof createCheckInDraft>
export const CheckInDraftContext = createContext<CheckInDraft | null>(null)

// One workflow-owned draft survives route unmounts, but never crosses a new check-in.
export function useDraftState<K extends keyof DraftFields>(key: K, initial: DraftFields[K] | (() => DraftFields[K])) {
  const draft = useContext(CheckInDraftContext)
  const [value, setValue] = useState<DraftFields[K]>(() => {
    if (draft?.has(key)) return draft.get(key) as DraftFields[K]
    return typeof initial === 'function' ? initial() : initial
  })
  useLayoutEffect(() => {
    draft?.set(key, value)
  }, [draft, key, value])
  return [value, setValue] as const
}
