import type { Session } from './types'

// Body suggestions mix catalogs. Keep the original names for storage and Google.
export function formatResultLabel(label: string, language: 'en' | 'ro', route: Session['entryRoute']) {
  return language === 'ro' && route === 'body' ? label.toLocaleLowerCase('ro-RO') : label
}
