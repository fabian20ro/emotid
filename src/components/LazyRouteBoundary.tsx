import { Component, Suspense, useEffect, useState, type ErrorInfo, type ReactNode } from 'react'
import { RotateCcw } from 'lucide-react'
import { useLanguage } from '../context/LanguageContext'

interface RouteProps {
  children: ReactNode
  onBack?: () => void
  onRetry?: () => void
}

interface ErrorBoundaryProps extends RouteProps {
  copy: {
    errorTitle: string
    reloadWarning: string
    reload: string
    retry: string
    back: string
  }
}

class RouteErrorBoundary extends Component<ErrorBoundaryProps, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('emot-id: route chunk failed to load', error, info.componentStack)
  }

  render() {
    if (this.state.failed) {
      const { copy, onRetry, onBack } = this.props
      return (
        <div className="screen route-load-state" data-testid="route-load-error">
          <h1 id="screen-title" className="screen-title" tabIndex={-1}>{copy.errorTitle}</h1>
          <p>{copy.reloadWarning}</p>
          <button type="button" className="primary-button" onClick={onRetry ?? (() => window.location.reload())}>
            <RotateCcw size={18} aria-hidden="true" />
            {onRetry ? copy.retry : copy.reload}
          </button>
          {onBack && <button type="button" className="text-button" onClick={onBack}>{copy.back}</button>}
        </div>
      )
    }
    return this.props.children
  }
}

export function RouteLoading() {
  const { section } = useLanguage()
  const t = section('routeLoading')
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(true), 180)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <div
      className={`screen route-load-state${visible ? '' : ' is-pending'}`}
      data-testid="route-loading"
      role={visible ? 'status' : undefined}
      aria-live={visible ? 'polite' : undefined}
      aria-busy="true"
    >
      <h1 id="screen-title" className="screen-title">{t.title}</h1>
      <p>{t.body}</p>
    </div>
  )
}

export function LazyRouteBoundary({ children, onBack, onRetry }: RouteProps) {
  const { section } = useLanguage()
  const t = section('routeLoading')
  return (
    <RouteErrorBoundary copy={{ ...t, reload: section('storageRecovery').reload }} onBack={onBack} onRetry={onRetry}>
      <Suspense fallback={<RouteLoading />}>{children}</Suspense>
    </RouteErrorBoundary>
  )
}
