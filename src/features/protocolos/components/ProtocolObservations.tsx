import { Badge, Button, Icon, Stack } from '@hrl/core-ui'
import { useEffect, useId, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { FormDialog } from '@/components/shared/FormDialog'
import type { CorrectionSubmission, ResearcherProtocolReview } from '@/types/entities'
import { protocolObservationItems, canRespondToObservation, effectiveObservationStatus, observationStates, partitionObservations } from './protocol-observation-state.ts'
import { ObservationChangeSummary } from './ObservationChangeSummary'
import { ObservationReports } from './ObservationReports'
import { ReviewEditNote } from './ReviewEditNote'
import { DischargeDialog } from './DischargeDialog'
import { latestRejection } from './observation-status'
import { formatReviewDate } from './protocol-review-labels'
import type { ReviewReportsContext } from './ProtocolReviewReportsCard'

type Item = ReturnType<typeof protocolObservationItems>[number]

export function ProtocolObservations({ protocolId, expedientNumber, reviews, submissions = [], history = false, staff = false, reports, onCorrect, canRegister = false, registrableIds }: {
  protocolId: string; expedientNumber: string; reviews: ResearcherProtocolReview[]; submissions?: CorrectionSubmission[]; history?: boolean; staff?: boolean; reports?: ReviewReportsContext; onCorrect?: (id: string) => void; canRegister?: boolean; registrableIds?: ReadonlySet<string>
}) {
  const items = partitionObservations(protocolObservationItems(reviews))
  const visible = history ? items.history : items.active
  return <section className="ex-protocolo-observations__body" aria-label={history ? 'Observaciones corregidas' : 'Observaciones activas'}>
    <h3 className="ex-protocolo-observations__title">{history ? 'Observaciones corregidas' : 'Observaciones'}</h3>
    {!visible.length && <p className="ex-protocolo-observations__empty-text">{history ? 'Aún no hay observaciones corregidas.' : 'No hay observaciones activas.'}</p>}
    {visible.map((item, index) => <ObservationItem key={`${item.review.id}-${item.id ?? index}`} item={item} protocolId={protocolId} expedientNumber={expedientNumber} submissions={submissions} staff={staff} reports={reports} onCorrect={onCorrect} canRegister={canRegister && item.memberIds.some(id => registrableIds?.has(id))} />)}
  </section>
}
function ObservationItem({ item, protocolId, expedientNumber, submissions, staff, reports, onCorrect, canRegister }: {
  item: Item; protocolId: string; expedientNumber: string; submissions: CorrectionSubmission[]; staff: boolean; reports?: ReviewReportsContext; onCorrect?: (id: string) => void; canRegister: boolean
}) {
  const [params] = useSearchParams()
  const target = params.get('observacion')
  const targeted = Boolean(target && item.memberIds.includes(target))
  const [expansion, setExpansion] = useState({ target, open: targeted })
  const expanded = expansion.target === target ? expansion.open : targeted
  const [dialog, setDialog] = useState<'discharge' | 'register' | null>(null)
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
  const rejection = status === 'REJECTED' ? latestRejection(item.id, submissions) : null
  const responseId = targeted ? target : item.id
  return <article className="ex-protocolo-observations__observation">
    <h4 className="ex-protocolo-observations__heading"><Button tone="plain" ref={heading} type="button" className="ex-protocolo-observations__observation-toggle" aria-expanded={expanded} aria-controls={contentId} onClick={() => setExpansion({ target, open: !expanded })}>
      <span className="ex-protocolo-observations__title">{item.type?.name ?? 'Observación'}</span>
      <span className="ex-protocolo-observations__hint">{item.review.committee} · {formatReviewDate(item.review.createdAt)}</span>
      <Badge tone={state.variant === 'outline' ? 'none' : state.variant === 'secondary' ? 'warn' : state.variant === 'destructive' ? 'crit' : 'ok'} label={state.label} />
      <Icon name="sh-chevron-down" className="ex-protocolo-observations__chevron" />
    </Button></h4>
    <div id={contentId} hidden={!expanded} className="ex-protocolo-observations__body">
      <div><p className="ex-protocolo-observations__field-label">Descripción</p><p className="ex-protocolo-observations__text">{item.baseText}</p></div>
      <ReviewEditNote {...item.review} />
      <ObservationChangeSummary merged={item} audience={staff ? 'staff' : 'researcher'} expedientNumber={expedientNumber} showEmail={canRespond} />
      <ObservationReports protocolId={protocolId} reviewIds={[item.review.id]} scope={staff ? 'staff' : 'mine'} />
      {status === 'REJECTED' && <p className="ex-protocolo-observations__text"><strong>Motivo del rechazo: </strong>{item.reviewComment || rejection?.comment || 'Consulta el comentario en el historial de envíos.'}</p>}
      {['IN_DISCHARGE', 'PENDING_VERIFICATION'].includes(status) && <p role="status" className="ex-protocolo-observations__text">{staff ? 'La respuesta está en revisión del comité' : 'Tu respuesta está en revisión del comité'}</p>}
      <Stack className="ex-protocolo-observations__response-actions">
        {!staff && canRespond && responseId && onCorrect && <><Button className="ex-protocolo-observations__action" onClick={() => onCorrect(responseId)}>Subsanar</Button><Button tone="ghost" className="ex-protocolo-observations__action" onClick={() => setDialog('discharge')}>Presentar descargo</Button></>}
        {staff && status === 'CREATED' && reports?.canEdit(item.review.id) && <Button tone="ghost" className="ex-protocolo-observations__action" onClick={() => reports.edit(item.review.id)}>Editar dictamen</Button>}
        {staff && canRespond && canRegister && responseId && <Button tone="ghost" className="ex-protocolo-observations__action" onClick={() => setDialog('register')}>Registrar subsanación recibida</Button>}
      </Stack>
    </div>
    {dialog === 'discharge' && responseId && <DischargeDialog protocolId={protocolId} observationId={responseId} staff={staff} onClose={() => setDialog(null)} />}
    {dialog === 'register' && responseId && <FormDialog title="Registrar subsanación recibida" description="Selecciona el tipo de respuesta recibida por correo." onClose={() => setDialog(null)}><Stack className="ex-protocolo-observations__dialog-actions"><Button className="ex-protocolo-observations__action" onClick={() => onCorrect?.(responseId)}>Corrección con documentos</Button><Button tone="ghost" className="ex-protocolo-observations__action" onClick={() => setDialog('discharge')}>Descargo (solo texto)</Button></Stack></FormDialog>}
  </article>
}
