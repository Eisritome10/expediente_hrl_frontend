import { CorrectionSubmissionsList } from './CorrectionSubmissionsList'
import { mergeObservationGroups } from './observation-merge'
import { firstObservationOfReview } from './observation-groups.ts'
import { ObservationChangeSummary } from './ObservationChangeSummary'
import { ReviewEditNote } from './ReviewEditNote'
import { TruncatedText } from './TruncatedText'
import { ObservationReports } from './ObservationReports'
import { attemptLabels, countPendingCorrections, latestRejection, observationStatus, pendingAfterRejectionLabel } from './observation-status'
import type { CorrectionSubmission, ResearcherProtocolReview } from '@/types/entities'
import { formatReviewDate, REJECTION_VOCABULARY } from './protocol-review-labels'
import { formatInstant } from '@/lib/date-format'
import { StatusBadge } from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { Pencil } from 'lucide-react'

export function ResearcherObservations({ protocolId, expedientNumber, submissions, historyLoading, historyError, onRetry, reviews, onCorrect, correctableIds }: { protocolId: string; expedientNumber: string; submissions: CorrectionSubmission[]; historyLoading: boolean; historyError: boolean; onRetry: () => void; reviews: ResearcherProtocolReview[]; onCorrect?: (id: string) => void; correctableIds?: ReadonlySet<string> }) {
  const observations = reviews.filter((review) => review.outcome === 'OBSERVED').flatMap((review) => mergeObservationGroups(review.observations).map((observation, index) => ({ ...observation, key: `${review.id}-${observation.id ?? index}`, reviewId: review.id, committee: review.committee, createdAt: review.createdAt, author: review.reviewer?.fullName, editedAt: review.editedAt, editedByLabel: review.editedByLabel, editNote: review.editNote, editHistory: review.editHistory })))
  const firstObservations = firstObservationOfReview(observations)
  const open = observations.filter((observation) => !observation.resolvedAt)
  const resolved = observations.filter((observation) => observation.resolvedAt)
  const { pending: pendingCount, inReview } = countPendingCorrections(observations, submissions)
  function list(items: typeof observations) {
    return <ul className="m-0 grid list-none divide-y divide-border p-0">{items.map((observation) => {
      const status = observationStatus(observation.id, observation.resolvedAt, submissions)
      const rejection = !observation.resolvedAt && !historyLoading && !historyError && status === 'REJECTED'
        ? latestRejection(observation.id, submissions) : null
      return <li key={observation.key} className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-4">
      <div className="grid min-w-0 gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="font-semibold">{observation.type?.name ?? 'Observación'}</h4><span className="text-xs text-muted-foreground">{observation.committee} · {formatReviewDate(observation.createdAt)}</span></div>
      {rejection ? <div className="grid min-w-0 gap-2">
        <StatusBadge tone="warning" className="justify-self-start">{pendingAfterRejectionLabel}</StatusBadge>
        {rejection.comment && <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{rejection.comment}</p>}
        <p className="text-xs text-muted-foreground [overflow-wrap:anywhere]">Revisó: {rejection.reviewerName || 'Usuario no disponible'} · {formatInstant(rejection.decidedAt ?? '', 'datetime')}</p>
      </div> : <p className="text-xs font-semibold">{historyLoading ? 'Cargando estado…' : historyError ? 'Estado no disponible' : status === 'REJECTED' ? 'Pendiente de corrección' : attemptLabels[status]}</p>}
      <p className="m-0 text-xs font-semibold text-muted-foreground">Descripción</p>
      <TruncatedText text={observation.baseText} className="max-w-prose [overflow-wrap:anywhere]" />
      {firstObservations.has(observation) && <ReviewEditNote {...observation} />}
      {!observation.resolvedAt && status !== 'IN_REVIEW' && <ObservationChangeSummary audience="researcher" expedientNumber={expedientNumber} merged={observation} />}
      <p className="text-xs text-muted-foreground [overflow-wrap:anywhere]">Registrada por: {observation.author?.trim() || 'Usuario no disponible'}</p>
      {observation.resolvedAt && <p className="text-xs text-success-foreground">Resuelta el {formatReviewDate(observation.resolvedAt)}</p>}
      <details className="mt-1 min-w-0 border-t border-border pt-2"><summary className="cursor-pointer min-h-11 flex items-center text-sm font-medium focus-visible:outline-2 focus-visible:outline-ring">Historial de correcciones e informes</summary>
        <div className="grid gap-4 pt-3"><ObservationReports protocolId={protocolId} reviewIds={[observation.reviewId]} />
          <CorrectionSubmissionsList protocolId={protocolId} scope="mine" submissions={observation.id ? submissions : []} loading={historyLoading} isError={historyError} error={null} onRetry={onRetry} observationId={observation.id ?? undefined} emptyMessage="Aún no hay subsanaciones para esta observación." />
        </div></details>
      </div>
      {status !== 'IN_REVIEW' && onCorrect && observation.id && observation.memberIds.some((id) => correctableIds?.has(id)) && <Button type="button" variant="default" className="min-h-11 justify-self-end self-center" onClick={() => onCorrect(observation.id!)}><Pencil aria-hidden="true" />{rejection ? REJECTION_VOCABULARY.correctAgain : 'Subsanar'}</Button>}
    </li>})}</ul>
  }
  return <section aria-labelledby="researcher-observations-title" className="grid gap-3">
    <div className="flex flex-wrap items-center justify-between gap-3"><h3 id="researcher-observations-title" className="font-semibold">{pendingCount ? `${pendingCount} ${pendingCount === 1 ? 'observación por resolver' : 'observaciones por resolver'}` : inReview ? 'Tu subsanación está en revisión del comité' : 'Sin observaciones pendientes'}</h3>
    </div>
    {pendingCount > 0 && inReview > 0 && <p>Tu subsanación está en revisión del comité</p>}
    {open.length ? list(open) : <p className="text-muted-foreground">{resolved.length ? 'Las observaciones anteriores ya fueron revisadas y resueltas.' : 'Aquí aparecerán las observaciones cuando el comité revise tu protocolo.'}</p>}
    {resolved.length > 0 && <details className="border-t border-border pt-3"><summary className="cursor-pointer py-2 font-medium focus-visible:outline-2 focus-visible:outline-ring">Ver observaciones resueltas ({resolved.length})</summary>{list(resolved)}</details>}
  </section>
}
