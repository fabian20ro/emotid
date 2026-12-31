import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { useLanguage } from '../context/LanguageContext'
import { ScreenHeader } from './ScreenHeader'
import { ModalShell } from './ModalShell'
import { useFocusTrap } from '../hooks/useFocusTrap'
import type { ChainAnalysisEntry } from '../data/types'
import type { ChainDraft, ChainField } from '../hooks/useChainDraft'
import { ChainEntryList } from './ChainEntryList'
import { focusDestination } from '../utils/focusDestination'
import { useHistoryPage } from '../hooks/useHistoryPage'
import { HistoryPagination } from './HistoryPagination'

const FIELDS: ChainField[] = ['situation', 'noticed', 'response', 'outcome']

interface ChainAnalysisProps {
  view?: 'entries'
  onViewChange: (view?: 'entries') => void
  selectedId?: string
  verified: boolean
  onSelect: (id: string) => void
  onDelete?: (id: string) => Promise<void>
  isOpen: boolean
  onClose: () => void
  entries: ChainAnalysisEntry[]
  loading: boolean
  historyError?: boolean
  draft: ChainDraft
  onClearAll: () => Promise<void>
}

export function ChainAnalysis({
  isOpen,
  onClose,
  entries,
  loading,
  historyError,
  draft,
  onClearAll,
  view,
  onViewChange,
  selectedId,
  verified,
  onSelect,
  onDelete,
}: ChainAnalysisProps) {
  const { section, language } = useLanguage()
  const chainT = section('chainAnalysis')
  // Forward may reopen a detail after the user paged elsewhere on the list.
  const selectedIndex = selectedId && verified ? entries.findIndex(entry => entry.id === selectedId) : -1
  const pagination = useHistoryPage(entries.length, selectedIndex)
  const visibleEntries = useMemo(() => entries.slice(pagination.start, pagination.end), [entries, pagination.start, pagination.end])
  const showEntries = view === 'entries'
  const selectedEntry = entries[selectedIndex]
  const headingRef = useRef<HTMLDivElement>(null)
  const previousId = useRef<string | undefined>(undefined)
  useLayoutEffect(() => {
    const returning = previousId.current
    previousId.current = selectedId
    if (!selectedId && returning) {
      const rows = headingRef.current?.querySelectorAll<HTMLButtonElement>('[data-entry-id]') ?? []
      const row = Array.from(rows).find(button => button.dataset.entryId === returning)
      if (row) {
        focusDestination(row)
        return
      }
    }
    focusDestination(headingRef.current?.querySelector<HTMLElement>('#screen-title') ?? null)
  }, [selectedId, selectedEntry, showEntries])
  const { fields, hasDraft, savedId, reset } = draft
  useLayoutEffect(() => {
    if (!savedId || loading || historyError || entries.some(entry => entry.id === savedId)) return
    reset()
  }, [entries, savedId, loading, historyError, reset])
  const saved = draft.status === 'saved'
  const saving = draft.status === 'saving'
  const saveError = draft.status === 'error' && <p className="guided-error" role="alert">{chainT.saveError}</p>
  const [confirmOpen, setConfirmOpen] = useState<'delete' | 'discard' | null>(null)
  const savedHeading = useRef<HTMLHeadingElement>(null)
  const saveButton = useRef<HTMLButtonElement>(null)
  const previousStatus = useRef(draft.status)
  useLayoutEffect(() => {
    const previous = previousStatus.current
    previousStatus.current = draft.status
    if (confirmOpen || document.activeElement !== document.body) return
    if (previous === 'saving' && draft.status === 'error') focusDestination(saveButton.current)
    if (previous !== 'saved' && saved) focusDestination(savedHeading.current)
    if (previous === 'saved' && !saved && !showEntries && !selectedId) {
      focusDestination(headingRef.current?.querySelector<HTMLElement>('#screen-title') ?? null)
    }
  }, [draft.status, saved, confirmOpen, showEntries, selectedId])
  const deleteDescription = hasDraft && !saving ? `${chainT.confirmBody} ${chainT.draftStays}` : chainT.confirmBody
  const [clearing, setClearing] = useState(false)
  const [clearError, setClearError] = useState(false)
  const clearTriggerRef = useRef<HTMLButtonElement>(null)
  const discardTriggerRef = useRef<HTMLButtonElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)
  const focusAfterDelete = useRef(false)
  useLayoutEffect(() => {
    setConfirmOpen(null)
    setClearError(false)
  }, [selectedId, isOpen])
  const closeConfirm = useCallback(() => {
    if (clearing) return
    setConfirmOpen(null)
    setClearError(false)
  }, [clearing])
  const focusTrapRef = useFocusTrap(isOpen && confirmOpen !== null, closeConfirm, cancelRef,
    confirmOpen === 'discard' ? discardTriggerRef : clearTriggerRef)
  useLayoutEffect(() => {
    if (confirmOpen || !focusAfterDelete.current) return
    focusAfterDelete.current = false
    // Run after the dialog's return-focus cleanup; its delete trigger may no longer exist.
    const timer = window.setTimeout(() => focusDestination(headingRef.current?.querySelector<HTMLElement>('#screen-title') ?? null), 0)
    return () => window.clearTimeout(timer)
  }, [confirmOpen])

  const [blurred, setBlurred] = useState<ChainField | null>(null)
  const invalid = !draft.canSave && !saving && blurred && fields[blurred] ? blurred : null
  const confirmDisabled = clearing || (saving && !selectedId)

  const clearEntries = async () => {
    if (confirmDisabled) return
    if (confirmOpen === 'discard') {
      draft.reset()
      setConfirmOpen(null)
      window.setTimeout(() => focusDestination(headingRef.current?.querySelector<HTMLTextAreaElement>('#chain-situation') ?? null), 0)
      return
    }
    setClearing(true)
    setClearError(false)
    try {
      if (selectedId) await onDelete?.(selectedId)
      else await onClearAll()
      focusAfterDelete.current = true
      setConfirmOpen(null)
    } catch {
      setClearError(true)
    } finally {
      setClearing(false)
    }
  }

  if (!isOpen) return null

  return (
    <div ref={headingRef} className="screen guided-screen" data-testid="chain-screen">
      <ScreenHeader onBack={onClose} eyebrow={chainT.eyebrow} title={selectedId ? chainT.detailTitle : showEntries ? chainT.recent : chainT.title} lede={selectedEntry ? new Date(selectedEntry.timestamp).toLocaleString(language) : undefined} />

      {selectedId && !selectedEntry ? <p role="status">{section('journalScreen').loadingExercises}</p> : selectedEntry ? <section data-testid="chain-entry-detail">
        <dl className="detail-list">
          {('version' in selectedEntry
            ? FIELDS.map(id => ({ label: chainT[id], value: selectedEntry[id] }))
            : (['triggeringEvent', 'vulnerabilityFactors', 'promptingEvent', 'emotion', 'urge', 'action', 'consequence'] as const).map((id) => ({ label: chainT.legacyFields[id], value: selectedEntry[id] }))
          ).filter((field) => field.value).map((field) => <div key={field.label}><dt>{field.label}</dt><dd style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{field.value}</dd></div>)}
        </dl>
        {onDelete && <button ref={clearTriggerRef} type="button" className="danger-button" onClick={() => setConfirmOpen('delete')}><Trash2 size={18} aria-hidden="true" />{chainT.deleteOne}</button>}
      </section> : <>
      {(entries.length > 0 || showEntries) && <button type="button" className="secondary-button" onClick={() => {
        if (showEntries && saved) draft.reset()
        onViewChange(showEntries ? undefined : 'entries')
      }}>{showEntries ? (hasDraft ? chainT.resumeEntry : chainT.newEntry) : chainT.readEntries}</button>}
      {showEntries && saveError}
      {historyError && <p role="alert">{section('journalScreen').exerciseErrorTitle}</p>}
      {showEntries && !loading && !historyError && entries.length === 0 && <p className="muted">{chainT.emptyEntries}</p>}

      {!showEntries && (!saved ? (
        <form className="chain-form" onSubmit={(event) => { event.preventDefault(); void draft.save() }}>
          <p id="chain-prompt" className="screen-lede">{chainT.prompt}</p>
          {FIELDS.map(id => {
            const optional = id === 'response' || id === 'outcome'
            return (
              <label className="chain-field" key={id} htmlFor={`chain-${id}`}>
                <span>{chainT[id]}{optional && <small id={`chain-${id}-optional`}>{chainT.optional}</small>}</span>
                <textarea
                  id={`chain-${id}`}
                  aria-label={chainT[id]}
                  aria-describedby={optional ? `chain-${id}-optional` : invalid === id ? 'chain-empty' : 'chain-prompt'}
                  aria-invalid={(!optional && invalid === id) || undefined}
                  value={fields[id]}
                  disabled={saving}
                  onBlur={() => { if (fields[id] && !draft.canSave) setBlurred(id) }}
                  onChange={(event) => {
                    if (!optional || blurred === id) setBlurred(null)
                    draft.setField(id, event.target.value)
                  }}
                  placeholder={chainT[`${id}Placeholder`]}
                  className="guided-textarea"
                />
                {invalid === id && <small id="chain-empty" role="alert" className="guided-error">{chainT.emptyError}</small>}
              </label>
            )
          })}
          {saveError}
          <p id="exercise-save-hint" className="muted text-sm m-0">{chainT.saveHint}</p>
          <button ref={saveButton} type="submit" aria-describedby={invalid ? 'chain-empty exercise-save-hint' : 'exercise-save-hint'} disabled={!draft.canSave} className="primary-button guided-primary">
            {saving ? chainT.saving : chainT.save}
          </button>
          {hasDraft && <button ref={discardTriggerRef} type="button" className="text-button danger-text inline-flex items-center justify-center gap-2" disabled={saving} onClick={() => setConfirmOpen('discard')}>
            <Trash2 size={18} aria-hidden="true" />{chainT.discardDraft}
          </button>}
        </form>
      ) : (
        <section className="guided-success">
          <h2 ref={savedHeading} tabIndex={-1} aria-describedby="exercise-saved-message">{chainT.savedTitle}</h2>
          <p id="exercise-saved-message">{chainT.saved}</p>
          <button type="button" onClick={onClose} className="primary-button">{chainT.done}</button>
        </section>
      ))}

      {!loading && entries.length > 0 && (
        <section className="guided-recent" aria-labelledby={showEntries ? 'screen-title' : 'recent-chains-title'}>
          <div className="guided-recent-heading">
            {!showEntries && <h2 id="recent-chains-title">{chainT.recent}</h2>}
            <button ref={clearTriggerRef} type="button" disabled={saving} onClick={() => setConfirmOpen('delete')} className="text-button danger-text">{chainT.clear}</button>
          </div>
          <HistoryPagination pagination={pagination} label={chainT.recent}>
            <ChainEntryList entries={visibleEntries} onSelect={onSelect} language={language} start={pagination.start} readEntry={chainT.readEntry} />
          </HistoryPagination>
        </section>
      )}
      </>}

      {confirmOpen && (
        <ModalShell
          onClose={closeConfirm}
          focusTrapRef={focusTrapRef}
          labelledBy="clear-chain-title"
          describedBy="clear-chain-description"
          panelClassName="confirm-dialog"
        >
          <h2 id="clear-chain-title">{confirmOpen === 'discard' ? chainT.discardTitle : selectedId ? chainT.deleteOneTitle : chainT.confirmTitle}</h2>
          <p id="clear-chain-description">{confirmOpen === 'discard' ? chainT.discardBody : selectedId ? chainT.deleteOneBody : deleteDescription}</p>
          {clearError && <p className="privacy-feedback" role="alert">{chainT.clearError}</p>}
          <div className="confirm-dialog-actions">
            <button ref={cancelRef} type="button" className="secondary-button" disabled={clearing} onClick={closeConfirm}>{chainT.cancel}</button>
            <button type="button" className="danger-button" disabled={confirmDisabled} onClick={() => { void clearEntries() }}>
              <Trash2 size={18} aria-hidden="true" />
              {clearing ? chainT.clearing : confirmOpen === 'discard' ? chainT.discardDraft : selectedId ? chainT.deleteOne : chainT.confirmAction}
            </button>
          </div>
        </ModalShell>
      )}
    </div>
  )
}
