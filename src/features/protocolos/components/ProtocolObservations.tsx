import { Alert, Button, Grid, Icon, Stack } from '@hrl/core-ui'
import { useEffect, useId, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { StatusBadge } from '@/components/shared/status-badge'
import { formatInstant } from '@/lib/date-format'
import type { CorrectionSubmission, ProtocolStatus, ResearcherProtocolReview } from '@/types/entities'
import { protocolObservationItems, canRespondToObservation, effectiveObservationStatus, observationStates, observationStateLabel, partitionObservations } from './protocol-observation-state.ts'
import { ObservationChangeSummary } from './ObservationChangeSummary'
import { ObservationReports } from './ObservationReports'
import { ReviewEditNote } from './ReviewEditNote'
import { SubmissionFilesReview } from './SubmissionFilesReview'
import { SubmissionDataChanges } from './SubmissionDataChanges'
import { correctionSubmissionOriginLabels, reviewableObservations, sortCorrectionSubmissions } from './protocol-correction-submissions'
import { latestRejection } from './observation-status'
import { formatReviewDate } from './protocol-review-labels'
import type { ReviewReportsContext } from './ProtocolReviewReportsCard'

type Item = ReturnType<typeof protocolObservationItems>[number]

export function ProtocolObservations({ protocolId, expedientNumber, reviews, submissions = [], protocolStatus, history = false, staff = false, committee = false, hideTitle = false, reports, onCorrect, onCorrectAll, canRegister = false, registrableIds }: {
  protocolId: string; expedientNumber: string; reviews: ResearcherProtocolReview[]; submissions?: CorrectionSubmission[]; protocolStatus?: ProtocolStatus; history?: boolean; staff?: boolean; committee?: boolean; hideTitle?: boolean; reports?: ReviewReportsContext; onCorrect?: (id: string) => void; onCorrectAll?: () => void; canRegister?: boolean; registrableIds?: ReadonlySet<string>
}) {
  const navigate = useNavigate()
  const items = partitionObservations(protocolObservationItems(reviews))
  const visible = history ? items.history : items.active
  const sortedSubmissions = sortCorrectionSubmissions(submissions)
  const correctableCount = !staff && onCorrectAll
    ? items.active.filter((item) => canRespondToObservation(item)).length
    : 0

  return <section className="ex-protocolo-observations__section" aria-label={history ? 'Observaciones corregidas' : 'Observaciones activas'}>
    {!hideTitle && <h3 className="ex-protocolo-observations__title">{history ? 'Observaciones corregidas' : 'Observaciones'}</h3>}
    {!history && correctableCount >= 2 && <Stack direction="row" wrap gap={2} className="ex-protocolo-observations__primary-action">
      <Button type="button" tone="cta" size="sm" icon="sh-pencil" onClick={onCorrectAll}>
        {`Subsanar todas (${correctableCount})`}
      </Button>
    </Stack>}
    {!visible.length && <p className="ex-protocolo-observations__empty-text">{history ? 'Aún no hay observaciones corregidas.' : 'No hay observaciones activas.'}</p>}
    <Grid columns={1} gap={3}>
      {visible.map((item, index) => (
        <ObservationItem
          key={`${item.review.id}-${item.id ?? index}`}
          item={item}
          protocolId={protocolId}
          expedientNumber={expedientNumber}
          submissions={sortedSubmissions}
          protocolStatus={protocolStatus}
          staff={staff}
          committee={committee}
          autoExpand={!history && (visible.length === 1 || ['PENDING_VERIFICATION', 'IN_DISCHARGE'].includes(effectiveObservationStatus(item)))}
          reports={reports}
          onCorrect={onCorrect}
          onAssess={(submission) => navigate(`${committee ? '/comite' : '/protocolos'}/${protocolId}/evaluar/${submission.id}`)}
          canRegister={canRegister && item.memberIds.some((id) => registrableIds?.has(id))}
        />
      ))}
    </Grid>
  </section>
}

function ObservationItem({ item, protocolId, expedientNumber, submissions, protocolStatus, staff, committee = false, autoExpand, reports, onCorrect, onAssess, canRegister }: {
  item: Item; protocolId: string; expedientNumber: string; submissions: readonly CorrectionSubmission[]; protocolStatus?: ProtocolStatus; staff: boolean; committee?: boolean; autoExpand: boolean; reports?: ReviewReportsContext; onCorrect?: (id: string) => void; onAssess: (submission: CorrectionSubmission) => void; canRegister: boolean
}) {
  const { user } = useAuth()
  const roles = user ? [user.role, ...(user.roles ?? [])] : []
  const [params] = useSearchParams()
  const target = params.get('observacion')
  const targeted = Boolean(target && item.memberIds.includes(target))
  const [expansion, setExpansion] = useState({ target, open: targeted || autoExpand })
  const expanded = expansion.target === target ? expansion.open : (targeted || autoExpand)
  const heading = useRef<HTMLButtonElement>(null)
  const contentId = useId()
  useEffect(() => {
    if (targeted) {
      heading.current?.focus({ preventScroll: true })
      heading.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    }
  }, [targeted, target])
  const status = effectiveObservationStatus(item)
  const state = observationStates[status]
  const canRespond = canRespondToObservation(item)
  const affectedDocument = item.document ?? item.members.map((member) => member.document).find((document) => document !== null) ?? null
  const rejection = status === 'REJECTED' ? latestRejection(item.id, [...submissions]) : null
  const responseId = targeted ? target : item.id
  const inReview = ['IN_DISCHARGE', 'PENDING_VERIFICATION'].includes(status)
  const activeSubmission = inReview
    ? submissions.find((submission) => submission.observations.some((obs) => item.memberIds.includes(obs.id) && obs.status === 'IN_REVIEW'))
    : undefined
  const activeSubmissionNumber = activeSubmission
    ? submissions.length - submissions.findIndex((s) => s.id === activeSubmission.id)
    : null
  const reviewableForSubmission = activeSubmission && staff
    ? reviewableObservations('staff', activeSubmission, protocolStatus, roles)
    : []

  return <article className="ex-protocolo-observations__observation" data-status={status}>
    <h4 className="ex-protocolo-observations__heading">
      <Button tone="plain" ref={heading} type="button" className="ex-protocolo-observations__observation-toggle" aria-expanded={expanded} aria-controls={contentId} onClick={() => setExpansion({ target, open: !expanded })}>
        <span className="ex-protocolo-observations__title">{item.type?.name ?? 'Observación'}</span>
        <span className="ex-protocolo-observations__hint">{item.review.committee} · {formatReviewDate(item.review.createdAt)}</span>
        <StatusBadge tone={state.variant === 'outline' ? 'neutral' : state.variant === 'secondary' ? 'warning' : state.variant === 'destructive' ? 'danger' : 'success'}>{observationStateLabel(status, staff || committee ? 'staff' : 'researcher')}</StatusBadge>
        <Icon name="sh-chevron-down" className={`ex-protocolo-observations__chevron${expanded ? ' ex-protocolo-observations__chevron--open' : ''}`} />
      </Button>
    </h4>
    {!expanded && <div className="ex-protocolo-observations__closed-preview">
      <p className="ex-protocolo-observations__preview">{item.baseText}</p>
      {affectedDocument && <p className="ex-protocolo-observations__closed-document">
        Documento: {affectedDocument.documentName ?? 'Documento'}{affectedDocument.version ? ` (v${affectedDocument.version})` : ''}
      </p>}
    </div>}
    <div id={contentId} hidden={!expanded} className="ex-protocolo-observations__body">
      <div className="ex-protocolo-observations__group-item">
        <Stack gap={2} className="ex-protocolo-observations__box ex-protocolo-observations__description">
          <p className="ex-protocolo-observations__field-label">Descripción</p>
          <p className="ex-protocolo-observations__description-text">{item.baseText}</p>
        </Stack>
        <div className="ex-protocolo-observations__box ex-protocolo-observations__changes">
          <ObservationChangeSummary merged={item} audience={staff ? 'staff' : 'researcher'} expedientNumber={expedientNumber} showEmail={canRespond} />
        </div>
      </div>
      <ReviewEditNote {...item.review} />
      <ObservationReports protocolId={protocolId} reviewIds={[item.review.id]} scope={staff ? 'staff' : 'mine'} />
      {status === 'REJECTED' && (
        <Alert tone="error" title="Observación rechazada">
          {item.reviewComment || rejection?.comment || 'Consulta el comentario en el historial de envíos.'}
        </Alert>
      )}
      {inReview && !staff && (
        <Alert tone="info">Tu respuesta está en revisión del comité.</Alert>
      )}
      {inReview && staff && (activeSubmission ? (
        <Stack gap={3} className="ex-protocolo-observations__submission-box">
          <Stack direction="row" wrap align="center" justify="between" gap={2}>
            <Stack direction="row" wrap align="center" gap={2}>
              <span className="ex-protocolo-observations__title">
                {activeSubmission.kind === 'DISCHARGE' ? 'Descargo recibido' : 'Subsanación recibida'} · Envío {activeSubmissionNumber}
              </span>
            </Stack>
            <time dateTime={activeSubmission.createdAt} className="ex-protocolo-observations__timestamp ex-protocolo-observations__hint">
              {formatInstant(activeSubmission.createdAt, 'datetime')}
            </time>
          </Stack>
          <p className="ex-protocolo-observations__hint">
            {correctionSubmissionOriginLabels[activeSubmission.origin]} · {activeSubmission.submittedBy?.fullName?.trim() || 'Remitente no disponible'}
          </p>
          {activeSubmission.detail && (
            <p className="ex-protocolo-observations__description-text">{activeSubmission.detail}</p>
          )}
          {activeSubmission.kind !== 'DISCHARGE' && activeSubmission.files.length > 0 && (
            <SubmissionFilesReview protocolId={protocolId} scope="staff" files={activeSubmission.files} />
          )}
          {activeSubmission.kind !== 'DISCHARGE' && <SubmissionDataChanges submission={activeSubmission} />}
          {reviewableForSubmission.length > 0 ? (
            <Stack direction="row" wrap align="center" gap={2}>
              <Button type="button" tone="cta" size="sm" icon="sh-check" onClick={() => onAssess(activeSubmission)}>
                Evaluar subsanación
              </Button>
            </Stack>
          ) : (
            <Alert tone="info">La respuesta está pendiente de evaluación del comité correspondiente.</Alert>
          )}
        </Stack>
      ) : (
        <Alert tone="info">La respuesta está en revisión del comité.</Alert>
      ))}
      {((!staff && canRespond && responseId && onCorrect)
        || (staff && status === 'CREATED' && reports?.canEdit(item.review.id))
        || (staff && canRespond && canRegister && responseId)) && (
        <Stack direction="row" wrap gap={2} className="ex-protocolo-observations__response-actions">
          {!staff && canRespond && responseId && onCorrect && (
            <Button size="sm" onClick={() => onCorrect(responseId)}>Subsanar</Button>
          )}
          {staff && status === 'CREATED' && reports?.canEdit(item.review.id) && (
            <Button tone="ghost" size="sm" icon="sh-pencil" onClick={() => reports.edit(item.review.id)}>Editar dictamen</Button>
          )}
          {staff && canRespond && canRegister && responseId && (
            <Button tone="ghost" size="sm" onClick={() => onCorrect?.(responseId)}>Registrar subsanación recibida</Button>
          )}
        </Stack>
      )}
    </div>
  </article>
}
