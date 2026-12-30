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
    // Let the link cancel a revoked drag before refresh unmounts it.
    if (key === 'allowExternalAI') window.addEventListener('dragstart', refresh)
    // Refresh before a range edit: keyboard and drag need not produce a click.
    const beforeSliderEdit = (event: Event) => {
      if (event.target instanceof HTMLInputElement && event.target.type === 'range') refresh()
    }
    if (key === 'saveSessions') {
      window.addEventListener('keydown', beforeSliderEdit, true)
      window.addEventListener('pointerdown', beforeSliderEdit, true)
    }
    for (const event of events) window.addEventListener(event, refresh, true)
    refresh()
    return () => {
      if (key === 'allowExternalAI') window.removeEventListener('dragstart', refresh)
      window.removeEventListener('keydown', beforeSliderEdit, true)
      window.removeEventListener('pointerdown', beforeSliderEdit, true)
      for (const event of events) window.removeEventListener(event, refresh, true)
    }
  }, [key, refresh])

  const change = useCallback((value: boolean) => {
    // Both failed opt-outs and unverified opt-ins must stay off in this tab.
    requested.current = value
    storage.set(key, String(value))
    refresh()
  }, [key, refresh])
  return [enabled, change, unconfirmed] as const
}
