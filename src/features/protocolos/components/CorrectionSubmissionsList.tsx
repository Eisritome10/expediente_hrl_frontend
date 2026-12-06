import { FilePreviewButton } from './FilePreviewButton'
import { useId, useRef, useState } from 'react'
import { FileVisual } from '@/components/shared/FileVisual'
import type { ProtocolFilesScope } from '@/api/protocol-files'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'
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
    return <div className="flex min-w-0 flex-wrap items-center gap-2"><Button type="button" variant="ghost" className="h-auto min-h-11 max-w-full justify-start whitespace-normal text-left [overflow-wrap:anywhere]" disabled={downloading !== null} onClick={() => void download(file)}>
      <FileVisual name={file.originalName} />{downloading === file.id ? 'Descargando…' : 'Descargar'}: {file.originalName}
    </Button><FilePreviewButton protocolId={protocolId} scope={scope} file={file} /></div>
  }
  function renderObservation(observation: SubmissionObservation) {
    return <div key={observation.id} className="grid min-w-0 gap-2 border-t border-border pt-3">
      <p className="text-xs font-semibold">{observation.committee} · {attemptLabels[observation.status] ?? 'Estado no disponible'}</p>
      <p className="whitespace-pre-wrap">{observation.text}</p>
      {observation.reviewedAt && <p className="text-xs text-muted-foreground">Revisado el {formatInstant(observation.reviewedAt, 'datetime')}</p>}
      {(observation.reviewedAt || observation.reviewerName) && <p className="text-xs text-muted-foreground">Revisor: {observation.reviewerName || 'Usuario no disponible'}</p>}
      {observation.reviewComment && <p className="whitespace-pre-wrap"><strong>Comentario de revisión: </strong>{observation.reviewComment}</p>}
      {observation.report && fileButton(observation.report)}
    </div>
  }
  return <div className="grid min-w-0 gap-4">
    {loading ? <div role="status" aria-label="Cargando subsanaciones" className="grid gap-3"><Skeleton className="h-20 w-full" /><Skeleton className="h-20 w-full" /></div>
      : isError ? <Alert variant="destructive"><AlertDescription>{error ? getProtocolErrorMessage(error) : 'No se pudo cargar el historial.'}<Button type="button" variant="ghost" className="min-h-11" onClick={onRetry}>Reintentar</Button></AlertDescription></Alert>
      : !visible.length ? <p className="text-sm text-muted-foreground">{emptyMessage}</p>
      : visible.map(({ submission, number }) => {
        const reviewable = reviewableObservations(scope, submission, protocolStatus, roles)
        const others = observationId ? submission.observations.filter(o => o.id !== observationId) : []
        const contingencyNote = submissionContingencyNote(submission)
        return <article key={submission.id} className="grid min-w-0 gap-3 border-l-2 border-border bg-muted p-4 text-sm [overflow-wrap:anywhere]">
      <div className="grid gap-1">
        <h4 className="font-semibold">{submission.kind === 'DISCHARGE' ? 'Descargo' : 'Subsanación'} · Envío {number}</h4>
        <p>{correctionSubmissionOriginLabels[submission.origin]}</p>
        <p>Registrado por: {submission.submittedBy?.fullName?.trim() || 'Remitente no disponible'}</p>
        <time dateTime={submission.createdAt} className="font-mono text-xs">{formatInstant(submission.createdAt, 'datetime')}</time>
        <p>Incluye {submission.observations.length} {submission.observations.length === 1 ? 'observación' : 'observaciones'}</p>
      </div>
      <p className="whitespace-pre-wrap">{submission.detail}</p>
      {submission.kind !== 'DISCHARGE' && contingencyNote && <p className="text-xs text-muted-foreground">{contingencyNote}</p>}
      {submission.kind === 'DISCHARGE' ? null : submission.files.length === 0
        ? (submission.dataChanges?.length ? null : <p className="text-muted-foreground">Sin archivos ni datos propuestos</p>)
        : <SubmissionFilesReview protocolId={protocolId} scope={scope} files={submission.files} />}
      {submission.kind !== 'DISCHARGE' && <SubmissionDataChanges submission={submission} />}
      {submission.observations.some(observation => observation.status === 'REJECTED') && <p className="text-xs text-muted-foreground">{REJECTION_VOCABULARY.notApplied}</p>}
      {reviewable.length >= 1 && <Button type="button" variant="outline" className="h-auto min-h-11 max-w-full justify-self-start whitespace-normal" onClick={() => setAssessment({ submissionId: submission.id, observations: reviewable })}>Evaluar envío</Button>}
      <div className="grid min-w-0 gap-3">
        {submission.observations.filter(o => !observationId || o.id === observationId).map(observation => renderObservation(observation))}
        {others.length > 0 && <section className="grid min-w-0 gap-3" aria-label="También incluye">
          <h5 className="font-semibold">También incluye</h5>
          {others.map(observation => renderObservation(observation))}
        </section>}
      </div>
    </article>})}
    {assessment && <AssessmentDialog protocolId={protocolId} {...assessment} split={currentScope} pendingRequiredIds={pendingRequiredIds} submission={currentSubmission} files={currentSubmission?.files ?? []} scope={scope} unavailable={loading || isError || assessmentChanged} onClose={() => setAssessment(null)} />}
  </div>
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
  return <FormDialog title="Evaluar envío" description="Se aplicará una sola decisión, comentario e informe a las observaciones seleccionadas." onClose={onClose} dismissible={!busy} size="lg" footer={<div className="flex flex-wrap justify-end gap-2"><Button variant="ghost" className="min-h-11" disabled={busy} onClick={onClose}>Cancelar</Button><Button type="submit" form={id} className="h-auto min-h-11 whitespace-normal" loading={busy} disabled={busy || unavailable || !complete || chosenIds.length === 0}>Guardar revisión</Button></div>}>
    <form id={id} noValidate className="grid gap-5" onSubmit={e => { e.preventDefault(); void submit() }}>
      {error && <FormAlert>{error}</FormAlert>}
      {unavailable && !busy && <FormAlert>No se puede confirmar que estas observaciones sigan disponibles para evaluar. Revisa el historial actualizado y, si cambió su estado, cierra la ventana y vuelve a seleccionar las observaciones.</FormAlert>}
      <section className="grid min-w-0 gap-3" aria-label="Observaciones que se evaluarán">
        <h4 className="font-semibold">Observaciones que se evaluarán</h4>
        <p>Esta decisión se aplica a todas las observaciones con pedido de este envío ({split.required.length})</p>
        {observations.map(observation => <label key={observation.id} className="flex min-h-11 items-start gap-3 whitespace-pre-wrap bg-muted p-4 [overflow-wrap:anywhere]">
          <input type="checkbox" className="mt-1" checked={requiredIds.has(observation.id) || selectedOptional.has(observation.id)} disabled={busy || requiredIds.has(observation.id)} onChange={event => {
            const checked = event.target.checked
            setSelectedOptional(previous => {
              const next = new Set(previous)
              if (checked) next.add(observation.id)
              else next.delete(observation.id)
              return next
            })
          }} />
          <span>{observation.committee} · {observation.text}{requiredIds.has(observation.id) ? ' (requerida)' : ' (informativa, opcional)'}</span>
        </label>)}
      </section>
      <Alert className="bg-info-soft text-info-foreground"><AlertDescription>{isDischarge ? 'Al aceptar el descargo, la observación queda corregida sin aplicar archivos ni datos. Si rechazas, indica el motivo para que el investigador pueda responder.' : 'Al aceptar se promueven los archivos y se aplican los datos del envío; si rechazas, no se aplica nada y el investigador deberá volver a subsanar.'}</AlertDescription></Alert>
      {isDischarge && <section className="grid gap-2" aria-label="Descargo"><h4 className="font-semibold">Detalle del descargo</h4><p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{submission.detail}</p></section>}
      {!isDischarge && <section className="grid min-w-0 gap-3" aria-label="Archivos del intento">
        <h4 className="font-semibold">Archivos del intento</h4>
        <SubmissionFilesReview protocolId={protocolId} scope={scope} files={files} />
        {notice && <Alert className="bg-info-soft text-info-foreground"><AlertDescription>{notice}</AlertDescription></Alert>}
      </section>}
      {!isDischarge && submission?.dataChanges?.length ? <section className="grid min-w-0 gap-3" aria-label="Datos propuestos"><h4 className="font-semibold">Datos propuestos</h4><SubmissionDataChanges submission={submission} /><Alert className="bg-info-soft text-info-foreground"><AlertDescription>Al aceptar, estos datos reemplazarán los vigentes del protocolo.</AlertDescription></Alert></section> : null}
      <fieldset className="grid gap-3" disabled={busy}><legend className="mb-2 font-semibold">Resultado</legend>
        <label className="flex min-h-11 items-center gap-3"><input type="radio" name={`${id}-decision`} checked={decision === 'ACCEPTED'} onChange={() => setDecision('ACCEPTED')} />{REJECTION_VOCABULARY.acceptDecision}</label>
        <label className="flex min-h-11 items-center gap-3"><input type="radio" name={`${id}-decision`} checked={decision === 'REJECTED'} onChange={() => setDecision('REJECTED')} />{REJECTION_VOCABULARY.rejectDecision}</label>
      </fieldset>
      <div className="grid gap-2"><label htmlFor={`${id}-detail`} className="font-semibold">Comentario de revisión</label><Textarea id={`${id}-detail`} value={detail} onChange={e => setDetail(e.target.value)} maxLength={2000} rows={4} required disabled={busy} /></div>
      <SingleFileSlot slot="attachment" label="Adjuntar informe (opcional)"
        description="JPG, PNG, WebP, PDF, DOCX o TXT, hasta 20 MB."
        value={file ? { kind: 'local', file } : null} uploading={busy}
        onFiles={([next]) => setFile(next)} onRemove={() => setFile(null)} />
    </form>
  </FormDialog>
}
