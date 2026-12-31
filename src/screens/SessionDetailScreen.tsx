import { useCallback, useRef, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { useLanguage } from '../context/LanguageContext'
import { describePlacement } from '../models/dimensional/placement'
import { MODEL_IDS } from '../models/constants'
import { ScreenHeader } from '../components/ScreenHeader'
import { ModalShell } from '../components/ModalShell'
import { useFocusTrap } from '../hooks/useFocusTrap'
import { BodySignalList } from '../components/BodySignalList'
import { getSomaticRegionLabel } from '../models/somatic'
import { getIntensityLabel, getSensationLabel } from '../models/somatic/display'
import type { Session } from '../data/types'
import { getDetailRelationship, getEmotionDisplayLabel } from '../data/session-presentation'
import { getExplicitFit, getSessionResults } from '../data/session-policy'
import { isNamedRoute, isSuggestionGroup } from '../data/fit-scope'
import { getReflectionChoiceLabels } from '../data/reflection-choices'

interface SessionDetailScreenProps {
  session?: Session
  onBack: () => void
  onDelete: (id: string) => Promise<void>
}

export function SessionDetailScreen({ session, onBack, onDelete }: SessionDetailScreenProps) {
  const { language, section } = useLanguage()
  const t = section('sessionDetail')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState(false)
  const deleteTriggerRef = useRef<HTMLButtonElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)
  const closeConfirm = useCallback(() => {
    if (deleting) return
    setConfirmOpen(false)
    setDeleteError(false)
  }, [deleting])
  const focusTrapRef = useFocusTrap(confirmOpen, closeConfirm, cancelRef, deleteTriggerRef)

  if (!session) return <div className="screen"><ScreenHeader title={t.title} onBack={onBack} /><p className="muted">{t.older}</p></div>

  const reflection = section('reflectionScreen')
  const groupAnswer = session.explicitFit && isSuggestionGroup(session, session.selectedResultIds)
  const relationship = getDetailRelationship(session)
  const resultTitle = relationship === 'groupPartial' ? t.originalSuggestions
    : relationship === 'legacyNo' ? (isNamedRoute(session.entryRoute) || session.selectedResultIds?.length ? t.initialChoice : t.originalSuggestions)
    : relationship === 'rejected' && isNamedRoute(session.entryRoute) ? t.rejectedChoice
    : t.relationship[relationship]
  const answer = getExplicitFit(session)
  const fit = answer && (groupAnswer ? reflection.groupAnswers[answer]
    : relationship === 'legacyNo' ? reflection.legacyNo : reflection[answer])
  const showPlutchikChoices = session.modelId === MODEL_IDS.PLUTCHIK &&
    session.selections.some(choice => !session.results.some(result => result.id === choice.emotionId))
  const displayLabel = (result: Session['results'][number]) => getEmotionDisplayLabel(result, language, session.entryRoute)
  const choices = getReflectionChoiceLabels(session, language, reflection)
  const bodySignals = session.selections.flatMap((selection) => {
    const sensationType = selection.extras?.sensationType
    if (typeof sensationType !== 'string') return []
    const intensity = getIntensityLabel(selection.extras?.intensity, language)
    return [{
      region: getSomaticRegionLabel(selection.emotionId, language, selection.label[language]),
      sensation: getSensationLabel(sensationType, language) ?? sensationType,
      intensity,
    }]
  })

  const deleteCurrentSession = async () => {
    if (deleting) return
    setDeleting(true)
    setDeleteError(false)
    try {
      await onDelete(session.id)
      setConfirmOpen(false)
    } catch {
      setDeleteError(true)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="screen" data-testid="session-detail-screen">
      <ScreenHeader title={t.title} onBack={onBack} lede={new Intl.DateTimeFormat(language, { dateStyle: 'long', timeStyle: 'short' }).format(session.timestamp)} />
      <dl className="detail-list">
        {showPlutchikChoices && <div>
          <dt>{t.chosenEmotions}</dt>
          <dd>{session.selections.map(choice => choice.label[language]).join(', ')}</dd>
        </div>}
        {session.placement && <div><dt>{resultTitle}</dt><dd>{describePlacement(session.placement, section('dimensional')).summary}</dd></div>}
        {session.results.length > 0 && <div>
          <dt>{resultTitle}</dt>
          <dd>{(session.selectedResultIds?.length ? getSessionResults(session) : session.results).map(displayLabel).join(', ')}</dd>
        </div>}
        {!!session.selectedResultIds?.length && <div><dt>{t.originalSuggestions}</dt><dd>{session.results.map(displayLabel).join(', ')}</dd></div>}
        {bodySignals.length > 0 && (
          <div>
            <dt>{t.bodySignals}</dt>
            <dd><BodySignalList signals={bodySignals} /></dd>
          </div>
        )}
        {fit && <div><dt>{groupAnswer || relationship === 'groupPartial' ? t.groupFit : t.fit}</dt><dd>{fit}</dd></div>}
        {choices.need && <div><dt>{t.need}</dt><dd>{choices.need}</dd></div>}
        {choices.step && <div><dt>{t.step}</dt><dd>{choices.step}</dd></div>}
      </dl>
      {!fit && !choices.need && !choices.step && relationship === 'legacy' && (
        <p className="muted text-sm">{t.older}</p>
      )}
      <button
        ref={deleteTriggerRef}
        type="button"
        className="danger-button mt-6"
        onClick={() => setConfirmOpen(true)}
      >
        <Trash2 size={19} aria-hidden="true" />
        {t.delete}
      </button>

      {confirmOpen && (
        <ModalShell
          onClose={closeConfirm}
          focusTrapRef={focusTrapRef}
          labelledBy="delete-session-title"
          describedBy="delete-session-description"
          panelClassName="confirm-dialog"
        >
          <h2 id="delete-session-title">{t.confirmTitle}</h2>
          <p id="delete-session-description">{t.confirmBody}</p>
          {deleteError && <p className="privacy-feedback" role="alert">{t.deleteError}</p>}
          <div className="confirm-dialog-actions">
            <button ref={cancelRef} type="button" className="secondary-button" disabled={deleting} onClick={closeConfirm}>{t.cancel}</button>
            <button type="button" className="danger-button" disabled={deleting} onClick={() => { void deleteCurrentSession() }}>
              <Trash2 size={18} aria-hidden="true" />
              {deleting ? t.deleting : t.confirmAction}
            </button>
          </div>
        </ModalShell>
      )}
    </div>
  )
}
