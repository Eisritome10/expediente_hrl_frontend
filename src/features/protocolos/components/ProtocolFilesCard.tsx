import { Button, Stack, Grid, Alert, Skeleton } from '@hrl/core-ui'
import { useState, useId } from 'react'
import type { ProtocolFilesScope } from '@/api/protocol-files'
import { AttachmentUploadDialog } from '@/features/protocolos/components/AttachmentUploadDialog'
import { DocumentTypeField } from '@/features/protocolos/components/DocumentTypeField'
import { FileDropZone } from '@/features/protocolos/components/FileDropZone'
import { UploadLoadingBanner } from '@/features/protocolos/components/UploadLoadingBanner'
import { documentDisplayNames } from '@/features/protocolos/components/document-labels'
import { documentNameUpperCase } from '@/features/protocolos/components/document-name'
import { reviewReportTitle } from '@/features/protocolos/components/protocol-review-labels'
import { ProtocolFileRow } from '@/features/protocolos/components/ProtocolFileRow'
import { ProtocolFileTile } from '@/features/protocolos/components/ProtocolFileTile'
import { ProtocolHistoryCard } from '@/features/protocolos/components/ProtocolHistoryCard'
import { groupProtocolFiles, isVigenteFile, matchProtocolAttachments } from '@/features/protocolos/components/protocol-file-rules'
import { ATTACHED_DOCUMENTS_MAX } from '@/features/protocolos/components/correction-submission-files'
import { findRepeatedDocument, type RepeatableDocument } from '@/features/protocolos/components/document-repeat'
import { hasDocumentType } from '@/features/protocolos/components/document-type-field'
import { PROTOCOL_FILE_DOCUMENT_TYPE_REQUIRED_MESSAGE, getProtocolErrorMessage, isDocumentTypeRequiredError } from '@/features/protocolos/components/protocol-error-messages'
import { useAddAttachmentFile, useProtocolFiles } from '@/features/protocolos/hooks/useProtocolFiles'
import { useRepeatedDocumentConfirm } from '@/features/protocolos/hooks/useRepeatedDocumentConfirm'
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

const ATTACHMENT_UPLOAD_ERROR_MESSAGE = 'No se pudo subir este archivo.'

function EmptyAttachmentSlot({ documentName, disabled, onUpload }: {
  documentName: string
  disabled: boolean
  onUpload: (file: File, documentType: string | null) => Promise<unknown>
}) {
  const [documentType, setDocumentType] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const slotId = useId()
  const hasType = hasDocumentType(documentType)
  return <Grid as="div" gap={2} columns={1} className="ex-protocolo-expediente--min-w-0 ex-protocolo-expediente--bg-muted ex-protocolo-expediente--p-3 ex-protocolo-expediente--sm-p-4">
    <span className="ex-protocolo-expediente--break-words ex-protocolo-expediente--text-sm ex-protocolo-expediente--font-medium">{documentName}</span>
    <span className="ex-protocolo-expediente--text-sm ex-protocolo-expediente--text-muted-foreground">Sin archivo</span>
    <DocumentTypeField id={`${slotId}-tipo`} label="Tipo de documento" value={documentType} onChange={setDocumentType} disabled={disabled || saving} required />
    <FileDropZone
      slot="attachment"
      multiple={false}
      remainingSlots={1}
      label={`Adjuntar archivo: ${documentName}`}
      description={hasType ? 'Selecciona un único archivo para este documento' : 'Elige el tipo de documento antes de subir el archivo.'}
      disabled={disabled || saving || !hasType}
      uploading={saving}
      uploadingLabel="Subiendo documento…"
      onFiles={(files) => {
        const [file] = files
        if (!file) return
        if (!hasType) return
        setSaving(true)
        setError(null)
        void onUpload(file, documentType)
          .catch((caught: unknown) => setError(isDocumentTypeRequiredError(caught) ? PROTOCOL_FILE_DOCUMENT_TYPE_REQUIRED_MESSAGE : ATTACHMENT_UPLOAD_ERROR_MESSAGE))
          .finally(() => setSaving(false))
      }}
    />
    {saving && <UploadLoadingBanner compact label="Subiendo documento…" />}
    {error && <p role="alert" className="ex-protocolo-expediente__reset ex-protocolo-expediente--text-xs ex-protocolo-expediente--text-danger-foreground">{error}</p>}
  </Grid>
}

export function ProtocolFilesCard({ protocolId, scope, attachedDocuments, status, canUpload, hasPendingSubmission = false, onOpenObservations }: ProtocolFilesCardProps) {
  const filesQuery = useProtocolFiles(protocolId, scope)
  const attachmentUpload = useAddAttachmentFile(protocolId)
  const repeated = useRepeatedDocumentConfirm()
  const [pendingAttachments, setPendingAttachments] = useState<File[]>([])
  const [batchTotal, setBatchTotal] = useState(0)
  const [savingAttachment, setSavingAttachment] = useState(false)
  const [attachmentError, setAttachmentError] = useState<string | null>(null)
  const editable = canUpload && scope === 'staff' && status !== 'FINALIZED'
  const protocolDossierFiles = (filesQuery.data ?? []).filter((file) => file.kind === 'ATTACHMENT')
  const displayNames = documentDisplayNames(protocolDossierFiles)
  const fileTitle = (file: ProtocolFile): string | undefined => {
    if (file.kind === 'REVIEW_REPORT') return reviewReportTitle(file)
    if (!file.documentName) return undefined
    return documentNameUpperCase(displayNames.get(file.id) ?? file.documentName)
  }
  const { previous } = groupProtocolFiles(protocolDossierFiles)
  const current = protocolDossierFiles.filter(isVigenteFile)
  const legacyPrevious = previous.filter((file) => !file.documentId)
  const attachments = matchProtocolAttachments(attachedDocuments, current)
  const missingFileDocuments = attachments.filter((item) => !item.file).map((item) => documentNameUpperCase(item.documentName))
  const existingDocuments: RepeatableDocument[] = current
    .filter((file) => file.kind === 'ATTACHMENT')
    .map((file) => ({ name: file.documentName, type: file.documentType }))
  const reports = current.filter((file) => file.kind === 'REVIEW_REPORT')
  const displayedIds = new Set([
    ...attachments.flatMap((item) => item.file ? [item.file.id] : []),
    ...reports.map((file) => file.id),
  ])
  const otherCurrent = current.filter((file) => !displayedIds.has(file.id))
  const attachmentBusy = savingAttachment || attachmentUpload.isPending
  const remainingAttachmentSlots = Math.max(0, ATTACHED_DOCUMENTS_MAX - attachedDocuments.length - pendingAttachments.length)
  const activeAttachment = pendingAttachments[0] ?? null
  const attachmentProgress = batchTotal > 1
    ? { current: batchTotal - pendingAttachments.length + 1, total: batchTotal }
    : undefined

  function addAttachmentFiles(files: File[]) {
    if (files.length === 0) return
    setAttachmentError(null)
    setBatchTotal(files.length)
    setPendingAttachments((currentFiles) => [...currentFiles, ...files])
  }

  /** Cierra el adjunto activo (guardado o descartado) y pasa al siguiente de la tanda. */
  function advanceAttachment() {
    setAttachmentError(null)
    setPendingAttachments((currentFiles) => currentFiles.slice(1))
  }

  async function submitAttachment(name: string, documentType: string | null) {
    const file = pendingAttachments[0]
    if (!file || savingAttachment) return
    if (!hasDocumentType(documentType)) return
    const repeatedLabel = findRepeatedDocument({ name, type: documentType }, existingDocuments)
    if (repeatedLabel && !(await repeated.confirmRepeated(repeatedLabel, 'file'))) return
    setSavingAttachment(true)
    setAttachmentError(null)
    try {
      await attachmentUpload.mutateAsync({ name, file, documentType })
      advanceAttachment()
    } catch (caught: unknown) {
      setAttachmentError(isDocumentTypeRequiredError(caught) ? PROTOCOL_FILE_DOCUMENT_TYPE_REQUIRED_MESSAGE : ATTACHMENT_UPLOAD_ERROR_MESSAGE)
    } finally {
      setSavingAttachment(false)
    }
  }

  return <ProtocolHistoryCard title="Archivos del protocolo" description="Documentos vigentes del expediente y sus versiones anteriores.">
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
          {scope === 'staff' && missingFileDocuments.length > 0 && (
            <Alert tone="warning" title="Documentos sin archivo">
              <span>
                Estos documentos están registrados pero no tienen archivo: {missingFileDocuments.join(', ')}. Súbelos para completar el expediente.
              </span>
            </Alert>
          )}
          <Stack as="section" gap={2} aria-label="Documentos adjuntos">
            <h3 className="ex-protocolo-expediente__reset ex-protocolo-expediente--font-semibold">Documentos adjuntos</h3>
            {!attachments.length && !editable && (
              <p className="ex-protocolo-expediente__reset ex-protocolo-expediente--text-sm ex-protocolo-expediente--text-muted-foreground">
                Sin documentos adjuntos declarados.
              </p>
            )}
            {attachments.length > 0 && <Grid as="ul" gap={3} columns={1} className="ex-protocolo-expediente__reset ex-protocolo-expediente--m-0 ex-protocolo-expediente--list-none ex-protocolo-expediente--p-0">
              {attachments.map(({ key, documentName, file }) => <li key={key}>
                {file
                  ? <ProtocolFileRow protocolId={protocolId} scope={scope} file={file} status={status} title={fileTitle(file) ?? documentNameUpperCase(documentName)} canUploadVersion={editable} />
                  : editable
                    ? <EmptyAttachmentSlot
                      documentName={documentNameUpperCase(documentName)}
                      disabled={attachmentBusy || pendingAttachments.length > 0}
                      onUpload={async (selected, documentType) => {
                        const repeatedLabel = findRepeatedDocument({ name: documentName, type: documentType }, existingDocuments)
                        if (repeatedLabel && !(await repeated.confirmRepeated(repeatedLabel, 'file'))) return
                        await attachmentUpload.mutateAsync({ name: documentName, file: selected, documentType })
                      }}
                    />
                    : <Grid as="div" gap={1} columns={1} className="ex-protocolo-expediente--min-w-0 ex-protocolo-expediente--bg-muted ex-protocolo-expediente--p-3 ex-protocolo-expediente--sm-p-4"><span className="ex-protocolo-expediente--break-words ex-protocolo-expediente--text-sm ex-protocolo-expediente--font-medium">{documentNameUpperCase(documentName)}</span><span className="ex-protocolo-expediente--text-sm ex-protocolo-expediente--text-muted-foreground">Sin archivo</span></Grid>}
              </li>)}
            </Grid>}
            {editable && (
              <FileDropZone
                slot="attachment"
                multiple
                remainingSlots={remainingAttachmentSlots}
                disabled={attachmentBusy || pendingAttachments.length > 0}
                label="Adjuntar documentos complementarios"
                prompt="Arrastra documentos adjuntos aquí o haz clic para seleccionarlos"
                description={`JPG, PNG, WebP, PDF, DOCX o TXT, hasta 20 MB (${remainingAttachmentSlots} cupo${remainingAttachmentSlots === 1 ? '' : 's'} disponible${remainingAttachmentSlots === 1 ? '' : 's'}).`}
                onFiles={addAttachmentFiles}
              />
            )}
            {editable && activeAttachment && (
              <AttachmentUploadDialog
                key={`${activeAttachment.name}-${activeAttachment.lastModified}-${batchTotal - pendingAttachments.length}`}
                file={activeAttachment}
                progress={attachmentProgress}
                saving={savingAttachment}
                error={attachmentError}
                onSubmit={(name, documentType) => void submitAttachment(name, documentType)}
                onCancel={advanceAttachment}
              />
            )}
          </Stack>
          {otherCurrent.length > 0 && <Stack as="section" gap={3} aria-label="Subsanaciones y otros archivos vigentes"><h3 className="ex-protocolo-expediente__reset ex-protocolo-expediente--font-semibold">Subsanaciones y otros archivos vigentes</h3>
            <Grid as="ul" gap={3} columns={1} className="ex-protocolo-expediente__reset ex-protocolo-expediente--m-0 ex-protocolo-expediente--list-none ex-protocolo-expediente--p-0 ex-protocolo-expediente--sm-grid-cols-2 ex-protocolo-expediente--lg-grid-cols-3">
              {otherCurrent.map((file) => <li key={file.id}><ProtocolFileTile protocolId={protocolId} scope={scope} file={file} status={status} title={fileTitle(file)} /></li>)}
            </Grid>
          </Stack>}
          {legacyPrevious.length > 0 && (
            <Stack as="section" gap={3} aria-label="Versiones anteriores">
              <h3 className="ex-protocolo-expediente__reset ex-protocolo-expediente--font-semibold">Versiones anteriores</h3>
              <Grid as="ul" gap={2} columns={1} className="ex-protocolo-expediente__reset ex-protocolo-expediente--m-0 ex-protocolo-expediente--list-none ex-protocolo-expediente--p-0">
                {legacyPrevious.map((file) => <li key={file.id}><ProtocolFileRow protocolId={protocolId} scope={scope} file={file} status={status} title={fileTitle(file)} showVersion /></li>)}
              </Grid>
            </Stack>
          )}
        </Stack>}
    {repeated.dialog}
  </ProtocolHistoryCard>
}
