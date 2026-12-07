import { Button, Stack, Grid, Alert, Skeleton, Checkbox } from '@hrl/core-ui'
import { FilePreviewButton } from './FilePreviewButton'
import { useId, useRef, useState } from 'react'
import { FileVisual } from '@/components/shared/FileVisual'
import type { ProtocolFilesScope } from '@/api/protocol-files'
import { FormDialog } from '@/components/shared/FormDialog'
import { FormAlert } from '@/components/shared/FormAlert'
import { useAuth } from '@/hooks/useAuth'
import { formatInstant } from '@/lib/date-format'
import { getProtocolErrorMessage } from './protocol-error-messages'
import { correctionSubmissionOriginLabels, reviewableObservations, sortCorrectionSubmissions } from './protocol-correction-submissions'
import { submissionContingencyNote } from './correction-submission-files'
import { acceptanceNotice } from './document-version-history'
import { SubmissionFilesReview } from './SubmissionFilesReview'
import { SubmissionDataChanges } from './SubmissionDataChanges'
import { buildAssessmentIds, isAssessmentComplete, splitAssessmentScope } from './submission-assessment-scope.ts'
import { attemptLabels } from './observation-status'
import { REJECTION_VOCABULARY } from './protocol-review-labels'
import { SingleFileSlot } from './SingleFileSlot'
import { validateProtocolFile } from './protocol-file-rules'
import { useProtocolFileDownload } from '../hooks/useProtocolFileDownload'
import { useAssessCorrection, useAssessCorrectionGroup } from '../hooks/useProtocolFiles'
import type { CorrectionSubmission, ProtocolFile, ProtocolStatus, SubmissionFile, SubmissionObservation } from '@/types/entities'

type ReviewObservation = {
  id: string | null
  document?: { fileId?: string } | null
  requiresNewDocument?: boolean
  editableFields?: readonly string[] | null
}
type Assessment = { submissionId: string; observations: SubmissionObservation[] }

function assessmentScope(observations: readonly SubmissionObservation[], reviews: readonly { observations: readonly ReviewObservation[] }[]) {
  const byId = new Map(reviews.flatMap(review => review.observations).map(observation => [observation.id, observation]))
  return splitAssessmentScope(observations.map(observation => {
    const reviewObservation = byId.get(observation.id)
    return reviewObservation ? { ...reviewObservation, id: observation.id } : { id: observation.id, requiresNewDocument: true }
  }))
}

export function CorrectionSubmissionsList({ protocolId, scope, submissions = [], reviews = [], loading, isError, error, onRetry, observationId, protocolStatus, emptyMessage = 'Aún no hay subsanaciones registradas.' }: {
  protocolId: string
  scope: ProtocolFilesScope
  submissions?: readonly CorrectionSubmission[]
  reviews?: readonly { observations: readonly ReviewObservation[] }[]
  loading: boolean
  isError: boolean
  error: unknown
  onRetry: () => void
  observationId?: string
  protocolStatus?: ProtocolStatus
  emptyMessage?: string
}) {
  const { user } = useAuth()
  const { download, downloading } = useProtocolFileDownload(protocolId, scope)
  const [assessment, setAssessment] = useState<Assessment | null>(null)
  const roles = user ? [user.role, ...(user.roles ?? [])] : []
  const numbered = sortCorrectionSubmissions(submissions).map((submission, index) => ({ submission, number: submissions.length - index }))
  const visible = numbered.filter(({ submission }) => !observationId || submission.observations.some(o => o.id === observationId))
  const currentSubmission = assessment && submissions.find(s => s.id === assessment.submissionId)
  const currentReviewable = currentSubmission ? reviewableObservations(scope, currentSubmission, protocolStatus, roles) : []
  const isDischarge = currentSubmission?.kind === 'DISCHARGE'
  const currentScope = isDischarge ? { required: currentReviewable.map(o => o.id), optional: [] } : assessmentScope(currentReviewable, reviews)
  const pendingRequiredIds = isDischarge ? currentSubmission!.observations.filter(o => o.status === 'IN_REVIEW').map(o => o.id) : assessmentScope(currentSubmission?.observations.filter(o => o.status === 'IN_REVIEW') ?? [], reviews).required
  const assessmentChanged = assessment !== null && (
    currentReviewable.length !== assessment.observations.length
    || assessment.observations.some(o => !currentReviewable.some(current => current.id === o.id)))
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
        return <Grid as="article" gap={3} columns={1} key={submission.id} className="ex-protocolo-expediente--min-w-0 ex-protocolo-expediente--border-l-2 ex-protocolo-expediente--border-border ex-protocolo-expediente--bg-muted ex-protocolo-expediente--p-4 ex-protocolo-expediente--text-sm ex-protocolo-expediente--overflow-wrap-anywhere">
      <Grid as="div" gap={1} columns={1}>
        <h4 className="ex-protocolo-expediente__reset ex-protocolo-expediente--font-semibold">{submission.kind === 'DISCHARGE' ? 'Descargo' : 'Subsanación'} · Envío {number}</h4>
        <p className="ex-protocolo-expediente__reset">{correctionSubmissionOriginLabels[submission.origin]}</p>
        <p className="ex-protocolo-expediente__reset">Registrado por: {submission.submittedBy?.fullName?.trim() || 'Remitente no disponible'}</p>
        <time dateTime={submission.createdAt} className="ex-protocolo-expediente--font-mono ex-protocolo-expediente--text-xs">{formatInstant(submission.createdAt, 'datetime')}</time>
        <p className="ex-protocolo-expediente__reset">Incluye {submission.observations.length} {submission.observations.length === 1 ? 'observación' : 'observaciones'}</p>
      </Grid>
      <p className="ex-protocolo-expediente__reset ex-protocolo-expediente--whitespace-pre-wrap">{submission.detail}</p>
      {submission.kind !== 'DISCHARGE' && contingencyNote && <p className="ex-protocolo-expediente__reset ex-protocolo-expediente--text-xs ex-protocolo-expediente--text-muted-foreground">{contingencyNote}</p>}
      {submission.kind === 'DISCHARGE' ? null : submission.files.length === 0
        ? (submission.dataChanges?.length ? null : <p className="ex-protocolo-expediente__reset ex-protocolo-expediente--text-muted-foreground">Sin archivos ni datos propuestos</p>)
        : <SubmissionFilesReview protocolId={protocolId} scope={scope} files={submission.files} />}
      {submission.kind !== 'DISCHARGE' && <SubmissionDataChanges submission={submission} />}
      {submission.observations.some(observation => observation.status === 'REJECTED') && <p className="ex-protocolo-expediente__reset ex-protocolo-expediente--text-xs ex-protocolo-expediente--text-muted-foreground">{REJECTION_VOCABULARY.notApplied}</p>}
      {reviewable.length >= 1 && <Button data-slot="button" type="button" tone="ghost" className="ex-protocolo-expediente__action ex-protocolo-expediente--h-auto ex-protocolo-expediente--min-h-11 ex-protocolo-expediente--max-w-full ex-protocolo-expediente--justify-self-start ex-protocolo-expediente--whitespace-normal" onClick={() => setAssessment({ submissionId: submission.id, observations: reviewable })}>Evaluar envío</Button>}
      <Grid as="div" gap={3} columns={1} className="ex-protocolo-expediente--min-w-0">
        {submission.observations.filter(o => !observationId || o.id === observationId).map(observation => renderObservation(observation))}
        {others.length > 0 && <Grid as="section" gap={3} columns={1} className="ex-protocolo-expediente--min-w-0" aria-label="También incluye">
          <h5 className="ex-protocolo-expediente__reset ex-protocolo-expediente--font-semibold">También incluye</h5>
          {others.map(observation => renderObservation(observation))}
        </Grid>}
      </Grid>
    </Grid>})}
    {assessment && <AssessmentDialog protocolId={protocolId} {...assessment} split={currentScope} pendingRequiredIds={pendingRequiredIds} submission={currentSubmission} files={currentSubmission?.files ?? []} scope={scope} unavailable={loading || isError || assessmentChanged} onClose={() => setAssessment(null)} />}
  </Grid>
}

function AssessmentDialog({ protocolId, submissionId, observations, split, pendingRequiredIds, submission, files, scope, unavailable, onClose }: Assessment & { split: ReturnType<typeof splitAssessmentScope>; pendingRequiredIds: readonly string[]; protocolId: string; submission: CorrectionSubmission | null | undefined; files: SubmissionFile[]; scope: ProtocolFilesScope; unavailable: boolean; onClose: () => void }) {
  const id = useId()
  const individualMutation = useAssessCorrection(protocolId)
  const groupMutation = useAssessCorrectionGroup(protocolId)
  const [selectedOptional, setSelectedOptional] = useState<ReadonlySet<string>>(() => new Set(split.optional))
  const chosenIds = buildAssessmentIds(split, selectedOptional)
  const complete = isAssessmentComplete(pendingRequiredIds, chosenIds)
  const requiredIds = new Set(split.required)
  const busy = individualMutation.isPending || groupMutation.isPending
  const [decision, setDecision] = useState<'ACCEPTED' | 'REJECTED' | ''>('')
  const [detail, setDetail] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState('')
  const sending = useRef(false)
  const isDischarge = submission?.kind === 'DISCHARGE'
  const notice = acceptanceNotice(files)
  async function submit() {
    if (sending.current || busy || unavailable || !complete || chosenIds.length === 0) return
    const message = !decision ? 'Selecciona el resultado de la revisión.' : !detail.trim() ? (decision === 'REJECTED' ? 'Escribe un comentario para rechazar el envío.' : 'Describe el resultado de la revisión.') : file ? validateProtocolFile(file, 'attachment') : null
    if (message || !decision) { setError(message ?? 'Selecciona el resultado.'); return }
    sending.current = true
    setError('')
    try {
      const shared = { submissionId, decision, detail: detail.trim(), file: file ?? undefined }
      if (chosenIds.length >= 2) await groupMutation.mutateAsync({ ...shared, observationIds: chosenIds })
      else await individualMutation.mutateAsync({ ...shared, observationId: chosenIds[0] })
      onClose()
    }
    catch (error) { setError(getProtocolErrorMessage(error)) }
    finally { sending.current = false }
  }
  return <FormDialog title="Evaluar envío" description="Se aplicará una sola decisión, comentario e informe a las observaciones seleccionadas." onClose={onClose} dismissible={!busy} size="lg" footer={<Stack as="div" gap={2} direction="row" className="ex-protocolo-expediente--flex-wrap ex-protocolo-expediente--justify-end"><Button data-slot="button" tone="plain" className="ex-protocolo-expediente__action ex-protocolo-expediente--min-h-11" disabled={busy} onClick={onClose}>Cancelar</Button><Button data-slot="button" type="submit" form={id} className="ex-protocolo-expediente__action ex-protocolo-expediente--h-auto ex-protocolo-expediente--min-h-11 ex-protocolo-expediente--whitespace-normal" loading={busy} loadingText="Guardar revisión" disabled={busy || unavailable || !complete || chosenIds.length === 0}>Guardar revisión</Button></Stack>}>
    <form id={id} noValidate onSubmit={e => { e.preventDefault(); void submit() }}>
      <Grid gap={5} columns={1}>
      {error && <FormAlert>{error}</FormAlert>}
      {unavailable && !busy && <FormAlert>No se puede confirmar que estas observaciones sigan disponibles para evaluar. Revisa el historial actualizado y, si cambió su estado, cierra la ventana y vuelve a seleccionar las observaciones.</FormAlert>}
      <Grid as="section" gap={3} columns={1} className="ex-protocolo-expediente--min-w-0" aria-label="Observaciones que se evaluarán">
        <h4 className="ex-protocolo-expediente__reset ex-protocolo-expediente--font-semibold">Observaciones que se evaluarán</h4>
        <p className="ex-protocolo-expediente__reset">Esta decisión se aplica a todas las observaciones con pedido de este envío ({split.required.length})</p>
        {observations.map(observation => <Stack as="div" gap={3} key={observation.id} className="ex-protocolo-expediente__selection ex-protocolo-expediente--min-h-11 ex-protocolo-expediente--items-start ex-protocolo-expediente--whitespace-pre-wrap ex-protocolo-expediente--bg-muted ex-protocolo-expediente--p-4 ex-protocolo-expediente--overflow-wrap-anywhere">
          <Checkbox label={<span>{observation.committee} · {observation.text}{requiredIds.has(observation.id) ? ' (requerida)' : ' (informativa, opcional)'}</span>} checked={requiredIds.has(observation.id) || selectedOptional.has(observation.id)} disabled={busy || requiredIds.has(observation.id)} onChange={checked => {
            setSelectedOptional(previous => {
              const next = new Set(previous)
              if (checked) next.add(observation.id)
              else next.delete(observation.id)
              return next
            })
          }} />
        </Stack>)}
      </Grid>
      {/* hrl-nativo: Alert informativo impone status; conserva role alert sin regiones anidadas. */}
      <div role="alert" data-slot="alert" className="ex-protocolo-expediente__notice"><span data-slot="alert-description">{isDischarge ? 'Al aceptar el descargo, la observación queda corregida sin aplicar archivos ni datos. Si rechazas, indica el motivo para que el investigador pueda responder.' : 'Al aceptar se promueven los archivos y se aplican los datos del envío; si rechazas, no se aplica nada y el investigador deberá volver a subsanar.'}</span></div>
      {isDischarge && <Grid as="section" gap={2} columns={1} aria-label="Descargo"><h4 className="ex-protocolo-expediente__reset ex-protocolo-expediente--font-semibold">Detalle del descargo</h4><p className="ex-protocolo-expediente__reset ex-protocolo-expediente--whitespace-pre-wrap ex-protocolo-expediente--overflow-wrap-anywhere">{submission.detail}</p></Grid>}
      {!isDischarge && <Grid as="section" gap={3} columns={1} className="ex-protocolo-expediente--min-w-0" aria-label="Archivos del intento">
        <h4 className="ex-protocolo-expediente__reset ex-protocolo-expediente--font-semibold">Archivos del intento</h4>
        <SubmissionFilesReview protocolId={protocolId} scope={scope} files={files} />
        {notice && <div role="alert" data-slot="alert" className="ex-protocolo-expediente__notice"><span data-slot="alert-description">{notice}</span></div>}
      </Grid>}
      {!isDischarge && submission?.dataChanges?.length ? <Grid as="section" gap={3} columns={1} className="ex-protocolo-expediente--min-w-0" aria-label="Datos propuestos"><h4 className="ex-protocolo-expediente__reset ex-protocolo-expediente--font-semibold">Datos propuestos</h4><SubmissionDataChanges submission={submission} /><div role="alert" data-slot="alert" className="ex-protocolo-expediente__notice"><span data-slot="alert-description">Al aceptar, estos datos reemplazarán los vigentes del protocolo.</span></div></Grid> : null}
      <fieldset className="ex-protocolo-expediente__fieldset" disabled={busy}><legend className="ex-protocolo-expediente__reset ex-protocolo-expediente--mb-2 ex-protocolo-expediente--font-semibold">Resultado</legend>
        <Grid gap={3} columns={1}>
        <Stack as="label" gap={3} direction="row" className="ex-protocolo-expediente--min-h-11 ex-protocolo-expediente--items-center">{/* hrl-nativo: el kit no tiene radios; name conserva la navegacion por flechas. */}<input type="radio" name={`${id}-decision`} checked={decision === 'ACCEPTED'} onChange={() => setDecision('ACCEPTED')} />{REJECTION_VOCABULARY.acceptDecision}</Stack>
        <Stack as="label" gap={3} direction="row" className="ex-protocolo-expediente--min-h-11 ex-protocolo-expediente--items-center">{/* hrl-nativo: el kit no tiene radios; name conserva la navegacion por flechas. */}<input type="radio" name={`${id}-decision`} checked={decision === 'REJECTED'} onChange={() => setDecision('REJECTED')} />{REJECTION_VOCABULARY.rejectDecision}</Stack>
        </Grid>
      </fieldset>
      <Grid as="div" gap={2} columns={1}><label htmlFor={`${id}-detail`} className="ex-protocolo-expediente--font-semibold">Comentario de revisión</label>{/* hrl-nativo: el kit no tiene textarea; conserva id, maxLength y required. */}<textarea data-slot="textarea" className="ex-protocolo-expediente__input" id={`${id}-detail`} value={detail} onChange={e => setDetail(e.target.value)} maxLength={2000} rows={4} required disabled={busy} /></Grid>
      <SingleFileSlot slot="attachment" label="Adjuntar informe (opcional)"
        description="JPG, PNG, WebP, PDF, DOCX o TXT, hasta 20 MB."
        value={file ? { kind: 'local', file } : null} uploading={busy}
        onFiles={([next]) => setFile(next)} onRemove={() => setFile(null)} />
      </Grid>
    </form>
  </FormDialog>
}
