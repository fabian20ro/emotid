import { useEffect, useLayoutEffect, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'

interface ModalShellProps {
  onClose: () => void
  focusTrapRef?: RefObject<HTMLDivElement | null>
  labelledBy?: string
  describedBy?: string
  backdropClassName?: string
  viewportClassName?: string
  panelClassName: string
  children: ReactNode
}

export function ModalShell({
  onClose,
  focusTrapRef,
  labelledBy,
  describedBy,
  backdropClassName = 'dialog-backdrop',
  viewportClassName = 'dialog-viewport',
  panelClassName,
  children,
}: ModalShellProps) {
  // The dialog and backdrop are body portals, outside the app root.
  useLayoutEffect(() => {
    const root = document.getElementById('root')
    if (!root || root.hasAttribute('inert')) return
    root.setAttribute('inert', '')
    return () => root.removeAttribute('inert')
  }, [])

  // Validate after the portal children commit; render-time checks report valid child targets as missing.
  useEffect(() => {
    if (labelledBy && !document.getElementById(labelledBy)) {
      console.warn('[ModalShell] labelledBy target not found:', labelledBy)
    }
    if (describedBy && !document.getElementById(describedBy)) {
      console.warn('[ModalShell] describedBy target not found:', describedBy)
    }
  }, [labelledBy, describedBy])
  const content = (
    <>
      <div
        className={backdropClassName}
        onClick={onClose}
      />
      <div className={viewportClassName}>
        <div
          ref={focusTrapRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={labelledBy}
          aria-describedby={describedBy}
          tabIndex={-1}
          className={panelClassName}
          onClick={(e) => e.stopPropagation()}
        >
          {children}
        </div>
      </div>
    </>
  )

  if (typeof document === 'undefined') {
    return content
  }

  return createPortal(content, document.body)
}
