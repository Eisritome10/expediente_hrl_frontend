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
import { getProtocolErrorMessage } from './protocol-error-messages'
import { canReviewCorrectionSubmission, correctionSubmissionOriginLabels, reviewableObservations, sortCorrectionSubmissions } from './protocol-correction-submissions'
import { submissionContingencyNote } from './correction-submission-files'
import { acceptanceNotice } from './document-version-history'
import { SubmissionFilesReview } from './SubmissionFilesReview'
import { SubmissionDataChanges } from './SubmissionDataChanges'
import { attemptLabels } from './observation-status'
import { ProtocolFileInput } from './ProtocolFileInput'
import { validateProtocolFile } from './protocol-file-rules'
import { useProtocolFileDownload } from '../hooks/useProtocolFileDownload'
import { useAssessCorrection, useAssessCorrectionGroup } from '../hooks/useProtocolFiles'
import type { CorrectionSubmission, ProtocolFile, ProtocolStatus, SubmissionFile, SubmissionObservation } from '@/types/entities'

type Assessment = { submissionId: string; observations: SubmissionObservation[]; group: boolean }

export function CorrectionSubmissionsList({ protocolId, scope, submissions = [], loading, isError, error, onRetry, observationId, protocolStatus, emptyMessage = 'Aún no hay subsanaciones registradas.' }: {
  protocolId: string
  scope: ProtocolFilesScope
  submissions?: readonly CorrectionSubmission[]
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
  const assessmentChanged = assessment !== null && (assessment.group
    ? currentReviewable.length !== assessment.observations.length || assessment.observations.some(o => !currentReviewable.some(current => current.id === o.id))
    : !currentReviewable.some(o => o.id === assessment.observations[0].id))
  function fileButton(file: ProtocolFile) {
    return <div className="flex min-w-0 flex-wrap items-center gap-2"><Button type="button" variant="ghost" className="h-auto min-h-11 max-w-full justify-start whitespace-normal text-left [overflow-wrap:anywhere]" disabled={downloading !== null} onClick={() => void download(file)}>
      <FileVisual name={file.originalName} />{downloading === file.id ? 'Descargando…' : 'Descargar'}: {file.originalName}
    </Button><FilePreviewButton protocolId={protocolId} scope={scope} file={file} /></div>
  }
  function renderObservation(observation: SubmissionObservation, submissionId: string) {
    return <div key={observation.id} className="grid min-w-0 gap-2 border-t border-border pt-3">
      <p className="text-xs font-semibold">{observation.committee} · {attemptLabels[observation.status] ?? 'Estado no disponible'}</p>
      <p className="whitespace-pre-wrap">{observation.text}</p>
      {observation.reviewedAt && <p className="text-xs text-muted-foreground">Revisado el {new Date(observation.reviewedAt).toLocaleString('es-PE')}</p>}
      {(observation.reviewedAt || observation.reviewerName) && <p className="text-xs text-muted-foreground">Revisor: {observation.reviewerName || 'Usuario no disponible'}</p>}
      {observation.reviewComment && <p className="whitespace-pre-wrap"><strong>Comentario de revisión: </strong>{observation.reviewComment}</p>}
      {observation.report && fileButton(observation.report)}
      {canReviewCorrectionSubmission(scope, observation, protocolStatus, roles) && <Button type="button" variant="outline" className="h-auto min-h-11 max-w-full justify-self-start whitespace-normal" onClick={() => setAssessment({ submissionId, observations: [observation], group: false })}>Revisar subsanación</Button>}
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
        <h4 className="font-semibold">Envío {number}</h4>
        <p>{correctionSubmissionOriginLabels[submission.origin]}</p>
        <p>Registrado por: {submission.submittedBy?.fullName?.trim() || 'Remitente no disponible'}</p>
        <time dateTime={submission.createdAt} className="font-mono text-xs">{new Date(submission.createdAt).toLocaleString('es-PE')}</time>
        <p>Incluye {submission.observations.length} {submission.observations.length === 1 ? 'observación' : 'observaciones'}</p>
      </div>
      <p className="whitespace-pre-wrap">{submission.detail}</p>
      {contingencyNote && <p className="text-xs text-muted-foreground">{contingencyNote}</p>}
      {submission.files.length === 0
        ? (submission.dataChanges?.length ? null : <p className="text-muted-foreground">Sin archivos ni datos propuestos</p>)
        : <SubmissionFilesReview protocolId={protocolId} scope={scope} files={submission.files} />}
      <SubmissionDataChanges submission={submission} />
      {reviewable.length >= 2 && <Button type="button" variant="outline" className="h-auto min-h-11 max-w-full justify-self-start whitespace-normal" onClick={() => setAssessment({ submissionId: submission.id, observations: reviewable, group: true })}>Evaluar grupo ({reviewable.length})</Button>}
      <div className="grid min-w-0 gap-3">
        {submission.observations.filter(o => !observationId || o.id === observationId).map(observation => renderObservation(observation, submission.id))}
        {others.length > 0 && <section className="grid min-w-0 gap-3" aria-label="También incluye">
          <h5 className="font-semibold">También incluye</h5>
          {others.map(observation => renderObservation(observation, submission.id))}
        </section>}
      </div>
    </article>})}
    {assessment && <AssessmentDialog protocolId={protocolId} {...assessment} submission={currentSubmission} files={currentSubmission?.files ?? []} scope={scope} unavailable={loading || isError || assessmentChanged} onClose={() => setAssessment(null)} />}
  </div>
}

function AssessmentDialog({ protocolId, submissionId, observations, group, submission, files, scope, unavailable, onClose }: Assessment & { protocolId: string; submission: CorrectionSubmission | null | undefined; files: SubmissionFile[]; scope: ProtocolFilesScope; unavailable: boolean; onClose: () => void }) {
  const id = useId()
  const individualMutation = useAssessCorrection(protocolId)
  const groupMutation = useAssessCorrectionGroup(protocolId)
  const mutation = group ? groupMutation : individualMutation
  const [decision, setDecision] = useState<'ACCEPTED' | 'REJECTED' | ''>('')
  const [detail, setDetail] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState('')
  const sending = useRef(false)
  const notice = acceptanceNotice(files)
  async function submit() {
    if (sending.current || mutation.isPending || unavailable) return
    const message = !decision ? 'Selecciona el resultado de la revisión.' : !detail.trim() ? 'Describe el resultado de la revisión.' : file ? validateProtocolFile(file, 'attachment') : null
    if (message || !decision) { setError(message ?? 'Selecciona el resultado.'); return }
    sending.current = true
    setError('')
    try {
      const shared = { submissionId, decision, detail: detail.trim(), file: file ?? undefined }
      if (group) await groupMutation.mutateAsync({ ...shared, observationIds: observations.map(o => o.id) })
      else await individualMutation.mutateAsync({ ...shared, observationId: observations[0].id })
      onClose()
    }
    catch (error) { setError(getProtocolErrorMessage(error)) }
    finally { sending.current = false }
  }
  return <FormDialog title={group ? `Evaluar grupo (${observations.length})` : 'Revisar subsanación'} description={group ? 'Se aplicará una sola decisión, comentario e informe a todas las observaciones listadas.' : 'Acepta la corrección o indica qué debe corregirse. La decisión quedará en el historial.'} onClose={onClose} dismissible={!mutation.isPending} size="lg" footer={<div className="flex flex-wrap justify-end gap-2"><Button variant="ghost" className="min-h-11" disabled={mutation.isPending} onClick={onClose}>Cancelar</Button><Button type="submit" form={id} className="h-auto min-h-11 whitespace-normal" loading={mutation.isPending} disabled={mutation.isPending || unavailable}>Guardar revisión</Button></div>}>
    <form id={id} className="grid gap-5" onSubmit={e => { e.preventDefault(); void submit() }}>
      {error && <FormAlert>{error}</FormAlert>}
      {unavailable && !mutation.isPending && <FormAlert>No se puede confirmar que estas observaciones sigan disponibles para evaluar. Revisa el historial actualizado y, si cambió su estado, cierra la ventana y vuelve a seleccionar las observaciones.</FormAlert>}
      <section className="grid min-w-0 gap-3" aria-label="Observaciones que se evaluarán">
        <h4 className="font-semibold">{group ? 'Observaciones que se evaluarán' : 'Observación que se evaluará'}</h4>
        {observations.map(observation => <p key={observation.id} className="whitespace-pre-wrap bg-muted p-4 [overflow-wrap:anywhere]">{observation.committee} · {observation.text}</p>)}
      </section>
      <section className="grid min-w-0 gap-3" aria-label="Archivos del intento">
        <h4 className="font-semibold">Archivos del intento</h4>
        <SubmissionFilesReview protocolId={protocolId} scope={scope} files={files} />
        {notice && <Alert className="bg-info-soft text-info-foreground"><AlertDescription>{notice}</AlertDescription></Alert>}
      </section>
      {submission?.dataChanges?.length ? <section className="grid min-w-0 gap-3" aria-label="Datos propuestos"><h4 className="font-semibold">Datos propuestos</h4><SubmissionDataChanges submission={submission} /><Alert className="bg-info-soft text-info-foreground"><AlertDescription>Al aceptar, estos datos reemplazarán los vigentes del protocolo.</AlertDescription></Alert></section> : null}
      <fieldset className="grid gap-3" disabled={mutation.isPending}><legend className="mb-2 font-semibold">Resultado</legend>
        <label className="flex min-h-11 items-center gap-3"><input type="radio" name={`${id}-decision`} checked={decision === 'ACCEPTED'} onChange={() => setDecision('ACCEPTED')} />Aceptar: marcar como Corregido</label>
        <label className="flex min-h-11 items-center gap-3"><input type="radio" name={`${id}-decision`} checked={decision === 'REJECTED'} onChange={() => setDecision('REJECTED')} />Solicitar otra corrección</label>
      </fieldset>
      <div className="grid gap-2"><label htmlFor={`${id}-detail`} className="font-semibold">Comentario de revisión</label><Textarea id={`${id}-detail`} value={detail} onChange={e => setDetail(e.target.value)} maxLength={2000} rows={4} required disabled={mutation.isPending} /></div>
      <ProtocolFileInput label="Adjuntar informe (opcional)" value={file} onChange={setFile} uploading={mutation.isPending} />
    </form>
  </FormDialog>
}
