import type { Session } from './types'

// Mixed catalogs use different casing. Keep original names for storage and Google.
export type LabelContext = Session['entryRoute'] | 'frequency'

export function formatResultLabel(label: string, language: 'en' | 'ro', context: LabelContext) {
  return language === 'ro' && (context === 'body' || context === 'frequency') ? label.toLocaleLowerCase('ro-RO') : label
}
