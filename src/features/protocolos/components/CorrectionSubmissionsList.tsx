import { Button, Stack, Grid, Alert, Skeleton } from '@hrl/core-ui'
import { FilePreviewButton } from './FilePreviewButton'
import { FileVisual } from '@/components/shared/FileVisual'
import type { ProtocolFilesScope } from '@/api/protocol-files'
import { useAuth } from '@/hooks/useAuth'
import { formatInstant } from '@/lib/date-format'
import { getProtocolErrorMessage } from './protocol-error-messages'
import { correctionSubmissionOriginLabels, reviewableObservations, sortCorrectionSubmissions } from './protocol-correction-submissions'
import { submissionContingencyNote } from './correction-submission-files'
import { SubmissionFilesReview } from './SubmissionFilesReview'
import { SubmissionDataChanges } from './SubmissionDataChanges'
import { SubmissionAppliedChanges } from './SubmissionAppliedChanges'
import type { ReviewObservationScopeSource } from './submission-assessment-scope'
import { attemptLabels } from './observation-status'
import { REJECTION_VOCABULARY } from './protocol-review-labels'
import { useProtocolFileDownload } from '../hooks/useProtocolFileDownload'
import type { CorrectionSubmission, ProtocolFile, ProtocolStatus, SubmissionObservation } from '@/types/entities'
import { useNavigate } from 'react-router-dom'

export function CorrectionSubmissionsList({ protocolId, scope, submissions = [], reviews: _reviews = [], loading, isError, error, onRetry, observationId, submissionId, protocolStatus, readOnly = false, committee = false, emptyMessage = 'Aún no hay subsanaciones registradas.' }: {
  protocolId: string
  scope: ProtocolFilesScope
  submissions?: readonly CorrectionSubmission[]
  reviews?: readonly { observations: readonly ReviewObservationScopeSource[] }[]
  loading: boolean
  isError: boolean
  error: unknown
  onRetry: () => void
  observationId?: string
  submissionId?: string
  protocolStatus?: ProtocolStatus
  readOnly?: boolean
  committee?: boolean
  emptyMessage?: string
}) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { download, downloading } = useProtocolFileDownload(protocolId, scope)
  const roles = user ? [user.role, ...(user.roles ?? [])] : []
  const numbered = sortCorrectionSubmissions(submissions).map((submission, index) => ({ submission, number: submissions.length - index }))
  const visible = numbered.filter(({ submission }) => (!observationId || submission.observations.some(o => o.id === observationId)) && (!submissionId || submission.id === submissionId))
  function fileButton(file: ProtocolFile) {
    return <Stack as="div" gap={2} direction="row" className="ex-protocolo-expediente--min-w-0 ex-protocolo-expediente--flex-wrap ex-protocolo-expediente--items-center"><Button data-slot="button" type="button" tone="plain" className="ex-protocolo-expediente__action ex-protocolo-expediente--h-auto ex-protocolo-expediente--min-h-11 ex-protocolo-expediente--max-w-full ex-protocolo-expediente--justify-start ex-protocolo-expediente--whitespace-normal ex-protocolo-expediente--text-left ex-protocolo-expediente--overflow-wrap-anywhere" disabled={downloading !== null} onClick={() => void download(file)}>
      <FileVisual name={file.originalName} />{downloading === file.id ? 'Descargando…' : 'Descargar'}: {file.originalName}
    </Button><FilePreviewButton protocolId={protocolId} scope={scope} file={file} /></Stack>
  }
  function renderObservation(observation: SubmissionObservation) {
    return <Grid as="div" gap={2} columns={1} key={observation.id} className="ex-protocolo-expediente--min-w-0 ex-protocolo-expediente--border-t ex-protocolo-expediente--border-border ex-protocolo-expediente--pt-3">
      <p className="ex-protocolo-expediente__reset ex-protocolo-expediente--text-xs ex-protocolo-expediente--font-semibold">{observation.committee} · {attemptLabels[observation.status] ?? 'Estado no disponible'}</p>
      <p className="ex-protocolo-expediente__reset ex-protocolo-expediente--whitespace-pre-wrap">{observation.text}</p>
      {observation.reviewedAt && <p className="ex-protocolo-expediente__reset ex-protocolo-expediente--text-xs ex-protocolo-expediente--text-muted-foreground">Revisado el {formatInstant(observation.reviewedAt, 'datetime')}</p>}
      {(observation.reviewedAt || observation.reviewerName) && <p className="ex-protocolo-expediente__reset ex-protocolo-expediente--text-xs ex-protocolo-expediente--text-muted-foreground">Revisor: {observation.reviewerName || 'Usuario no disponible'}</p>}
      {observation.reviewComment && <p className="ex-protocolo-expediente__reset ex-protocolo-expediente--whitespace-pre-wrap"><strong>Comentario de revisión: </strong>{observation.reviewComment}</p>}
      {observation.report && fileButton(observation.report)}
    </Grid>
  }
  return <Grid as="div" gap={4} columns={1} className="ex-protocolo-expediente--min-w-0">
    {loading ? <Grid as="div" gap={3} columns={1} role="status" aria-label="Cargando subsanaciones"><Skeleton height={80} width="100%" /><Skeleton height={80} width="100%" /></Grid>
      : isError ? <div data-slot="alert"><Alert tone="error"><span data-slot="alert-description">{error ? getProtocolErrorMessage(error) : 'No se pudo cargar el historial.'}<Button data-slot="button" type="button" tone="plain" className="ex-protocolo-expediente__action ex-protocolo-expediente--min-h-11" onClick={onRetry}>Reintentar</Button></span></Alert></div>
      : !visible.length ? <p className="ex-protocolo-expediente__reset ex-protocolo-expediente--text-sm ex-protocolo-expediente--text-muted-foreground">{emptyMessage}</p>
      : visible.map(({ submission, number }) => {
        const reviewable = reviewableObservations(scope, submission, protocolStatus, roles)
        const others = observationId ? submission.observations.filter(o => o.id !== observationId) : []
        const contingencyNote = submissionContingencyNote(submission)
        return <Grid as="article" gap={3} columns={1} key={submission.id} className="ex-protocolo-submission__card ex-protocolo-expediente--min-w-0 ex-protocolo-expediente--p-4 ex-protocolo-expediente--text-sm ex-protocolo-expediente--overflow-wrap-anywhere">
      <Grid as="div" gap={1} columns={1}>
        <h4 className="ex-protocolo-expediente__reset ex-protocolo-expediente--font-semibold">{submission.kind === 'DISCHARGE' ? 'Descargo' : 'Subsanación'} · Envío {number}</h4>
        <p className="ex-protocolo-expediente__reset">{correctionSubmissionOriginLabels[submission.origin]}</p>
        <p className="ex-protocolo-expediente__reset">Registrado por: {submission.submittedBy?.fullName?.trim() || 'Remitente no disponible'}</p>
        <time dateTime={submission.createdAt} className="ex-protocolo-expediente--font-mono ex-protocolo-expediente--text-xs">{formatInstant(submission.createdAt, 'datetime')}</time>
        <p className="ex-protocolo-expediente__reset">Incluye {submission.observations.length} {submission.observations.length === 1 ? 'observación' : 'observaciones'}</p>
      </Grid>
      <p className="ex-protocolo-expediente__reset ex-protocolo-expediente--whitespace-pre-wrap">{submission.detail.trim() ? submission.detail : 'Sin comentario.'}</p>
      {submission.kind !== 'DISCHARGE' && contingencyNote && <p className="ex-protocolo-expediente__reset ex-protocolo-expediente--text-xs ex-protocolo-expediente--text-muted-foreground">{contingencyNote}</p>}
      {submission.kind === 'DISCHARGE' ? null : submission.files.length === 0
        ? (submission.dataChanges?.length ? null : <p className="ex-protocolo-expediente__reset ex-protocolo-expediente--text-muted-foreground">Sin archivos ni datos propuestos</p>)
        : <SubmissionFilesReview protocolId={protocolId} scope={scope} files={submission.files} />}
      {submission.kind !== 'DISCHARGE' && <SubmissionDataChanges submission={submission} />}
      <SubmissionAppliedChanges appliedChanges={submission.appliedChanges} />
      {submission.observations.some(observation => observation.status === 'REJECTED') && <p className="ex-protocolo-expediente__reset ex-protocolo-expediente--text-xs ex-protocolo-expediente--text-muted-foreground">{REJECTION_VOCABULARY.notApplied}</p>}
      {!readOnly && reviewable.length >= 1 && <Button data-slot="button" type="button" tone="cta" size="sm" icon="sh-check" className="ex-protocolo-expediente__action ex-protocolo-expediente--h-auto ex-protocolo-expediente--max-w-full ex-protocolo-expediente--justify-self-start ex-protocolo-expediente--whitespace-normal" onClick={() => navigate(`${committee ? '/comite' : '/protocolos'}/${protocolId}/evaluar/${submission.id}`)}>Evaluar envío</Button>}
      <Grid as="div" gap={3} columns={1} className="ex-protocolo-expediente--min-w-0">
        {submission.observations.filter(o => !observationId || o.id === observationId).map(observation => renderObservation(observation))}
        {others.length > 0 && <Grid as="section" gap={3} columns={1} className="ex-protocolo-expediente--min-w-0" aria-label="También incluye">
          <h5 className="ex-protocolo-expediente__reset ex-protocolo-expediente--font-semibold">También incluye</h5>
          {others.map(observation => renderObservation(observation))}
        </Grid>}
      </Grid>
    </Grid>})}
  </Grid>
}
