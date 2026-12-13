import { useCallback, useEffect, useRef, useState } from 'react'
import { storage, type PrivacyKey } from '../data/storage'

export function usePrivacyPreference(key: PrivacyKey) {
  const [enabled, setEnabled] = useState(() => storage.enabled(key))
  const localOptOut = useRef(false)
  const refresh = useCallback(() => {
    setEnabled(!localOptOut.current && storage.enabled(key))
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
    storage.set(key, String(value))
    // Keep an opt-out in this tab even when the preference could not be written.
    localOptOut.current = !value && storage.get(key) !== 'false'
    refresh()
  }, [key, refresh])
  return [enabled, change] as const
}
