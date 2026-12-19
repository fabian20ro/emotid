import { useEffect, useState } from 'react'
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
    <div className="recent-thread-main">
      {presentation ? <>
        <span className="muted text-xs">{new Intl.DateTimeFormat(language, { dateStyle: 'medium' }).format(session.timestamp)}</span>
        <strong>{presentation.getSessionResultHeading(session, language, t.rejectedResult, section('reflectionScreen').initialChoice, section('dimensional'))}</strong>
        <span className="muted text-xs">{section('journalScreen').relationship[presentation.getJournalRelationship(session)]}</span>
      </> : <p className="muted text-sm m-0" role="status">{failed ? t.recentUnavailable : t.recentLoading}</p>}
    </div>
  )
}
