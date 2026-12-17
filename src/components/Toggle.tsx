import { useId, useRef } from 'react'
import { useLanguage } from '../context/LanguageContext'

interface ToggleProps {
  checked: boolean
  label: string
  describedBy?: string
  onChange: (checked: boolean) => void
  disabled?: boolean
  unconfirmed?: boolean
}

export function Toggle({ checked, label, describedBy, onChange, disabled = false, unconfirmed }: ToggleProps) {
  const id = useId()
  const control = useRef<HTMLButtonElement>(null)
  const t = useLanguage().section('privacyData')
  return (
    <>
      <button
        ref={control}
        aria-describedby={unconfirmed === undefined ? describedBy : id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        className={checked ? 'switch is-on' : 'switch'}
        onClick={() => onChange(!checked)}
      ><span /></button>
      {unconfirmed !== undefined && (
        <div className="preference-failure">
          <p id={id} role="alert" className="privacy-feedback">{unconfirmed ? t.enableFailed : t.temporaryOff}</p>
          <button type="button" className="secondary-button" aria-label={`${t.retryPreference}: ${label}`} onClick={() => {
            control.current?.focus()
            onChange(unconfirmed)
          }}>{t.retryPreference}</button>
        </div>
      )}
    </>
  )
}
