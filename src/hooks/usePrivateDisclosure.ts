import { useLayoutEffect, useState } from 'react'
import { flushSync } from 'react-dom'

export function usePrivateDisclosure(initial: boolean, active = true) {
  const [shown, setShown] = useState(initial)
  useLayoutEffect(() => {
    if (!active || !shown) return
    // Remove sensitive DOM before the browser can freeze the page.
    const hide = () => flushSync(() => setShown(false))
    const visibilityChanged = () => { if (document.hidden) hide() }
    document.addEventListener('visibilitychange', visibilityChanged)
    window.addEventListener('pagehide', hide)
    return () => {
      document.removeEventListener('visibilitychange', visibilityChanged)
      window.removeEventListener('pagehide', hide)
    }
  }, [active, shown])
  return [shown, setShown] as const
}
