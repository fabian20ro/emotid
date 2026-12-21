import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, Eye, EyeOff } from 'lucide-react'
import { sessionHistory } from '../data/session-repo'
import type { Session } from '../data/types'
import { useLanguage } from '../context/LanguageContext'

type Presentation = typeof import('../data/session-presentation')

export function RecentThread({ session, onOpenJournal }: { session: Session; onOpenJournal: () => void }) {
  const { section } = useLanguage()
  const t = section('today')
  const [expanded, setExpanded] = useState(false)
  const Icon = expanded ? EyeOff : Eye

  useEffect(() => {
    if (!expanded) return
    const hide = () => setExpanded(false)
    const visibilityChanged = () => { if (document.hidden) hide() }
    document.addEventListener('visibilitychange', visibilityChanged)
    window.addEventListener('pagehide', hide)
    return () => {
      document.removeEventListener('visibilitychange', visibilityChanged)
      window.removeEventListener('pagehide', hide)
    }
  }, [expanded])

  return (
    <>
      <div className="recent-preview">
        <button type="button" className="text-button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          <Icon size={18} aria-hidden="true" />
          {expanded ? t.hideRecent : t.showRecent}
        </button>
        {expanded && <RecentSummary session={session} />}
      </div>
      <button type="button" className="icon-button" onClick={onOpenJournal} aria-label={t.continue}>
        <ArrowRight size={19} aria-hidden="true" />
      </button>
    </>
  )
}

function RecentSummary({ session }: { session: Session }) {
  const { language, section } = useLanguage()
  const t = section('today')
  const [presentation, setPresentation] = useState<Presentation | null>(null)
  const [failed, setFailed] = useState(false)
  const summaryRef = useRef<HTMLDivElement>(null)

  const origin = useRef<{ focus: Element | null; scrollTop: number } | null>(null)
  useLayoutEffect(() => {
    const summary = summaryRef.current
    const main = summary?.closest('main')
    if (!summary || !main) return
    if (!presentation) {
      origin.current = { focus: document.activeElement, scrollTop: main.scrollTop }
      return
    }
    if (document.hidden || document.activeElement !== origin.current?.focus || main.scrollTop !== origin.current.scrollTop) return
    if (summary.getBoundingClientRect().bottom > main.getBoundingClientRect().bottom) {
      summary.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }
  }, [presentation])

  useEffect(() => {
    let active = true
    void import('../data/session-presentation').then(async module => {
      // Another tab can delete the session while the presentation chunk loads.
      if (!active) return
      const exists = await sessionHistory.check(session.id)
      if (!active) return
      if (exists) setPresentation(module)
      else setFailed(true)
    }).catch(() => { if (active) setFailed(true) })
    return () => { active = false }
  }, [session.id])

  return (
    <div ref={summaryRef} className="recent-thread-main">
      {presentation ? <>
        <span className="muted text-xs">{new Intl.DateTimeFormat(language, { dateStyle: 'medium' }).format(session.timestamp)}</span>
        <strong>{presentation.getSessionResultHeading(session, language, t.rejectedResult, section('reflectionScreen').initialChoice, section('dimensional'))}</strong>
        <span className="muted text-xs">{section('journalScreen').relationship[presentation.getJournalRelationship(session)]}</span>
      </> : <p className="muted text-sm m-0" role="status">{failed ? t.recentUnavailable : t.recentLoading}</p>}
    </div>
  )
}
