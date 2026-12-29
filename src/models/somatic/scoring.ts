import type { AnalysisResult, BaseEmotion } from '../types'
import { getCanonicalEmotion } from '../catalog'
import { HIGH_DISTRESS_IDS } from '../distress'
import type { SomaticSelection } from './types'
import { isCompleteSomaticSelection } from './selection'
export { isCompleteSomaticSelection } from './selection'

interface ScoredEmotion extends AnalysisResult {
  score: number
  matchStrength: { ro: string; en: string }
}

const MINIMUM_THRESHOLD = 0.5
const MAX_RESULTS = 4

/** Absolute score floor: if the best score is below this, downgrade all labels */
const STRONG_FLOOR = 1.0
const POSSIBLE_FLOOR = 0.6

function compareId(a: string, b: string) {
  return a < b ? -1 : a > b ? 1 : 0
}

export function analyzeSomaticSelections(selections: readonly BaseEmotion[]): ScoredEmotion[] {
  return scoreSomaticSelections(selections.filter(isCompleteSomaticSelection))
}

function getMatchStrength(score: number, maxScore: number): { ro: string; en: string } {
  const ratio = maxScore > 0 ? score / maxScore : 0
  if (ratio >= 0.7 && score >= STRONG_FLOOR) return { ro: 'potrivire mai apropiată', en: 'closer match' }
  if (ratio >= 0.4 && score >= POSSIBLE_FLOOR) return { ro: 'potrivire posibilă', en: 'possible match' }
  return { ro: 'merită explorat', en: 'worth exploring' }
}

export function scoreSomaticSelections(selections: readonly SomaticSelection[]): ScoredEmotion[] {
  if (selections.length === 0) return []

  const emotionScores = new Map<
    string,
    {
      emotionId: string
      emotionLabel: { ro: string; en: string }
      emotionColor: string
      emotionDescription?: { ro: string; en: string }
      emotionNeeds?: { ro: string; en: string }
      needId?: AnalysisResult['needId']
      score: number
      contributingRegions: { ro: string; en: string }[]
    }
  >()

  // One selection per region. Fix addition order without reordering the user's history.
  for (const selection of [...selections].sort((a, b) => compareId(a.id, b.id))) {
    for (const signal of selection.emotionSignals) {
      if (signal.sensationType !== selection.selectedSensation) continue
      if (selection.selectedIntensity < signal.minIntensity) continue

      const contribution = signal.weight * selection.selectedIntensity
      const existing = emotionScores.get(signal.emotionId)

      if (existing) {
        emotionScores.set(signal.emotionId, {
          ...existing,
          score: existing.score + contribution,
          contributingRegions: [...existing.contributingRegions, selection.label],
        })
      } else {
        const canonical = getCanonicalEmotion(signal.emotionId)
        emotionScores.set(signal.emotionId, {
          emotionId: signal.emotionId,
          emotionLabel: canonical?.label ?? { ro: signal.emotionId, en: signal.emotionId },
          emotionColor: canonical?.color ?? '#999999',
          emotionDescription: canonical?.description,
          emotionNeeds: canonical?.needs,
          needId: canonical?.needId,
          score: contribution,
          contributingRegions: [selection.label],
        })
      }
    }
  }

  // Preserve support at a tied cutoff, but never use support to rank displayed words.
  const topResults = Array.from(emotionScores.values())
    .filter((e) => e.score >= MINIMUM_THRESHOLD)
    .sort((a, b) => b.score - a.score
      || Number(HIGH_DISTRESS_IDS.has(b.emotionId)) - Number(HIGH_DISTRESS_IDS.has(a.emotionId))
      || compareId(a.emotionId, b.emotionId))
    .slice(0, MAX_RESULTS)
    .sort((a, b) => b.score - a.score || compareId(a.emotionId, b.emotionId))
  const maxScore = topResults[0]?.score ?? 0

  return topResults.map((entry) => ({
    id: entry.emotionId,
    label: entry.emotionLabel,
    color: entry.emotionColor,
    description: entry.emotionDescription,
    needs: entry.emotionNeeds,
    needId: entry.needId,
    componentLabels: entry.contributingRegions,
    score: entry.score,
    matchStrength: getMatchStrength(entry.score, maxScore),
  }))
}
