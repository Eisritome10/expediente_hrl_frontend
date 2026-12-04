import { CorrectionSubmissionsList } from './CorrectionSubmissionsList'
import { observationTasks } from './correction-wizard-tasks'
import { ObservationReports } from './ObservationReports'
import { attemptLabels, countPendingCorrections, observationStatus } from './observation-status'
import type { CorrectionSubmission, ResearcherProtocolReview } from '@/types/entities'
import { formatReviewDate } from './protocol-review-labels'
import { Button } from '@/components/ui/button'
import { Files, Pencil } from 'lucide-react'

export function ResearcherObservations({ protocolId, submissions, historyLoading, historyError, onRetry, reviews, onCorrect, onCorrectMany, correctableIds }: { protocolId: string; submissions: CorrectionSubmission[]; historyLoading: boolean; historyError: boolean; onRetry: () => void; reviews: ResearcherProtocolReview[]; onCorrect?: (id: string) => void; onCorrectMany?: () => void; correctableIds?: ReadonlySet<string> }) {
  const observations = reviews.filter((review) => review.outcome === 'OBSERVED').flatMap((review) => review.observations.map((observation, index) => ({ ...observation, key: `${review.id}-${observation.id ?? index}`, reviewId: review.id, committee: review.committee, createdAt: review.createdAt, author: review.reviewer?.fullName })))
  const open = observations.filter((observation) => !observation.resolvedAt)
  const resolved = observations.filter((observation) => observation.resolvedAt)
  const { pending: pendingCount, inReview } = countPendingCorrections(observations, submissions)
  function list(items: typeof observations) {
    return <ul className="m-0 grid list-none divide-y divide-border p-0">{items.map((observation) => <li key={observation.key} className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-4">
      <div className="grid min-w-0 gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="font-semibold">{observation.type?.name ?? 'Observación'}</h4><span className="text-xs text-muted-foreground">{observation.committee} · {formatReviewDate(observation.createdAt)}</span></div>
      <p className="text-xs font-semibold">{historyLoading ? 'Cargando estado…' : historyError ? 'Estado no disponible' : attemptLabels[observationStatus(observation.id, observation.resolvedAt, submissions)]}</p>
      <p className="m-0 text-xs font-semibold text-muted-foreground">Descripción</p>
      <p className="max-w-prose whitespace-pre-wrap [overflow-wrap:anywhere]">{observation.text}</p>
      {!observation.resolvedAt && <>
        <p className="m-0 text-xs font-semibold text-muted-foreground">Qué debes cambiar</p>
        <ul className="m-0 list-disc pl-5 text-sm">{observationTasks({ editableFields: observation.editableFields ?? [], requiresNewDocument: observation.requiresNewDocument, document: observation.document }).map((task) => <li key={task.kind}>{task.label}</li>)}</ul>
      </>}
      <p className="text-xs text-muted-foreground [overflow-wrap:anywhere]">Registrada por: {observation.author?.trim() || 'Usuario no disponible'}</p>
      {observation.resolvedAt && <p className="text-xs text-success-foreground">Resuelta el {formatReviewDate(observation.resolvedAt)}</p>}
      <details className="mt-1 min-w-0 border-t border-border pt-2"><summary className="cursor-pointer py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-ring">Historial de correcciones e informes</summary>
        <div className="grid gap-4 pt-3"><ObservationReports protocolId={protocolId} reviewIds={[observation.reviewId]} />
          <CorrectionSubmissionsList protocolId={protocolId} scope="mine" submissions={observation.id ? submissions : []} loading={historyLoading} isError={historyError} error={null} onRetry={onRetry} observationId={observation.id ?? undefined} emptyMessage="Aún no hay subsanaciones para esta observación." />
        </div></details>
      </div>
      {onCorrect && observation.id && correctableIds?.has(observation.id) && <Button type="button" variant="outline" className="min-h-11 justify-self-end self-center" onClick={() => onCorrect(observation.id!)}><Pencil aria-hidden="true" />Subsanar</Button>}
    </li>)}</ul>
  }
  return <section aria-labelledby="researcher-observations-title" className="grid gap-3">
    <div className="flex flex-wrap items-center justify-between gap-3"><h3 id="researcher-observations-title" className="font-semibold">{pendingCount ? `${pendingCount} ${pendingCount === 1 ? 'observación por resolver' : 'observaciones por resolver'}` : inReview ? 'Tus correcciones están en revisión del comité' : 'Sin observaciones pendientes'}</h3>
      {onCorrectMany && <Button type="button" className="min-h-11" onClick={onCorrectMany}><Files aria-hidden="true" />Subsanar varias</Button>}
    </div>
    {open.length ? list(open) : <p className="text-muted-foreground">{resolved.length ? 'Las observaciones anteriores ya fueron revisadas y resueltas.' : 'Aquí aparecerán las observaciones cuando el comité revise tu protocolo.'}</p>}
    {resolved.length > 0 && <details className="border-t border-border pt-3"><summary className="cursor-pointer py-2 font-medium focus-visible:outline-2 focus-visible:outline-ring">Ver observaciones resueltas ({resolved.length})</summary>{list(resolved)}</details>}
  </section>
}
