import { useEffect, useId, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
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
  return <section className="grid min-w-0 gap-4" aria-label={history ? 'Observaciones corregidas' : 'Observaciones activas'}>
    <h3 className="font-semibold">{history ? 'Observaciones corregidas' : 'Observaciones'}</h3>
    {!visible.length && <p className="text-muted-foreground">{history ? 'Aún no hay observaciones corregidas.' : 'No hay observaciones activas.'}</p>}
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
  return <article className="grid min-w-0 gap-3 bg-muted p-4">
    <h4><button ref={heading} type="button" className="flex min-h-11 w-full flex-wrap items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-ring" aria-expanded={expanded} aria-controls={contentId} onClick={() => setExpansion({ target, open: !expanded })}>
      <span className="font-semibold">{item.type?.name ?? 'Observación'}</span>
      <span className="text-xs text-muted-foreground">{item.review.committee} · {formatReviewDate(item.review.createdAt)}</span>
      <Badge variant={state.variant} className="max-w-full whitespace-normal">{state.label}</Badge>
      <ChevronDown aria-hidden="true" className="ml-auto size-4 shrink-0" />
    </button></h4>
    <div id={contentId} hidden={!expanded} className={expanded ? 'grid min-w-0 gap-4' : 'hidden'}>
      <div><p className="text-xs font-semibold text-muted-foreground">Descripción</p><p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{item.baseText}</p></div>
      <ReviewEditNote {...item.review} />
      <ObservationChangeSummary merged={item} audience={staff ? 'staff' : 'researcher'} expedientNumber={expedientNumber} showEmail={canRespond} />
      <ObservationReports protocolId={protocolId} reviewIds={[item.review.id]} scope={staff ? 'staff' : 'mine'} />
      {status === 'REJECTED' && <p className="whitespace-pre-wrap [overflow-wrap:anywhere]"><strong>Motivo del rechazo: </strong>{item.reviewComment || rejection?.comment || 'Consulta el comentario en el historial de envíos.'}</p>}
      {['IN_DISCHARGE', 'PENDING_VERIFICATION'].includes(status) && <p role="status">{staff ? 'La respuesta está en revisión del comité' : 'Tu respuesta está en revisión del comité'}</p>}
      <div className="flex flex-wrap gap-2">
        {!staff && canRespond && responseId && onCorrect && <><Button className="min-h-11" onClick={() => onCorrect(responseId)}>Subsanar</Button><Button variant="secondary" className="min-h-11" onClick={() => setDialog('discharge')}>Presentar descargo</Button></>}
        {staff && status === 'CREATED' && reports?.canEdit(item.review.id) && <Button variant="outline" className="min-h-11" onClick={() => reports.edit(item.review.id)}>Editar dictamen</Button>}
        {staff && canRespond && canRegister && responseId && <Button variant="outline" className="h-auto min-h-11 whitespace-normal" onClick={() => setDialog('register')}>Registrar subsanación recibida</Button>}
      </div>
    </div>
    {dialog === 'discharge' && responseId && <DischargeDialog protocolId={protocolId} observationId={responseId} staff={staff} onClose={() => setDialog(null)} />}
    {dialog === 'register' && responseId && <FormDialog title="Registrar subsanación recibida" description="Selecciona el tipo de respuesta recibida por correo." onClose={() => setDialog(null)}><div className="flex flex-wrap gap-3"><Button className="h-auto min-h-11 whitespace-normal" onClick={() => onCorrect?.(responseId)}>Corrección con documentos</Button><Button variant="secondary" className="min-h-11" onClick={() => setDialog('discharge')}>Descargo (solo texto)</Button></div></FormDialog>}
  </article>
}
