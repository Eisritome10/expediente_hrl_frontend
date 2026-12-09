import { Button, Icon, Stack } from '@hrl/core-ui'
import { CorrectionSubmissionsList } from './CorrectionSubmissionsList'
import { mergeObservationGroups } from './observation-merge'
import { firstObservationOfReview } from './observation-groups.ts'
import { ObservationChangeSummary } from './ObservationChangeSummary'
import { ReviewEditNote } from './ReviewEditNote'
import { TruncatedText } from './TruncatedText'
import { ObservationReports } from './ObservationReports'
import { SubmissionAppliedChanges } from './SubmissionAppliedChanges'
import { attemptLabels, countPendingCorrections, latestRejection, observationStatus, pendingAfterRejectionLabel } from './observation-status'
import type { CorrectionSubmission, ResearcherProtocolReview } from '@/types/entities'
import { formatReviewDate, REJECTION_VOCABULARY } from './protocol-review-labels'
import { formatInstant } from '@/lib/date-format'
import { StatusBadge } from '@/components/shared/status-badge'

export function ResearcherObservations({ protocolId, expedientNumber, submissions, historyLoading, historyError, onRetry, reviews, onCorrect, correctableIds }: { protocolId: string; expedientNumber: string; submissions: CorrectionSubmission[]; historyLoading: boolean; historyError: boolean; onRetry: () => void; reviews: ResearcherProtocolReview[]; onCorrect?: (id: string) => void; correctableIds?: ReadonlySet<string> }) {
  const observations = reviews.filter((review) => review.outcome === 'OBSERVED').flatMap((review) => mergeObservationGroups(review.observations).map((observation, index) => ({ ...observation, key: `${review.id}-${observation.id ?? index}`, reviewId: review.id, committee: review.committee, createdAt: review.createdAt, author: review.reviewer?.fullName, editedAt: review.editedAt, editedByLabel: review.editedByLabel, editNote: review.editNote, editHistory: review.editHistory })))
  const firstObservations = firstObservationOfReview(observations)
  const open = observations.filter((observation) => !observation.resolvedAt)
  const resolved = observations.filter((observation) => observation.resolvedAt)
  const { pending: pendingCount, inReview } = countPendingCorrections(observations, submissions)
  const resolvedWithChanges = resolved.some((observation) =>
    submissions.some((submission) =>
      submission.appliedChanges &&
      submission.observations.some((obs) => observation.memberIds.includes(obs.id) && obs.status === 'ACCEPTED'),
    ),
  )
  function list(items: typeof observations) {
    return <ul className="ex-protocolo-observations__researcher-list">{items.map((observation) => {
      const status = observationStatus(observation.id, observation.resolvedAt, submissions)
      const rejection = !observation.resolvedAt && !historyLoading && !historyError && status === 'REJECTED'
        ? latestRejection(observation.id, submissions) : null
      const acceptedSubmission = observation.resolvedAt
        ? submissions.find((submission) =>
            submission.appliedChanges &&
            submission.observations.some((obs) => observation.memberIds.includes(obs.id) && obs.status === 'ACCEPTED'),
          )
        : undefined
      return <li key={observation.key} className="ex-protocolo-observations__researcher-item">
      <Stack className="ex-protocolo-observations__fields">
      <Stack className="ex-protocolo-observations__item-heading"><h4 className="ex-protocolo-observations__title">{observation.type?.name ?? 'Observación'}</h4><span className="ex-protocolo-observations__hint">{observation.committee} · {formatReviewDate(observation.createdAt)}</span></Stack>
      {rejection ? <Stack className="ex-protocolo-observations__fields">
        <StatusBadge tone="warning" className="ex-protocolo-observations__rejection-state">{pendingAfterRejectionLabel}</StatusBadge>
        {rejection.comment && <p className="ex-protocolo-observations__text">{rejection.comment}</p>}
        <p className="ex-protocolo-observations__hint">Revisó: {rejection.reviewerName || 'Usuario no disponible'} · {formatInstant(rejection.decidedAt ?? '', 'datetime')}</p>
      </Stack> : <p className="ex-protocolo-observations__attempt">{historyLoading ? 'Cargando estado…' : historyError ? 'Estado no disponible' : status === 'REJECTED' ? 'Pendiente de corrección' : attemptLabels[status]}</p>}
      <p className="ex-protocolo-observations__field-label">Descripción</p>
      <TruncatedText text={observation.baseText} className="ex-protocolo-observations__description-text" />
      {acceptedSubmission?.appliedChanges && (
        <SubmissionAppliedChanges
          appliedChanges={acceptedSubmission.appliedChanges}
          title="Tu observación fue subsanada — Cambios aplicados"
        />
      )}
      {firstObservations.has(observation) && <ReviewEditNote {...observation} />}
      {!observation.resolvedAt && status !== 'IN_REVIEW' && <ObservationChangeSummary audience="researcher" expedientNumber={expedientNumber} merged={observation} />}
      <p className="ex-protocolo-observations__hint">Registrada por: {observation.author?.trim() || 'Usuario no disponible'}</p>
      {observation.resolvedAt && <p className="ex-protocolo-observations__resolved">Resuelta el {formatReviewDate(observation.resolvedAt)}</p>}
      <details className="ex-protocolo-observations__attempt-history"><summary className="ex-protocolo-observations__history-toggle">Historial de correcciones e informes</summary>
        <Stack className="ex-protocolo-observations__history-content"><ObservationReports protocolId={protocolId} reviewIds={[observation.reviewId]} />
          <CorrectionSubmissionsList protocolId={protocolId} scope="mine" submissions={observation.id ? submissions : []} loading={historyLoading} isError={historyError} error={null} onRetry={onRetry} observationId={observation.id ?? undefined} emptyMessage="Aún no hay subsanaciones para esta observación." />
        </Stack></details>
      </Stack>
      {status !== 'IN_REVIEW' && onCorrect && observation.id && observation.memberIds.some((id) => correctableIds?.has(id)) && <Button type="button" tone="cta" className="ex-protocolo-observations__correct-action" onClick={() => onCorrect(observation.id!)}><Icon name="sh-pencil" />{rejection ? REJECTION_VOCABULARY.correctAgain : 'Subsanar'}</Button>}
    </li>})}</ul>
  }
  return <section aria-labelledby="researcher-observations-title" className="ex-protocolo-observations__section">
    <Stack className="ex-protocolo-observations__item-heading"><h3 id="researcher-observations-title" className="ex-protocolo-observations__title">{pendingCount ? `${pendingCount} ${pendingCount === 1 ? 'observación por resolver' : 'observaciones por resolver'}` : inReview ? 'Tu subsanación está en revisión del comité' : 'Sin observaciones pendientes'}</h3>
    </Stack>
    {pendingCount > 0 && inReview > 0 && <p className="ex-protocolo-observations__text">Tu subsanación está en revisión del comité</p>}
    {open.length ? list(open) : <p className="ex-protocolo-observations__empty-text">{resolved.length ? 'Las observaciones anteriores ya fueron revisadas y resueltas.' : 'Aquí aparecerán las observaciones cuando el comité revise tu protocolo.'}</p>}
    {resolved.length > 0 && <details open={resolvedWithChanges && !open.length} className="ex-protocolo-observations__resolved-history"><summary className="ex-protocolo-observations__resolved-toggle">Ver observaciones resueltas ({resolved.length})</summary>{list(resolved)}</details>}
  </section>
}
