import type { AnalysisResult, BaseEmotion } from '../models/types'
import type { CrisisTier } from '../models/distress'
import type { NextStepId } from '../data/reflection-choices'
import type { NeedOptionId } from '../models/catalog/guidance/need-options'

export type AppTab = 'today' | 'explore' | 'journal'
export type CheckInRoute = 'quick' | 'body' | 'affect' | 'words' | 'plutchik'
export type ReflectionAnswer = 'yes' | 'partly' | 'no'
export type ReflectionView = 'result' | 'exploration' | 'step' | 'revise'
export type BodyStep = 'region' | 'sensation' | 'intensity'
export type GuideStep = 'closed' | 'body' | 'placement'
export type ReflectionSaveOutcome = 'saved' | 'not-saved'
export type SessionSaveState = 'saving' | 'saved' | 'error' | 'disabled' | 'removed'

export interface ReflectionDetail {
  selectedResultIds?: string[]
  reflectionAnswer?: ReflectionAnswer
  selectedNeed?: string
  selectedNeedId?: NeedOptionId
  nextStep?: string
  nextStepId?: NextStepId
}

export type AppDestination =
  | { name: AppTab }
  | { name: 'arrival'; guideStep?: GuideStep }
  | { name: 'check-in'; route: Exclude<CheckInRoute, 'quick'>; bodyStep?: Exclude<BodyStep, 'region'> }
  | { name: 'reflection'; view?: ReflectionView; sessionId?: string }
  | { name: 'session'; sessionId: string }
  | { name: 'settings' }
  | { name: 'privacy' }
  | { name: 'support' }
  | { name: 'granularity' }
  | { name: 'chain'; view?: 'entries'; entryId?: string }

export interface CheckInCompletion {
  outcome?: 'body-observation'
  placement?: import('../models/dimensional/placement').AffectPlacement
  route: CheckInRoute
  modelId: string
  selections: BaseEmotion[]
  results: AnalysisResult[]
  crisisTier: CrisisTier
}
