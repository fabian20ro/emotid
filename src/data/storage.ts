const PREFIX = 'emot-id-'

const KEYS = {
  model: `${PREFIX}model`,
  language: `${PREFIX}language`,
  onboarded: `${PREFIX}onboarded`,
  saveSessions: `${PREFIX}save-sessions`,
  dimensionalAxisHintSeen: `${PREFIX}dimensional-axis-hint-seen`,
  allowExternalAI: `${PREFIX}allow-external-ai`,
  theme: `${PREFIX}theme`,
} as const

type StorageKey = keyof typeof KEYS

export interface PreferenceSnapshot {
  model: string | null
  language: 'ro' | 'en'
  saveSessions: boolean
  dimensionalAxisHintSeen: boolean
  allowExternalAI: boolean
  theme: 'light' | 'dark'
  dismissedHints: string[]
}

// Missing privacy keys mean enabled. Never remove them, even during reset.
const RESET_KEYS: Exclude<StorageKey, PrivacyKey | 'onboarded'>[] = [
  'model',
  'language',
  'dimensionalAxisHintSeen',
  'theme',
]

const LEGACY_PREFERENCE_KEYS = [
  `${PREFIX}sound-muted`,
  `${PREFIX}daily-reminder-enabled`,
  `${PREFIX}daily-reminder-last-sent-at`,
  `${PREFIX}simple-language`,
] as const

function getStorage(): Storage | null {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage
  }
  if (typeof localStorage !== 'undefined') {
    return localStorage
  }
  return null
}

function get(key: StorageKey): string | null {
  try {
    return getStorage()?.getItem(KEYS[key]) ?? null
  } catch {
    return null
  }
}

export type PrivacyKey = 'saveSessions' | 'allowExternalAI'

function enabled(key: PrivacyKey): boolean {
  try {
    const value = getStorage()?.getItem(KEYS[key])
    return value === null || value === 'true'
  } catch {
    return false
  }
}

function set(key: StorageKey, value: string): void {
  try {
    getStorage()?.setItem(KEYS[key], value)
  } catch {
    // localStorage unavailable in private browsing
  }
}

function getPreferenceSnapshot(): PreferenceSnapshot {
  const local = getStorage()
  const dismissedHints: string[] = []
  if (local) {
    try {
      for (let index = 0; index < local.length; index++) {
        const key = local.key(index)
        if (key?.startsWith(`${PREFIX}hint-`) && local.getItem(key) === 'true') {
          dismissedHints.push(key.slice(`${PREFIX}hint-`.length))
        }
      }
    } catch {
      // localStorage unavailable
    }
  }
  return {
    model: get('model'),
    language: get('language') === 'ro' ? 'ro' : 'en',
    saveSessions: enabled('saveSessions'),
    dimensionalAxisHintSeen: get('dimensionalAxisHintSeen') === 'true',
    allowExternalAI: enabled('allowExternalAI'),
    theme: get('theme') === 'dark' ? 'dark' : 'light',
    dismissedHints: dismissedHints.sort(),
  }
}

function resetPreferences(): boolean {
  let local: Storage | null
  try {
    local = getStorage()
  } catch {
    return false
  }
  if (!local) return false
  let complete = true
  const keysToRemove: string[] = [
    ...RESET_KEYS.map((key) => KEYS[key]),
    ...LEGACY_PREFERENCE_KEYS,
  ]
  try {
    const length = local.length
    for (let index = 0; index < length; index++) {
      try {
        const key = local.key(index)
        if (key === null) complete = false
        else if (key.startsWith(`${PREFIX}hint-`)) keysToRemove.push(key)
      } catch {
        complete = false
      }
    }
  } catch {
    complete = false
  }
  for (const key of keysToRemove) {
    try {
      local.removeItem(key)
      if (local.getItem(key) !== null) complete = false
    } catch {
      complete = false
    }
  }
  return complete
}

function isHintDismissed(modelId: string): boolean {
  try {
    return getStorage()?.getItem(`${PREFIX}hint-${modelId}`) === 'true'
  } catch {
    return false
  }
}

function dismissHint(modelId: string): void {
  try {
    getStorage()?.setItem(`${PREFIX}hint-${modelId}`, 'true')
  } catch {
    // localStorage unavailable
  }
}

export const storage = {
  enabled,
  KEYS,
  get,
  set,
  getPreferenceSnapshot,
  resetPreferences,
  isHintDismissed,
  dismissHint,
} as const
