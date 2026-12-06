import { useState } from 'react'
import type { ProtocolFilesScope } from '@/api/protocol-files'
import { FileVisual } from '@/components/shared/FileVisual'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { FileDropZone } from '@/features/protocolos/components/FileDropZone'
import { SingleFileSlot } from '@/features/protocolos/components/SingleFileSlot'
import { DocumentVersionHistory } from '@/features/protocolos/components/DocumentVersionHistory'
import { documentNameUpperCase } from '@/features/protocolos/components/document-name'
import { groupVersionsByDocument, hasHistory } from '@/features/protocolos/components/document-version-history'
import { reviewReportTitle } from '@/features/protocolos/components/protocol-review-labels'
import { ProtocolFileRow } from '@/features/protocolos/components/ProtocolFileRow'
import { ProtocolFileTile } from '@/features/protocolos/components/ProtocolFileTile'
import { ProtocolHistoryCard } from '@/features/protocolos/components/ProtocolHistoryCard'
import { formatFileSize, groupProtocolFiles, isDuplicateDocumentName, isVigenteFile, matchProtocolAttachments, splitFileName, validateFileBaseName } from '@/features/protocolos/components/protocol-file-rules'
import { getProtocolErrorMessage } from '@/features/protocolos/components/protocol-error-messages'
import { useAddAttachmentFile, useProtocolFiles, useUploadProtocolFile } from '@/features/protocolos/hooks/useProtocolFiles'
import type { ProtocolFile, ProtocolStatus } from '@/types/entities'

export interface ProtocolFilesCardProps {
  protocolId: string
  scope: ProtocolFilesScope
  attachedDocuments: string[]
  status: ProtocolStatus
  canUpload: boolean
}

const DUPLICATE_DOCUMENT_MESSAGE = 'Ya existe un documento con ese nombre.'
const ATTACHMENT_UPLOAD_ERROR_MESSAGE = 'No se pudo subir este archivo.'

interface AttachmentDraft {
  id: string
  file: File
  base: string
  error: string | null
}

function protocolFileTitle(file: ProtocolFile): string | undefined {
  if (file.kind === 'PROTOCOL') return 'Protocolo'
  if (file.kind === 'REVIEW_REPORT') return reviewReportTitle(file)
  return file.documentName ? documentNameUpperCase(file.documentName) : undefined
}

function EmptyAttachmentSlot({ documentName, disabled, onUpload }: {
  documentName: string
  disabled: boolean
  onUpload: (file: File) => Promise<unknown>
}) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  return <div className="grid min-w-0 gap-2 bg-muted p-3 sm:p-4">
    <span className="break-words text-sm font-medium">{documentName}</span>
    <span className="text-sm text-muted-foreground">Sin archivo</span>
    <FileDropZone
      slot="attachment"
      multiple={false}
      remainingSlots={1}
      label={`Adjuntar archivo: ${documentName}`}
      description="Selecciona un único archivo para este documento"
      disabled={disabled || saving}
      onFiles={(files) => {
        const [file] = files
        if (!file) return
        setSaving(true)
        setError(null)
        void onUpload(file)
          .catch(() => setError(ATTACHMENT_UPLOAD_ERROR_MESSAGE))
          .finally(() => setSaving(false))
      }}
    />
    {saving && <p className="text-xs text-muted-foreground">Guardando…</p>}
    {error && <p role="alert" className="text-xs text-danger-foreground">{error}</p>}
  </div>
}

export function ProtocolFilesCard({ protocolId, scope, attachedDocuments, status, canUpload }: ProtocolFilesCardProps) {
  const filesQuery = useProtocolFiles(protocolId, scope)
  const protocolUpload = useUploadProtocolFile(protocolId)
  const attachmentUpload = useAddAttachmentFile(protocolId)
  const [pendingProtocol, setPendingProtocol] = useState<File | null>(null)
  const [queue, setQueue] = useState<AttachmentDraft[]>([])
  const [savingAttachments, setSavingAttachments] = useState(false)
  const editable = canUpload && scope === 'staff' && status !== 'FINALIZED'
  const { previous } = groupProtocolFiles(filesQuery.data ?? [])
  const current = (filesQuery.data ?? []).filter(isVigenteFile)
  const historyGroups = groupVersionsByDocument(filesQuery.data ?? [], scope).filter(hasHistory)
  const legacyPrevious = previous.filter((file) => !((file.kind === 'PROTOCOL' || file.kind === 'ATTACHMENT') && file.documentId))
  const attachments = matchProtocolAttachments(attachedDocuments, current)
  const protocol = current.find((file) => file.kind === 'PROTOCOL')
  const reports = current.filter((file) => file.kind === 'REVIEW_REPORT')
  const displayedIds = new Set([protocol, ...attachments.map((item) => item.file), ...reports].filter((file) => file !== undefined).map((file) => file.id))
  const otherCurrent = current.filter((file) => !displayedIds.has(file.id))
  const attachmentBusy = savingAttachments || attachmentUpload.isPending
  const remainingAttachmentSlots = Math.max(0, 10 - attachedDocuments.length - queue.length)

  function attachmentValidationError(item: AttachmentDraft): string | null {
    const baseError = validateFileBaseName(item.base)
    if (baseError) return baseError
    const otherNames = [
      ...attachments.map((attachment) => attachment.documentName),
      ...queue.filter((other) => other.id !== item.id).map((other) => other.base),
    ]
    return isDuplicateDocumentName(item.base, otherNames) ? DUPLICATE_DOCUMENT_MESSAGE : null
  }

  const hasAttachmentErrors = queue.some((item) => attachmentValidationError(item) !== null)

  function addAttachmentFiles(files: File[]) {
    setQueue((currentQueue) => [
      ...currentQueue,
      ...files.map((file) => ({
        id: crypto.randomUUID(),
        file,
        base: splitFileName(file.name).base,
        error: null,
      })),
    ])
  }

  function updateAttachmentBase(id: string, base: string) {
    setQueue((currentQueue) => currentQueue.map((item) => item.id === id ? { ...item, base, error: null } : item))
  }

  function removeAttachment(id: string) {
    setQueue((currentQueue) => currentQueue.filter((item) => item.id !== id))
  }

  async function saveProtocol() {
    if (!pendingProtocol) return
    try {
      await protocolUpload.mutateAsync(pendingProtocol)
      setPendingProtocol(null)
    } catch {
      // La mutación avisa una sola vez y conserva el archivo para reintentar.
    }
  }

  async function uploadAttachments() {
    if (queue.length === 0 || hasAttachmentErrors || attachmentBusy) return
    setSavingAttachments(true)
    try {
      for (const item of [...queue]) {
        try {
          await attachmentUpload.mutateAsync({ name: item.base.trim(), file: item.file })
          setQueue((currentQueue) => currentQueue.filter((entry) => entry.id !== item.id))
        } catch {
          setQueue((currentQueue) => currentQueue.map((entry) => entry.id === item.id ? { ...entry, error: ATTACHMENT_UPLOAD_ERROR_MESSAGE } : entry))
        }
      }
    } finally {
      setSavingAttachments(false)
    }
  }

  return <ProtocolHistoryCard title="Archivos del protocolo">
    {filesQuery.isPending ? <div role="status" aria-label="Cargando archivos" className="space-y-3"><Skeleton className="h-16 w-full" /><Skeleton className="h-16 w-full" /></div>
      : filesQuery.isError ? <Alert variant="destructive"><AlertDescription>{getProtocolErrorMessage(filesQuery.error)}<Button type="button" variant="ghost" onClick={() => void filesQuery.refetch()}>Reintentar archivos</Button></AlertDescription></Alert>
        : <div className="space-y-6">
          {!filesQuery.data?.length && <p className="text-sm text-muted-foreground">Todavía no hay archivos registrados.</p>}
          <section className="space-y-3" aria-label="Protocolo vigente">
            <h3 className="font-semibold">Protocolo vigente</h3>
            {protocol ? <ProtocolFileRow protocolId={protocolId} scope={scope} file={protocol} status={status} title="Protocolo" /> : <p className="text-sm text-muted-foreground">Sin archivo del protocolo.</p>}
            {editable && !protocol && <div className="space-y-2">
              <SingleFileSlot slot="protocol" label="Adjuntar protocolo" description="PDF o DOCX, hasta 20 MB."
                value={pendingProtocol ? { kind: 'local', file: pendingProtocol } : null}
                disabled={protocolUpload.isPending} onFiles={([file]) => {
                  if (file) setPendingProtocol(file)
                }} onRemove={() => setPendingProtocol(null)} removeText="Quitar" />
              {pendingProtocol && <div className="space-y-2">
                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                  <Button type="button" className="min-h-11 w-full sm:w-auto" disabled={protocolUpload.isPending} onClick={() => void saveProtocol()}>{protocolUpload.isPending ? 'Guardando…' : 'Guardar cambios'}</Button>
                  <Button type="button" variant="ghost" className="min-h-11 w-full sm:w-auto" disabled={protocolUpload.isPending} onClick={() => setPendingProtocol(null)}>Cancelar</Button>
                </div>
              </div>}
            </div>}
          </section>
          <section className="space-y-3" aria-label="Documentos adjuntos">
            <h3 className="font-semibold">Documentos adjuntos</h3>
            {!attachments.length && <p className="text-sm text-muted-foreground">Sin documentos adjuntos declarados.</p>}
            {attachments.length > 0 && <ul className="m-0 grid list-none gap-3 p-0">
              {attachments.map(({ documentName, file }) => <li key={documentName}>
                {file
                  ? <ProtocolFileRow protocolId={protocolId} scope={scope} file={file} status={status} title={documentNameUpperCase(documentName)} />
                  : editable
                    ? <EmptyAttachmentSlot
                      documentName={documentNameUpperCase(documentName)}
                      disabled={attachmentBusy}
                      onUpload={(selected) => attachmentUpload.mutateAsync({ name: documentName, file: selected })}
                    />
                    : <div className="grid min-w-0 gap-1 bg-muted p-3 sm:p-4"><span className="break-words text-sm font-medium">{documentNameUpperCase(documentName)}</span><span className="text-sm text-muted-foreground">Sin archivo</span></div>}
              </li>)}
            </ul>}
            {editable && <div className="my-6">
              <FileDropZone slot="attachment" multiple remainingSlots={remainingAttachmentSlots} disabled={attachmentBusy} onFiles={addAttachmentFiles} />
            </div>}
            {editable && queue.length > 0 && <ul className="m-0 grid list-none gap-3 p-0">
              {queue.map((item) => {
                const extension = splitFileName(item.file.name).extension
                const message = attachmentValidationError(item) ?? item.error
                return <li key={item.id} className="grid min-w-0 gap-2 bg-muted p-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <FileVisual name={item.file.name} />
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-sm font-medium">{item.file.name}</p>
                      <p className="text-xs text-muted-foreground">{formatFileSize(item.file.size)}</p>
                    </div>
                    <Button type="button" variant="ghost" className="min-h-11" disabled={attachmentBusy} onClick={() => removeAttachment(item.id)}>Quitar</Button>
                  </div>
                  <div className="grid min-w-0 gap-1">
                    <label htmlFor={`${item.id}-nombre`} className="text-xs font-medium">Nombre del documento</label>
                    <div className="flex min-w-0 items-center gap-2">
                      <Input id={`${item.id}-nombre`} className="min-w-0 flex-1" value={item.base} onChange={(event) => updateAttachmentBase(item.id, event.currentTarget.value)} aria-invalid={Boolean(message)} aria-describedby={message ? `${item.id}-error` : undefined} />
                      <span className="shrink-0 font-mono text-xs text-muted-foreground">{extension || '—'}</span>
                    </div>
                  </div>
                  {message && <p id={`${item.id}-error`} role="alert" className="text-sm text-danger-foreground">{message}</p>}
                </li>
              })}
            </ul>}
            {editable && queue.length > 0 && <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-center">
              <Button type="button" className="min-h-11 w-full sm:w-auto" disabled={hasAttachmentErrors || attachmentBusy} onClick={() => void uploadAttachments()}>{savingAttachments ? 'Guardando…' : 'Guardar cambios'}</Button>
              <Button type="button" variant="ghost" className="min-h-11 w-full sm:w-auto" disabled={attachmentBusy} onClick={() => setQueue([])}>Cancelar</Button>
            </div>}
          </section>
          {otherCurrent.length > 0 && <section className="space-y-3" aria-label="Subsanaciones y otros archivos vigentes"><h3 className="font-semibold">Subsanaciones y otros archivos vigentes</h3>
            <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
              {otherCurrent.map((file) => <li key={file.id}><ProtocolFileTile protocolId={protocolId} scope={scope} file={file} status={status} title={protocolFileTitle(file)} /></li>)}
            </ul>
          </section>}
          <section className="space-y-3" aria-label="Versiones anteriores">
            <h3 className="font-semibold">Versiones anteriores</h3>
            <DocumentVersionHistory protocolId={protocolId} scope={scope} files={filesQuery.data ?? []} />
            {historyGroups.length === 0 && legacyPrevious.length === 0 && <p className="text-sm text-muted-foreground">Sin versiones anteriores.</p>}
            {legacyPrevious.length > 0 && <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
              {legacyPrevious.map((file) => <li key={file.id}><ProtocolFileTile protocolId={protocolId} scope={scope} file={file} status={status} title={protocolFileTitle(file)} /></li>)}
            </ul>}
          </section>
        </div>}
  </ProtocolHistoryCard>
}
