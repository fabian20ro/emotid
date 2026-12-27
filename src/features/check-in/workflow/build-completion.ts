import { getCrisisTier } from '../../../models/distress'
import type { AnalysisResult, BaseEmotion } from '../../../models/types'
import type { CheckInCompletion, CheckInRoute } from '../../../navigation/types'

export interface CheckInCompletionInput {
  placement?: CheckInCompletion['placement']
  route: CheckInRoute
  modelId: string
  selections: BaseEmotion[]
  results: AnalysisResult[]
}

function supportTier(results: AnalysisResult[]) {
  return getCrisisTier(results.map(result => result.id))
}

export function canSkipBodySuggestions(results: AnalysisResult[]) {
  return results.length > 0 && supportTier(results) === 'none'
}

export function buildCheckInCompletion(
  input: CheckInCompletionInput,
): CheckInCompletion {
  return {
    ...input,
    ...(input.route === 'body' && input.results.length === 0 ? { outcome: 'body-observation' as const } : {}),
    crisisTier: supportTier(input.results),
  }
}
