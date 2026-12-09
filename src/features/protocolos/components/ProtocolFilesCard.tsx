import { Button, Stack, Grid, Alert, Skeleton } from '@hrl/core-ui'
import { useState, useId } from 'react'
import type { ProtocolFilesScope } from '@/api/protocol-files'
import { FileVisual } from '@/components/shared/FileVisual'
import { DocumentTypeField } from '@/features/protocolos/components/DocumentTypeField'
import { FileDropZone } from '@/features/protocolos/components/FileDropZone'
import { SingleFileSlot } from '@/features/protocolos/components/SingleFileSlot'
import { UploadLoadingBanner } from '@/features/protocolos/components/UploadLoadingBanner'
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
  hasPendingSubmission?: boolean
  onOpenObservations?: () => void
}

const DUPLICATE_DOCUMENT_MESSAGE = 'Ya existe un documento con ese nombre.'
const ATTACHMENT_UPLOAD_ERROR_MESSAGE = 'No se pudo subir este archivo.'

interface AttachmentDraft {
  id: string
  file: File
  base: string
  documentType: string | null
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
  onUpload: (file: File, documentType: string | null) => Promise<unknown>
}) {
  const [documentType, setDocumentType] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const slotId = useId()
  return <Grid as="div" gap={2} columns={1} className="ex-protocolo-expediente--min-w-0 ex-protocolo-expediente--bg-muted ex-protocolo-expediente--p-3 ex-protocolo-expediente--sm-p-4">
    <span className="ex-protocolo-expediente--break-words ex-protocolo-expediente--text-sm ex-protocolo-expediente--font-medium">{documentName}</span>
    <span className="ex-protocolo-expediente--text-sm ex-protocolo-expediente--text-muted-foreground">Sin archivo</span>
    <DocumentTypeField id={`${slotId}-tipo`} label="Tipo de documento" value={documentType} onChange={setDocumentType} disabled={disabled || saving} />
    <FileDropZone
      slot="attachment"
      multiple={false}
      remainingSlots={1}
      label={`Adjuntar archivo: ${documentName}`}
      description="Selecciona un único archivo para este documento"
      disabled={disabled || saving}
      uploading={saving}
      uploadingLabel="Subiendo documento…"
      onFiles={(files) => {
        const [file] = files
        if (!file) return
        setSaving(true)
        setError(null)
        void onUpload(file, documentType)
          .catch(() => setError(ATTACHMENT_UPLOAD_ERROR_MESSAGE))
          .finally(() => setSaving(false))
      }}
    />
    {saving && <UploadLoadingBanner compact label="Subiendo documento…" />}
    {error && <p role="alert" className="ex-protocolo-expediente__reset ex-protocolo-expediente--text-xs ex-protocolo-expediente--text-danger-foreground">{error}</p>}
  </Grid>
}

export function ProtocolFilesCard({ protocolId, scope, attachedDocuments, status, canUpload, hasPendingSubmission = false, onOpenObservations }: ProtocolFilesCardProps) {
  const filesQuery = useProtocolFiles(protocolId, scope)
  const protocolUpload = useUploadProtocolFile(protocolId)
  const attachmentUpload = useAddAttachmentFile(protocolId)
  const [pendingProtocol, setPendingProtocol] = useState<File | null>(null)
  const [queue, setQueue] = useState<AttachmentDraft[]>([])
  const [savingAttachments, setSavingAttachments] = useState(false)
  const [uploadingAttachment, setUploadingAttachment] = useState<{ current: number; total: number; name: string } | null>(null)
  const editable = canUpload && scope === 'staff' && status !== 'FINALIZED'
  const protocolDossierFiles = (filesQuery.data ?? []).filter((file) => file.kind === 'PROTOCOL' || file.kind === 'ATTACHMENT')
  const { previous } = groupProtocolFiles(protocolDossierFiles)
  const current = protocolDossierFiles.filter(isVigenteFile)
  const historyGroups = groupVersionsByDocument(protocolDossierFiles, scope).filter(hasHistory)
  const legacyPrevious = previous.filter((file) => !file.documentId)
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
        documentType: null,
        error: null,
      })),
    ])
  }

  function updateAttachmentBase(id: string, base: string) {
    setQueue((currentQueue) => currentQueue.map((item) => item.id === id ? { ...item, base, error: null } : item))
  }

  function updateAttachmentDocumentType(id: string, documentType: string | null) {
    setQueue((currentQueue) => currentQueue.map((item) => item.id === id ? { ...item, documentType } : item))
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
    const snapshot = [...queue]
    try {
      for (const [index, item] of snapshot.entries()) {
        setUploadingAttachment({ current: index + 1, total: snapshot.length, name: item.base.trim() || item.file.name })
        try {
          await attachmentUpload.mutateAsync({ name: item.base.trim(), file: item.file, documentType: item.documentType })
          setQueue((currentQueue) => currentQueue.filter((entry) => entry.id !== item.id))
        } catch {
          setQueue((currentQueue) => currentQueue.map((entry) => entry.id === item.id ? { ...entry, error: ATTACHMENT_UPLOAD_ERROR_MESSAGE } : entry))
        }
      }
    } finally {
      setUploadingAttachment(null)
      setSavingAttachments(false)
    }
  }

  return <ProtocolHistoryCard title="Archivos del protocolo">
    {filesQuery.isPending ? <Stack as="div" gap={3} role="status" aria-label="Cargando archivos"><Skeleton height={64} width="100%" /><Skeleton height={64} width="100%" /></Stack>
      : filesQuery.isError ? <div data-slot="alert"><Alert tone="error"><span data-slot="alert-description">{getProtocolErrorMessage(filesQuery.error)}<Button className="ex-protocolo-expediente__action" data-slot="button" type="button" tone="plain" onClick={() => void filesQuery.refetch()}>Reintentar archivos</Button></span></Alert></div>
        : <Stack as="div" gap={5}>
          {hasPendingSubmission && (
            <Alert
              tone="info"
              title="Subsanación pendiente de verificación"
              action={onOpenObservations ? (
                <Button type="button" tone="ghost" size="sm" onClick={onOpenObservations}>
                  Ir a evaluar
                </Button>
              ) : undefined}
            >
              El investigador ya envió documentos corregidos. Al aprobar la subsanación pasarán a ser las versiones vigentes del protocolo.
            </Alert>
          )}
          {!editable && !protocolDossierFiles.length && !hasPendingSubmission && (
            <p className="ex-protocolo-expediente__reset ex-protocolo-expediente--text-sm ex-protocolo-expediente--text-muted-foreground">
              Todavía no hay archivos registrados.
            </p>
          )}
          <Stack as="section" gap={2} aria-label="Protocolo vigente">
            <h3 className="ex-protocolo-expediente__reset ex-protocolo-expediente--font-semibold">Protocolo vigente</h3>
            {protocol ? (
              <ProtocolFileRow protocolId={protocolId} scope={scope} file={protocol} status={status} title="Protocolo" />
            ) : !editable ? (
              <p className="ex-protocolo-expediente__reset ex-protocolo-expediente--text-sm ex-protocolo-expediente--text-muted-foreground">
                Sin archivo del protocolo.
              </p>
            ) : null}
            {editable && !protocol && <Stack as="div" gap={2}>
              <SingleFileSlot
                slot="protocol"
                label="Adjuntar archivo del protocolo"
                prompt="Arrastra el archivo del protocolo aquí o haz clic para seleccionarlo"
                description="1 archivo · PDF o DOCX, hasta 20 MB."
                value={pendingProtocol ? { kind: 'local', file: pendingProtocol } : null}
                uploading={protocolUpload.isPending}
                disabled={protocolUpload.isPending}
                onFiles={([file]) => {
                  if (file) setPendingProtocol(file)
                }}
                onRemove={() => setPendingProtocol(null)}
                removeText="Quitar"
              />
              {protocolUpload.isPending && <UploadLoadingBanner compact label="Subiendo archivo del protocolo…" />}
              {pendingProtocol && <Stack as="div" gap={2}>
                <Stack as="div" gap={2} className="ex-protocolo-expediente--flex-col ex-protocolo-expediente--sm-flex-row ex-protocolo-expediente--sm-flex-wrap">
                  <Button data-slot="button" type="button" className="ex-protocolo-expediente__action ex-protocolo-expediente--min-h-11 ex-protocolo-expediente--w-full ex-protocolo-expediente--sm-w-auto" disabled={protocolUpload.isPending} onClick={() => void saveProtocol()}>{protocolUpload.isPending ? 'Guardando…' : 'Guardar cambios'}</Button>
                  <Button data-slot="button" type="button" tone="plain" className="ex-protocolo-expediente__action ex-protocolo-expediente--min-h-11 ex-protocolo-expediente--w-full ex-protocolo-expediente--sm-w-auto" disabled={protocolUpload.isPending} onClick={() => setPendingProtocol(null)}>Cancelar</Button>
                </Stack>
              </Stack>}
            </Stack>}
          </Stack>
          <Stack as="section" gap={2} aria-label="Documentos adjuntos">
            <h3 className="ex-protocolo-expediente__reset ex-protocolo-expediente--font-semibold">Documentos adjuntos</h3>
            {!attachments.length && !editable && (
              <p className="ex-protocolo-expediente__reset ex-protocolo-expediente--text-sm ex-protocolo-expediente--text-muted-foreground">
                Sin documentos adjuntos declarados.
              </p>
            )}
            {attachments.length > 0 && <Grid as="ul" gap={3} columns={1} className="ex-protocolo-expediente__reset ex-protocolo-expediente--m-0 ex-protocolo-expediente--list-none ex-protocolo-expediente--p-0">
              {attachments.map(({ documentName, file }) => <li key={documentName}>
                {file
                  ? <ProtocolFileRow protocolId={protocolId} scope={scope} file={file} status={status} title={documentNameUpperCase(documentName)} />
                  : editable
                    ? <EmptyAttachmentSlot
                      documentName={documentNameUpperCase(documentName)}
                      disabled={attachmentBusy}
                      onUpload={(selected, documentType) => attachmentUpload.mutateAsync({ name: documentName, file: selected, documentType })}
                    />
                    : <Grid as="div" gap={1} columns={1} className="ex-protocolo-expediente--min-w-0 ex-protocolo-expediente--bg-muted ex-protocolo-expediente--p-3 ex-protocolo-expediente--sm-p-4"><span className="ex-protocolo-expediente--break-words ex-protocolo-expediente--text-sm ex-protocolo-expediente--font-medium">{documentNameUpperCase(documentName)}</span><span className="ex-protocolo-expediente--text-sm ex-protocolo-expediente--text-muted-foreground">Sin archivo</span></Grid>}
              </li>)}
            </Grid>}
            {editable && (
              <FileDropZone
                slot="attachment"
                multiple
                remainingSlots={remainingAttachmentSlots}
                disabled={attachmentBusy}
                uploading={savingAttachments}
                label="Adjuntar documentos complementarios"
                prompt="Arrastra documentos adjuntos aquí o haz clic para seleccionarlos"
                description={`JPG, PNG, WebP, PDF, DOCX o TXT, hasta 20 MB (${remainingAttachmentSlots} cupo${remainingAttachmentSlots === 1 ? '' : 's'} disponible${remainingAttachmentSlots === 1 ? '' : 's'}).`}
                onFiles={addAttachmentFiles}
              />
            )}
            {uploadingAttachment !== null && <UploadLoadingBanner label={`Subiendo «${uploadingAttachment.name}»…`} detail={`Archivo ${uploadingAttachment.current} de ${uploadingAttachment.total}`} />}
            {editable && queue.length > 0 && <Grid as="ul" gap={3} columns={1} className="ex-protocolo-expediente__reset ex-protocolo-expediente--m-0 ex-protocolo-expediente--list-none ex-protocolo-expediente--p-0">
              {queue.map((item) => {
                const extension = splitFileName(item.file.name).extension
                const message = attachmentValidationError(item) ?? item.error
                return <Grid as="li" gap={2} columns={1} key={item.id} className="ex-protocolo-expediente--min-w-0 ex-protocolo-expediente--bg-muted ex-protocolo-expediente--p-3">
                  <Stack as="div" gap={3} direction="row" className="ex-protocolo-expediente--min-w-0 ex-protocolo-expediente--items-start">
                    <FileVisual name={item.file.name} />
                    <div className="ex-protocolo-expediente--min-w-0 ex-protocolo-expediente--flex-1">
                      <p className="ex-protocolo-expediente__reset ex-protocolo-expediente--break-words ex-protocolo-expediente--text-sm ex-protocolo-expediente--font-medium">{item.file.name}</p>
                      <p className="ex-protocolo-expediente__reset ex-protocolo-expediente--text-xs ex-protocolo-expediente--text-muted-foreground">{formatFileSize(item.file.size)}</p>
                    </div>
                    <Button data-slot="button" type="button" tone="plain" className="ex-protocolo-expediente__action ex-protocolo-expediente--min-h-11" disabled={attachmentBusy} onClick={() => removeAttachment(item.id)}>Quitar</Button>
                  </Stack>
                  <Grid as="div" gap={1} columns={1} className="ex-protocolo-expediente--min-w-0">
                    <label htmlFor={`${item.id}-nombre`} className="ex-protocolo-expediente--text-xs ex-protocolo-expediente--font-medium">Nombre del documento</label>
                    <Stack as="div" gap={2} direction="row" className="ex-protocolo-expediente--min-w-0 ex-protocolo-expediente--items-center">
                      {/* hrl-nativo: Input del kit no reenvia id ni aria-describedby. */}
                      <input data-slot="input" id={`${item.id}-nombre`} className="ex-protocolo-expediente__input ex-protocolo-expediente--min-w-0 ex-protocolo-expediente--flex-1" value={item.base} disabled={attachmentBusy} onChange={(event) => updateAttachmentBase(item.id, event.currentTarget.value)} aria-invalid={Boolean(message)} aria-describedby={message ? `${item.id}-error` : undefined} />
                      <span className="ex-protocolo-expediente--shrink-0 ex-protocolo-expediente--font-mono ex-protocolo-expediente--text-xs ex-protocolo-expediente--text-muted-foreground">{extension || '—'}</span>
                    </Stack>
                  </Grid>
                  <DocumentTypeField id={`${item.id}-tipo`} label="Tipo de documento" value={item.documentType} onChange={(value) => updateAttachmentDocumentType(item.id, value)} disabled={attachmentBusy} />
                  {message && <p id={`${item.id}-error`} role="alert" className="ex-protocolo-expediente__reset ex-protocolo-expediente--text-sm ex-protocolo-expediente--text-danger-foreground">{message}</p>}
                </Grid>
              })}
            </Grid>}
            {editable && queue.length > 0 && <Stack as="div" gap={2} className="ex-protocolo-expediente--flex-col ex-protocolo-expediente--sm-flex-row ex-protocolo-expediente--sm-flex-wrap ex-protocolo-expediente--sm-justify-center">
              <Button data-slot="button" type="button" className="ex-protocolo-expediente__action ex-protocolo-expediente--min-h-11 ex-protocolo-expediente--w-full ex-protocolo-expediente--sm-w-auto" disabled={hasAttachmentErrors || attachmentBusy} onClick={() => void uploadAttachments()}>{savingAttachments ? 'Guardando…' : 'Guardar cambios'}</Button>
              <Button data-slot="button" type="button" tone="plain" className="ex-protocolo-expediente__action ex-protocolo-expediente--min-h-11 ex-protocolo-expediente--w-full ex-protocolo-expediente--sm-w-auto" disabled={attachmentBusy} onClick={() => setQueue([])}>Cancelar</Button>
            </Stack>}
          </Stack>
          {otherCurrent.length > 0 && <Stack as="section" gap={3} aria-label="Subsanaciones y otros archivos vigentes"><h3 className="ex-protocolo-expediente__reset ex-protocolo-expediente--font-semibold">Subsanaciones y otros archivos vigentes</h3>
            <Grid as="ul" gap={3} columns={1} className="ex-protocolo-expediente__reset ex-protocolo-expediente--m-0 ex-protocolo-expediente--list-none ex-protocolo-expediente--p-0 ex-protocolo-expediente--sm-grid-cols-2 ex-protocolo-expediente--lg-grid-cols-3">
              {otherCurrent.map((file) => <li key={file.id}><ProtocolFileTile protocolId={protocolId} scope={scope} file={file} status={status} title={protocolFileTitle(file)} /></li>)}
            </Grid>
          </Stack>}
          {(historyGroups.length > 0 || legacyPrevious.length > 0) && (
            <Stack as="section" gap={3} aria-label="Versiones anteriores">
              <h3 className="ex-protocolo-expediente__reset ex-protocolo-expediente--font-semibold">Versiones anteriores</h3>
              <DocumentVersionHistory protocolId={protocolId} scope={scope} files={protocolDossierFiles} />
              {legacyPrevious.length > 0 && <Grid as="ul" gap={2} columns={1} className="ex-protocolo-expediente__reset ex-protocolo-expediente--m-0 ex-protocolo-expediente--list-none ex-protocolo-expediente--p-0">
                {legacyPrevious.map((file) => <li key={file.id}><ProtocolFileRow protocolId={protocolId} scope={scope} file={file} status={status} title={protocolFileTitle(file)} showVersion /></li>)}
              </Grid>}
            </Stack>
          )}
        </Stack>}
  </ProtocolHistoryCard>
}
