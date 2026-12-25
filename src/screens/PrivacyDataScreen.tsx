import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { Download, Trash2 } from 'lucide-react'
import { exportStoredUserDataJSON } from '../data/user-data'
import { StaleStorageError } from '../data/guarded-store'
import { useLanguage } from '../context/LanguageContext'
import { ScreenHeader } from '../components/ScreenHeader'
import { ModalShell } from '../components/ModalShell'
import { Toggle } from '../components/Toggle'
import { useFocusTrap } from '../hooks/useFocusTrap'

interface PrivacyDataScreenProps {
  saveSessions: boolean
  allowExternalAI: boolean
  unconfirmedSaving?: boolean
  unconfirmedAI?: boolean
  onBack: () => void
  onSaveSessionsChange: (enabled: boolean) => void
  onExternalAIChange: (enabled: boolean) => void
  onExport?: typeof downloadJournal
  onClear: () => Promise<void>
  onResetPreferences: () => boolean
}

async function downloadJournal(signal: AbortSignal) {
  const { json, preferencesUnavailable } = await exportStoredUserDataJSON(signal)
  signal.throwIfAborted()
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = 'emot-id-data.json'
  try {
    anchor.click()
    return { preferencesUnavailable }
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function PrivacyDataScreen({ saveSessions, allowExternalAI, unconfirmedSaving, unconfirmedAI, onBack, onSaveSessionsChange, onExternalAIChange, onExport = downloadJournal, onClear, onResetPreferences }: PrivacyDataScreenProps) {
  const { section } = useLanguage()
  const t = section('privacyData')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [pending, setPending] = useState<'export' | 'clear' | null>(null)
  const [feedback, setFeedback] = useState<{ type: 'status' | 'alert'; key: 'exportSuccess' | 'exportPartial' | 'exportChanged' | 'dataError' | 'clearSuccess' | 'clearError' | 'resetError' } | null>(null)
  const closeConfirm = useCallback(() => {
    if (pending !== 'clear') setConfirmOpen(false)
  }, [pending])
  const clearTriggerRef = useRef<HTMLButtonElement>(null)
  const focusTrapRef = useFocusTrap(confirmOpen, closeConfirm, undefined, clearTriggerRef)

  const pendingExport = useRef<AbortController | null>(null)
  useLayoutEffect(() => () => pendingExport.current?.abort(), [])

  const exportData = async () => {
    // Keep the busy button focusable; aria-disabled does not block activation.
    if (pendingExport.current) return
    const controller = new AbortController()
    pendingExport.current = controller
    setPending('export')
    setFeedback(null)
    try {
      const { preferencesUnavailable } = await onExport(controller.signal)
      setFeedback({ type: 'status', key: preferencesUnavailable ? 'exportPartial' : 'exportSuccess' })
    } catch (error) {
      if (!controller.signal.aborted) {
        setFeedback({ type: 'alert', key: error instanceof StaleStorageError ? 'exportChanged' : 'dataError' })
      }
    } finally {
      pendingExport.current = null
      setPending(null)
    }
  }

  const resetPreferences = () => {
    if (onResetPreferences()) {
      setFeedback({ type: 'status', key: 'clearSuccess' })
      clearTriggerRef.current?.focus()
    } else {
      setFeedback({ type: 'alert', key: 'resetError' })
    }
  }

  const clearData = async () => {
    setPending('clear')
    setFeedback(null)
    try {
      await onClear()
    } catch {
      setFeedback({ type: 'alert', key: 'clearError' })
      return
    } finally {
      setPending(null)
    }
    setConfirmOpen(false)
    resetPreferences()
  }

  return (
    <div className="screen" data-testid="privacy-screen">
      <ScreenHeader title={t.title} lede={t.lede} onBack={onBack} />
      <div className="settings-list mt-6">
        <div className="settings-row privacy-setting-row">
          <span className="privacy-setting-copy">{t.saving}<small id="privacy-saving-hint">{t.savingHint}</small></span>
          <Toggle checked={saveSessions} label={t.saving} describedBy="privacy-saving-hint" onChange={onSaveSessionsChange} unconfirmed={unconfirmedSaving} />
        </div>
        <div className="settings-row privacy-setting-row">
          <span className="privacy-setting-copy">{t.external}<small id="privacy-external-hint">{t.externalHint}</small></span>
          <Toggle checked={allowExternalAI} label={t.external} describedBy="privacy-external-hint" onChange={onExternalAIChange} unconfirmed={unconfirmedAI} />
        </div>
      </div>
      <p id="privacy-export-hint" className="muted text-sm mt-6 mb-2">
        {pending !== 'export' && t.exportHint}
        <span aria-live="polite">{pending === 'export' && t.exportPendingHint}</span>
      </p>
      <button type="button" className="secondary-button" aria-describedby="privacy-export-hint"
        disabled={pending === 'clear'} aria-disabled={pending === 'export'} onClick={() => { void exportData() }}>
        <Download size={19} aria-hidden="true" />{pending === 'export' ? t.exporting : t.export}
      </button>
      <button ref={clearTriggerRef} type="button" className="danger-button mt-3" disabled={pending !== null} onClick={() => { setFeedback(null); setConfirmOpen(true) }}><Trash2 size={19} aria-hidden="true" />{t.clear}</button>
      {feedback && !confirmOpen && <p className="privacy-feedback" role={feedback.type}>{t[feedback.key]}</p>}
      {feedback?.key === 'resetError' && (
        <button type="button" className="secondary-button mt-3" onClick={resetPreferences}>{t.retryReset}</button>
      )}

      {confirmOpen && (
        <ModalShell
          onClose={closeConfirm}
          focusTrapRef={focusTrapRef}
          labelledBy="clear-data-title"
          describedBy="clear-data-description"
          panelClassName="confirm-dialog"
        >
          <h2 id="clear-data-title">{t.confirmTitle}</h2>
          <p id="clear-data-description">{t.confirmClear}</p>
          {feedback && <p className="privacy-feedback" role={feedback.type}>{t[feedback.key]}</p>}
          <div className="confirm-dialog-actions">
            <button type="button" className="secondary-button" disabled={pending !== null} onClick={closeConfirm}>{t.cancel}</button>
            <button type="button" className="danger-button" disabled={pending !== null} onClick={() => { void clearData() }}>
              <Trash2 size={18} aria-hidden="true" />
              {pending === 'clear' ? t.deleting : t.confirmAction}
            </button>
          </div>
        </ModalShell>
      )}
    </div>
  )
}
