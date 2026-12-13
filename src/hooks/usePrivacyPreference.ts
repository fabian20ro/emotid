import { useCallback, useEffect, useRef, useState } from 'react'
import { storage, type PrivacyKey } from '../data/storage'

export function usePrivacyPreference(key: PrivacyKey) {
  const [enabled, setEnabled] = useState(() => storage.enabled(key))
  const [unconfirmed, setUnconfirmed] = useState<boolean>()
  const requested = useRef<boolean | undefined>(undefined)
  const refresh = useCallback(() => {
    if (requested.current !== undefined && storage.get(key) === String(requested.current)) {
      requested.current = undefined
    }
    setUnconfirmed(requested.current)
    setEnabled(requested.current === undefined && storage.enabled(key))
  }, [key])

  useEffect(() => {
    const events = ['storage', 'focus', 'pageshow', 'visibilitychange', 'click', 'auxclick', 'contextmenu']
    for (const event of events) window.addEventListener(event, refresh, true)
    refresh()
    return () => {
      for (const event of events) window.removeEventListener(event, refresh, true)
    }
  }, [refresh])

  const change = useCallback((value: boolean) => {
    // Both failed opt-outs and unverified opt-ins must stay off in this tab.
    requested.current = value
    storage.set(key, String(value))
    refresh()
  }, [key, refresh])
  return [enabled, change, unconfirmed] as const
}
