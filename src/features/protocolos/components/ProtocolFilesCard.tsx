import { FilePreviewButton } from './FilePreviewButton'
import { FileVisual } from '@/components/shared/FileVisual'
import { useState } from 'react'
import type { ProtocolFilesScope } from '@/api/protocol-files'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ProtocolHistoryCard } from '@/features/protocolos/components/ProtocolHistoryCard'
import { ProtocolFileInput } from '@/features/protocolos/components/ProtocolFileInput'
import { canUploadReviewReport, groupProtocolFiles, matchProtocolAttachments, validateProtocolFile } from '@/features/protocolos/components/protocol-file-rules'
import { getProtocolErrorMessage } from '@/features/protocolos/components/protocol-error-messages'
import { useProtocolFiles, useProtocolSubmissions, useUploadProtocolFile, useUploadAttachmentFile, useUploadReviewReport } from '@/features/protocolos/hooks/useProtocolFiles'
import { useAuth } from '@/hooks/useAuth'
import { useProtocolFileDownload } from '@/features/protocolos/hooks/useProtocolFileDownload'
import { reviewReportAction } from '@/features/protocolos/components/protocol-correction-submissions'
import { notify } from '@/lib/notify'
import type { ProtocolFile, ProtocolReview, ProtocolStatus, ResearcherProtocolReview } from '@/types/entities'

export interface ProtocolFilesCardProps {
  protocolId: string
  scope: ProtocolFilesScope
  attachedDocuments: string[]
  status: ProtocolStatus
  canUpload: boolean
  reviews?: ProtocolReview[] | ResearcherProtocolReview[]
}

function FileUpload({ label, disabled, onUpload, buttonLabel = 'Guardar archivo', slot = 'attachment' }: { slot?: 'protocol' | 'attachment'; label: string; disabled: boolean; onUpload: (file: File) => Promise<unknown>; buttonLabel?: string }) {
  const [file, setFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  return <div className="space-y-2">
    <ProtocolFileInput slot={slot} label={label} value={file} onChange={setFile} disabled={disabled} uploading={saving} />
    <Button type="button" disabled={disabled || saving || !file} aria-label={`Guardar archivo: ${label}`} onClick={async () => {
      if (!file) return
      const error = validateProtocolFile(file, slot)
      if (error) { notify.error(error); return }
      setSaving(true)
      try {
        await onUpload(file)
        setFile(null)
      } catch {
        // La mutación muestra el error una sola vez y conserva la selección para reintentar.
      } finally {
        setSaving(false)
      }
    }}>{saving ? 'Guardando…' : buttonLabel}</Button>
  </div>
}

export function ProtocolFilesCard({ protocolId, scope, attachedDocuments, status, canUpload, reviews = [] }: ProtocolFilesCardProps) {
  const filesQuery = useProtocolFiles(protocolId, scope)
  const submissionsQuery = useProtocolSubmissions(protocolId, scope)
  const protocolUpload = useUploadProtocolFile(protocolId)
  const attachmentUpload = useUploadAttachmentFile(protocolId)
  const reportUpload = useUploadReviewReport(protocolId)
  const { user } = useAuth()
  const { download, downloading } = useProtocolFileDownload(protocolId, scope)
  const uploading = protocolUpload.isPending || attachmentUpload.isPending || reportUpload.isPending
  const editable = canUpload && scope === 'staff' && status !== 'FINALIZED'
  const { current, previous } = groupProtocolFiles(filesQuery.data ?? [])
  const attachments = matchProtocolAttachments(attachedDocuments, current)
  const protocol = current.find((file) => file.kind === 'PROTOCOL')
  const reports = current.filter((file) => file.kind === 'REVIEW_REPORT')
  const displayedIds = new Set([protocol, ...attachments.map((item) => item.file), ...reports].filter((file) => file !== undefined).map((file) => file.id))
  const otherCurrent = current.filter((file) => !displayedIds.has(file.id))

  function fileRow(file: ProtocolFile) {
    return <div key={file.id} className="flex flex-wrap items-center gap-3 bg-muted p-3">
      <FileVisual name={file.originalName} />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="break-all text-sm font-medium">{file.originalName}</p>
        <p className="text-xs text-muted-foreground">{file.documentName && `${file.documentName} · `}{file.committee && `${file.committee} · `}{new Date(file.createdAt).toLocaleString('es-PE')} · {(file.sizeBytes / 1024 / 1024).toFixed(2)} MB</p>
      </div>
      <FilePreviewButton protocolId={protocolId} scope={scope} file={file} />
      <Button type="button" variant="ghost" disabled={downloading !== null} aria-label={`Descargar ${file.originalName}, ${file.createdAt}`} onClick={() => void download(file)}>{downloading === file.id ? 'Descargando…' : 'Descargar'}</Button>
    </div>
  }

  return <ProtocolHistoryCard title="Archivos del protocolo">
    {filesQuery.isPending ? <div role="status" aria-label="Cargando archivos" className="space-y-3"><Skeleton className="h-16 w-full" /><Skeleton className="h-16 w-full" /></div>
      : filesQuery.isError ? <Alert variant="destructive"><AlertDescription>{getProtocolErrorMessage(filesQuery.error)}<Button type="button" variant="ghost" onClick={() => void filesQuery.refetch()}>Reintentar archivos</Button></AlertDescription></Alert>
        : <div className="space-y-6">
          {!filesQuery.data?.length && <p className="text-sm text-muted-foreground">Todavía no hay archivos registrados.</p>}
          <section className="space-y-3" aria-label="Protocolo vigente">
            <h3 className="font-semibold">Protocolo vigente</h3>
            {protocol ? fileRow(protocol) : <p className="text-sm text-muted-foreground">Sin archivo del protocolo.</p>}
            {editable && <FileUpload slot="protocol" label={protocol ? 'Reemplazar protocolo' : 'Adjuntar protocolo'} disabled={uploading} onUpload={(file) => protocolUpload.mutateAsync(file)} />}
          </section>
          <section className="space-y-3" aria-label="Documentos adjuntos">
            <h3 className="font-semibold">Documentos adjuntos</h3>
            {!attachments.length && <p className="text-sm text-muted-foreground">Sin documentos adjuntos declarados.</p>}
            {attachments.map(({ documentName, file }) => <div key={documentName} className="space-y-2">
              <h4 className="text-sm font-medium">{documentName}</h4>
              {file ? fileRow(file) : <p className="text-sm text-muted-foreground">Sin archivo</p>}
              {editable && <FileUpload label={`${file ? 'Reemplazar' : 'Adjuntar'}: ${documentName}`} disabled={uploading} onUpload={(selected) => attachmentUpload.mutateAsync({ documentName, file: selected })} />}
            </div>)}
          </section>
          <section className="space-y-3" aria-label="Informes de observación">
            <h3 className="font-semibold">Informes de observación</h3>
            {!reports.length && <p className="text-sm text-muted-foreground">Sin informes adjuntos.</p>}
            {reports.map(fileRow)}
            {scope === 'staff' && submissionsQuery.isPending && <div role="status" aria-label="Consultando permisos de informes"><Skeleton className="h-8 w-full" /></div>}
            {scope === 'staff' && submissionsQuery.isError && <Alert variant="destructive"><AlertDescription>No se pudo comprobar si los dictámenes recibieron subsanaciones. {getProtocolErrorMessage(submissionsQuery.error)}<Button type="button" variant="ghost" onClick={() => void submissionsQuery.refetch()}>Reintentar subsanaciones</Button></AlertDescription></Alert>}
            {submissionsQuery.isSuccess && reviews.filter((review) => canUploadReviewReport(scope, status, user, review, submissionsQuery.data)).map((review) => <FileUpload key={review.id} label={`${reviewReportAction(current, review.id)} · ${review.committee}, dictamen del ${new Date(review.createdAt).toLocaleString('es-PE')}`} buttonLabel={reviewReportAction(current, review.id)} disabled={uploading} onUpload={(file) => reportUpload.mutateAsync({ reviewId: review.id, file })} />)}
          </section>
          {otherCurrent.length > 0 && <section className="space-y-3" aria-label="Subsanaciones y otros archivos vigentes"><h3 className="font-semibold">Subsanaciones y otros archivos vigentes</h3>{otherCurrent.map(fileRow)}</section>}
          <section className="space-y-3" aria-label="Versiones anteriores">
            <h3 className="font-semibold">Versiones anteriores</h3>
            {previous.length ? previous.map(fileRow) : <p className="text-sm text-muted-foreground">Sin versiones anteriores.</p>}
          </section>
        </div>}
  </ProtocolHistoryCard>
}
