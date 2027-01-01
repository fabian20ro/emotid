import type { Strings } from '../../context/language-context'

export interface AffectPlacement {
  valence: number
  arousal: number
}

export function isAffectPlacement(value: unknown): value is AffectPlacement {
  const axis = (n: unknown) => typeof n === 'number' && Math.abs(n) <= 1
  return typeof value === 'object' && value !== null
    && 'valence' in value && axis(value.valence)
    && 'arousal' in value && axis(value.arousal)
}

export function describePlacement({ valence, arousal }: AffectPlacement, t: Strings['dimensional']) {
  const neutral = 0.1
  const energyText = Math.abs(arousal) <= neutral ? t.readoutNeutralEnergy
    : arousal === 1 ? t.readoutMaxEnergy
    : arousal === -1 ? t.readoutMinEnergy
    : arousal > 0 ? t.readoutMoreEnergy : t.readoutLessEnergy
  const pleasantnessText = Math.abs(valence) <= neutral ? t.readoutNeutralPleasantness
    : valence === 1 ? t.readoutMaxPleasantness
    : valence === -1 ? t.readoutMinPleasantness
    : valence > 0 ? t.readoutPleasant : t.readoutUnpleasant
  return { energyText, pleasantnessText, summary: `${energyText}, ${pleasantnessText}` }
}
