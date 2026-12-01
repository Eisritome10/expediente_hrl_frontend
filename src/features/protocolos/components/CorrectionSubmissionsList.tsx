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
import { sortCorrectionSubmissions } from './protocol-correction-submissions'
import { attemptLabels } from './observation-status'
import { ProtocolFileInput } from './ProtocolFileInput'
import { validateProtocolFile } from './protocol-file-rules'
import { useProtocolFileDownload } from '../hooks/useProtocolFileDownload'
import { useAssessCorrection } from '../hooks/useProtocolFiles'
import type { CorrectionSubmission, ProtocolFile, ProtocolStatus, SubmissionObservation } from '@/types/entities'

export function CorrectionSubmissionsList({ protocolId, scope, submissions = [], loading, isError, error, onRetry, observationId, protocolStatus, emptyMessage = 'El investigador aún no ha enviado subsanaciones.' }: {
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
  const [assessment, setAssessment] = useState<{ submissionId: string; observation: SubmissionObservation } | null>(null)
  const roles = user ? [user.role, ...(user.roles ?? [])] : []
  function fileButton(file: ProtocolFile) {
    return <div className="flex min-w-0 flex-wrap items-center gap-2"><Button type="button" variant="ghost" className="h-auto min-h-11 max-w-full justify-start whitespace-normal text-left [overflow-wrap:anywhere]" disabled={downloading !== null} onClick={() => void download(file)}>
      <FileVisual name={file.originalName} />{downloading === file.id ? 'Descargando…' : 'Descargar'}: {file.originalName}
    </Button><FilePreviewButton protocolId={protocolId} scope={scope} file={file} /></div>
  }
  if (loading) return <div role="status" aria-label="Cargando subsanaciones" className="grid gap-3"><Skeleton className="h-20 w-full" /><Skeleton className="h-20 w-full" /></div>
  if (isError) return <Alert variant="destructive"><AlertDescription>{error ? getProtocolErrorMessage(error) : 'No se pudo cargar el historial.'}<Button type="button" variant="ghost" onClick={onRetry}>Reintentar</Button></AlertDescription></Alert>
  if (!submissions.length) return <p className="text-sm text-muted-foreground">{emptyMessage}</p>
  return <div className="grid min-w-0 gap-4">
    {sortCorrectionSubmissions(submissions).map((submission, index) => <article key={submission.id} className="grid min-w-0 gap-3 border-l-2 border-border bg-muted p-4 text-sm [overflow-wrap:anywhere]">
      <div className="grid gap-1">
        <h4 className="font-semibold">Envío {submissions.length - index} · {submission.submittedBy?.fullName ?? 'Remitente no disponible'}</h4>
        <time dateTime={submission.createdAt} className="font-mono text-xs">{new Date(submission.createdAt).toLocaleString('es-PE')}</time>
      </div>
      <p className="whitespace-pre-wrap">{submission.detail}</p>
      {fileButton(submission.file)}
      <div className="grid min-w-0 gap-3">
        {submission.observations.filter(o => !observationId || o.id === observationId).map((observation) => <div key={observation.id} className="grid gap-2 border-t border-border pt-3">
          <p className="text-xs font-semibold">{observation.committee} · {attemptLabels[observation.status] ?? 'Estado no disponible'}</p>
          {!observationId && <p className="whitespace-pre-wrap">{observation.text}</p>}
          {observation.reviewedAt && <p className="text-xs text-muted-foreground">Revisado el {new Date(observation.reviewedAt).toLocaleString('es-PE')}{observation.reviewerName ? ` · ${observation.reviewerName}` : ''}</p>}
          {observation.reviewComment && <p className="whitespace-pre-wrap"><strong>Informe de revisión: </strong>{observation.reviewComment}</p>}
          {observation.report && fileButton(observation.report)}
          {scope === 'staff' && observation.status === 'IN_REVIEW' && !observation.resolvedAt && protocolStatus === `${observation.committee}_OBSERVED` && (roles.includes('SUPERADMIN') || roles.includes(observation.committee)) && <Button type="button" variant="outline" className="min-h-11 justify-self-start" onClick={() => setAssessment({ submissionId: submission.id, observation })}>Revisar subsanación</Button>}
        </div>)}
      </div>
    </article>)}
    {assessment && <AssessmentDialog protocolId={protocolId} {...assessment} onClose={() => setAssessment(null)} />}
  </div>
}

function AssessmentDialog({ protocolId, submissionId, observation, onClose }: { protocolId: string; submissionId: string; observation: SubmissionObservation; onClose: () => void }) {
  const id = useId()
  const mutation = useAssessCorrection(protocolId)
  const [decision, setDecision] = useState<'ACCEPTED' | 'REJECTED' | ''>('')
  const [detail, setDetail] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState('')
  const sending = useRef(false)
  async function submit() {
    if (sending.current) return
    const message = !decision ? 'Selecciona el resultado de la revisión.' : !detail.trim() ? 'Describe el resultado de la revisión.' : file ? validateProtocolFile(file) : null
    if (message || !decision) { setError(message ?? 'Selecciona el resultado.'); return }
    sending.current = true
    setError('')
    try { await mutation.mutateAsync({ submissionId, observationId: observation.id, decision, detail: detail.trim(), file: file ?? undefined }); onClose() }
    catch { /* La mutación conserva el formulario y muestra el error. */ }
    finally { sending.current = false }
  }
  return <FormDialog title="Revisar subsanación" description="Acepta la corrección o indica qué debe corregir el investigador. La decisión quedará en el historial." onClose={onClose} dismissible={!mutation.isPending} size="lg" footer={<div className="flex justify-end gap-2"><Button variant="ghost" disabled={mutation.isPending} onClick={onClose}>Cancelar</Button><Button type="submit" form={id} loading={mutation.isPending} disabled={mutation.isPending}>Guardar revisión</Button></div>}>
    <form id={id} className="grid gap-5" onSubmit={e => { e.preventDefault(); void submit() }}>
      {error && <FormAlert>{error}</FormAlert>}
      <p className="whitespace-pre-wrap bg-muted p-4">{observation.committee} · {observation.text}</p>
      <fieldset className="grid gap-3" disabled={mutation.isPending}><legend className="mb-2 font-semibold">Resultado</legend>
        <label className="flex min-h-11 items-center gap-3"><input type="radio" name={`${id}-decision`} checked={decision === 'ACCEPTED'} onChange={() => setDecision('ACCEPTED')} />Aceptar: marcar como Corregido</label>
        <label className="flex min-h-11 items-center gap-3"><input type="radio" name={`${id}-decision`} checked={decision === 'REJECTED'} onChange={() => setDecision('REJECTED')} />Solicitar otra corrección</label>
      </fieldset>
      <div className="grid gap-2"><label htmlFor={`${id}-detail`} className="font-semibold">Informe de revisión</label><Textarea id={`${id}-detail`} value={detail} onChange={e => setDetail(e.target.value)} maxLength={2000} rows={4} required disabled={mutation.isPending} /></div>
      <ProtocolFileInput label="Adjuntar informe (opcional)" value={file} onChange={setFile} uploading={mutation.isPending} />
    </form>
  </FormDialog>
}
