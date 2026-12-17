import { useEffect, useState, type ReactNode } from 'react'
import { downloadProtocolFile, type ProtocolFilesScope } from '@/api/protocol-files'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { FileVisual } from '@/components/shared/FileVisual'
import { Badge, Stack, type DropdownItem } from '@hrl/core-ui'
import { notify } from '@/lib/notify'
import { useRepeatedDocumentConfirm } from '@/features/protocolos/hooks/useRepeatedDocumentConfirm'
import { useCorrectionDraftFiles } from '../../hooks/useCorrectionDraftFiles'
import type { CorrectionDraftFile, CorrectionDraftItemInput, ProtocolFile } from '@/types/entities'
import type { CorrectionReservations } from '../correction-submission-files'
import { CORRECTION_MAX_FILES, validateCorrectionEntries } from '../correction-submission-files'
import { groupWizardObservations, wizardDocumentSlots, type WizardObservation } from '../correction-wizard-tasks'
import { AttachmentUploadDialog } from '../AttachmentUploadDialog'
import {
  formatSentenceCase,
  GENERIC_ADD_DOCUMENT_NAME,
  pendingRequestedDocumentTypes,
  resolveAddSubmissionMeta,
} from '../correction-add-checklist'
import { draftFilesToEntries } from '../correction-wizard-payload'
import { documentDisplayNames } from '../document-labels'
import { findRepeatedDocument, type RepeatableDocument } from '../document-repeat'
import { normalizeDocumentType, shouldShowDocumentTypeBadge } from '../document-type-field'
import { FileDropZone } from '../FileDropZone'
import { FileViewButton } from '../FilePreviewButton'
import { FileViewerDialog } from '../FileViewerDialog'
import { getProtocolErrorMessage } from '../protocol-error-messages'
import { ProtocolFileRowView } from '../ProtocolFileRowView'
import { fileTypeLabel, formatFileSize, splitFileName, viewerKind } from '../protocol-file-rules'
import { CorrectionAddDocuments } from './CorrectionAddDocuments'

const CORRECTION_FILE_HINT = 'PDF, DOCX, JPG, PNG, WebP o TXT · 20 MB por archivo · 100 MB en total'

/**
 * Archivo del borrador de subsanación con la fila estándar del proyecto. El
 * visor y la descarga obtienen el blob del borrador mediante `load`.
 */
function CorrectionFileRow({ file, caption, metadata, disabled, load, onRemove, onEdit }: {
  file: CorrectionDraftFile
  caption?: ReactNode
  metadata: ReactNode
  disabled: boolean
  load: () => Promise<Blob>
  onRemove: () => void
  onEdit: () => void
}) {
  const [viewerLoad, setViewerLoad] = useState<(() => Promise<Blob>) | null>(null)
  const [downloading, setDownloading] = useState(false)
  const viewable = viewerKind(file.originalName) !== null
  const menuItems: DropdownItem[] = [{
    id: 'edit',
    label: 'Editar',
    icon: 'sh-pencil',
    disabled,
    onSelect: () => { setTimeout(onEdit, 0) },
  }, {
    id: 'remove',
    label: 'Quitar',
    icon: 'sh-trash',
    tone: 'danger',
    disabled,
    onSelect: () => { setTimeout(onRemove, 0) },
  }]

  async function download() {
    if (downloading) return
    setDownloading(true)
    try {
      const blob = await load()
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = file.originalName
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (error) {
      notify.error(getProtocolErrorMessage(error))
    } finally {
      setDownloading(false)
    }
  }

  function openViewer() {
    if (!viewable) return
    // Se guarda el cargador al abrir para que el visor no recargue al re-renderizar.
    setViewerLoad(() => load)
  }

  return <>
    <ProtocolFileRowView
      filename={file.originalName}
      caption={caption}
      metadata={metadata}
      openLabel={`Editar archivo ${file.originalName}`}
      onOpen={onEdit}
      onView={viewable ? openViewer : undefined}
      viewLabel={`Ver ${file.originalName}`}
      onDownload={() => void download()}
      downloadLabel={`Descargar ${file.originalName}`}
      downloading={downloading}
      menuItems={menuItems}
      menuLabel={`Opciones de ${file.originalName}`}
      menuDisabled={disabled}
    />
    {viewerLoad && <FileViewerDialog name={file.originalName} load={viewerLoad} onClose={() => setViewerLoad(null)} />}
  </>
}

export function CorrectionDocumentsStep({
  protocolId,
  scope,
  files,
  currentFiles,
  reservations,
  attachedDocuments,
  observations,
  mode,
  unassignedOnly = false,
  disabled = false,
  onBusyChange,
}: {
  protocolId: string
  scope: ProtocolFilesScope
  files: readonly CorrectionDraftFile[]
  currentFiles: readonly ProtocolFile[]
  reservations: CorrectionReservations
  attachedDocuments: readonly string[]
  observations: readonly WizardObservation[]
  mode: 'replace' | 'add'
  unassignedOnly?: boolean
  disabled?: boolean
  onBusyChange: (busy: boolean) => void
}) {
  const docs = useCorrectionDraftFiles({ protocolId, scope, files, currentFiles, reservations, attachedDocuments })
  useEffect(() => { onBusyChange(docs.busy) }, [docs.busy, onBusyChange])
  const [errors, setErrors] = useState<Record<string, string | null>>({})
  const [uploadingKey, setUploadingKey] = useState<string | null>(null)
  const [addQueueActive, setAddQueueActive] = useState(false)
  const [pending, setPending] = useState<{
    key: string
    file: File
    description: string
    item: CorrectionDraftItemInput
  } | null>(null)
  const [pendingError, setPendingError] = useState<string | null>(null)
  const [removing, setRemoving] = useState<{ key: string; file: CorrectionDraftFile } | null>(null)
  const [editing, setEditing] = useState<{ key: string; file: CorrectionDraftFile } | null>(null)
  const [editSaving, setEditSaving] = useState(false)
  const [editError, setEditError] = useState<string | null>(null)
  const repeated = useRepeatedDocumentConfirm()
  const groups = groupWizardObservations(observations)
  const removedDocuments = observations.filter((observation) => observation.document?.removed)
  const slots = wizardDocumentSlots(groups, files)
  const displayNames = documentDisplayNames(currentFiles)

  const knownDocumentsExcluding = (excludeFileId?: string): RepeatableDocument[] => [
    ...currentFiles
      .filter((file) => file.kind === 'ATTACHMENT' && file.current)
      .map((file) => ({ name: file.documentName, type: file.documentType })),
    ...files
      .filter((file) => file.action === 'ADD' && file.id !== excludeFileId)
      .map((file) => ({ name: file.documentName, type: file.documentType ?? file.documentName })),
  ]

  const knownDocuments = knownDocumentsExcluding()
  const visible = mode === 'replace' ? slots.replace : slots.add
  const loaded = visible.filter((slot) => slot.file !== null).length
  const complete = visible.length > 0 && loaded === visible.length
  const inactive = disabled || docs.busy
  const pageDragging = !inactive && pending === null && !addQueueActive && !unassignedOnly && editing === null && removing === null ? undefined : false
  const progressLabel = `${loaded} de ${visible.length} documentos ${mode === 'replace' ? 'reemplazados' : 'agregados'}`

  const getFileError = (file: CorrectionDraftFile): string | null =>
    validateCorrectionEntries({
      entries: draftFilesToEntries([file]),
      requiresFiles: false,
      currentFiles,
      attachedDocuments: [...attachedDocuments],
      reservations,
    })

  function cancelPending() {
    const key = pending?.key
    setPending(null)
    setPendingError(null)
    if (key) setErrors((current) => ({ ...current, [key]: null }))
  }

  async function submitPending(baseName: string) {
    if (!pending) return
    const { extension } = splitFileName(pending.file.name)
    const renamed = new File([pending.file], `${baseName}${extension}`, {
      type: pending.file.type,
      lastModified: pending.file.lastModified,
    })
    setUploadingKey(pending.key)
    setPendingError(null)
    setErrors((current) => ({ ...current, [pending.key]: null }))
    const error = await docs.uploadToSlot(renamed, pending.item)
    setErrors((current) => ({ ...current, [pending.key]: error }))
    setUploadingKey(null)
    if (error) setPendingError(error)
    else setPending(null)
  }

  const isEditingAdd = editing?.file.action === 'ADD'
  const hasAnyNamedAddSlot = slots.add.some((slot) => slot.name !== GENERIC_ADD_DOCUMENT_NAME)
  const editingAddMeta = isEditingAdd
    ? (hasAnyNamedAddSlot
        ? pendingRequestedDocumentTypes(slots.add, editing.file.documentType ?? editing.file.documentName)
        : { options: undefined, hasNamedSlots: false })
    : { options: undefined, hasNamedSlots: false }

  async function submitEdit(baseName: string, documentType: string | null) {
    if (!editing || editSaving) return
    const { extension } = splitFileName(editing.file.originalName)
    const originalName = `${baseName}${extension}`

    if (editing.file.action === 'ADD') {
      const meta = resolveAddSubmissionMeta({
        baseName,
        documentType,
        hasNamedSlots: editingAddMeta.hasNamedSlots,
      })
      const metaChanged = normalizeDocumentType(meta.documentName) !== normalizeDocumentType(editing.file.documentName)
        || normalizeDocumentType(meta.documentType) !== normalizeDocumentType(editing.file.documentType)
      if (metaChanged) {
        const repeatedLabel = findRepeatedDocument(
          { name: meta.documentName, type: meta.documentType },
          knownDocumentsExcluding(editing.file.id),
        )
        if (repeatedLabel && !(await repeated.confirmRepeated(repeatedLabel, 'file'))) return
      }
      setEditSaving(true)
      setEditError(null)
      const error = await docs.updateAddFile(editing.file, {
        originalName,
        documentName: meta.documentName,
        documentType: meta.documentType,
      })
      setEditSaving(false)
      if (error) setEditError(error)
      else {
        setEditing(null)
        setErrors((current) => ({ ...current, [editing.key]: null }))
      }
      return
    }

    setEditSaving(true)
    setEditError(null)
    const error = await docs.renameFile(editing.file, originalName)
    setEditSaving(false)
    if (error) setEditError(error)
    else {
      setEditing(null)
      setErrors((current) => ({ ...current, [editing.key]: null }))
    }
  }

  return <Stack gap={4} className="ex-correction-documents">
    {!unassignedOnly && groups.length > 0 && <Stack as="section" gap={2} aria-label="Observaciones que estás subsanando" className="ex-correction-observations-summary">
      <h3 className="ex-correction-heading">Observaciones que estás subsanando</h3>
      {groups.map((group) => {
        const comments = [...new Set(group.observations
          .map((observation) => observation.reviewComment?.trim())
          .filter((comment): comment is string => Boolean(comment)))]
        return <Stack as="div" gap={1} key={group.id}>
          <p className="ex-correction-observation__text">{group.text}</p>
          {comments.map((comment) => (
            <p key={comment} className="ex-correction-message">Comentario de rechazo: {comment}</p>
          ))}
        </Stack>
      })}
    </Stack>}
    {!unassignedOnly && mode === 'add' && removedDocuments.length > 0 && <p role="status" className="ex-correction-message">
      El documento original fue retirado. Sube el archivo corregido como documento nuevo.
    </p>}
    {!unassignedOnly && (
      <>
        <Stack as="div" gap={2} direction="row" wrap align="center" justify="between" className="ex-correction-documents__header">
          <h3 className="ex-correction-heading">{mode === 'replace' ? 'Documentos a reemplazar' : 'Documentos solicitados'}</h3>
          <span role="status" aria-live="polite" className="ex-correction-documents__progress">
            <Badge label={progressLabel} tone={complete ? 'ok' : 'none'} />
          </span>
        </Stack>
        {slots.replace.length + slots.add.length > CORRECTION_MAX_FILES && <p role="alert" className="ex-correction-document__limit">Los documentos solicitados superan el máximo de {CORRECTION_MAX_FILES} archivos por subsanación.</p>}
      </>
    )}
    {!unassignedOnly && mode === 'replace' && slots.replace.map((slot) => {
      const original = currentFiles.find((file) => file.id === slot.document.fileId)
      const blocked = slot.document.superseded || !original?.current
      const file = slot.file
      const baseName = slot.document.name
      const name = original?.documentName
        ? displayNames.get(original.id) ?? original.documentName
        : baseName
      const displayTitle = formatSentenceCase(name)
      const fileError = file ? getFileError(file) : null
      const slotError = errors[slot.key] ?? fileError
      const state = blocked || slotError ? 'crit' : file ? 'ok' : 'none'
      const stateLabel = state === 'crit' ? 'Error' : file ? 'Cargado' : 'Pendiente'
      return <Stack as="section" gap={2} key={slot.key} aria-label={name} aria-busy={uploadingKey === slot.key} className={file === null ? 'ex-surface ex-correction-document' : 'ex-correction-document'}>
        {file === null && <Stack as="div" gap={2} direction="row" align="center" className="ex-correction-document__header">
          <FileVisual name={name} className="ex-correction-document__visual" />
          <h3 className="ex-correction-heading ex-correction-document__title">{displayTitle}</h3>
          <span className="ex-correction-document__version">v{slot.document.version}</span>
          <span className="ex-correction-document__state"><Badge label={stateLabel} tone={state} /></span>
        </Stack>}
        <Stack as="div" gap={2} direction="row" align="center" justify="between" className="ex-correction-document__original">
          <p className="ex-correction-metadata ex-correction-document__original-label" title={original?.originalName}>{original ? `Vigente: ${original.originalName}` : 'Archivo vigente'}</p>
          {original && <FileViewButton label="Ver original" ariaLabel={`Ver original de ${slot.document.name}`} name={original.originalName} variant="ghost" className="ex-correction-document__view" load={() => downloadProtocolFile(protocolId, original.id, scope)} />}
        </Stack>
        {blocked && <p role="alert" className="ex-correction-error">El documento original ya no está vigente. No se puede reemplazar; solicita revisar la observación.</p>}
        {file
          ? <div aria-live="polite">
            <CorrectionFileRow
              file={file}
              caption={`${displayTitle} · v${slot.document.version}`}
              metadata={<>
                {state === 'crit' && <Badge label={stateLabel} tone={state} />}
                <span className="ex-protocolo-file-dialog__wrap">{formatFileSize(file.sizeBytes)}</span>
              </>}
              disabled={inactive}
              load={docs.loadFile(file)}
              onRemove={() => setRemoving({ key: slot.key, file })}
              onEdit={() => { setEditError(null); setEditing({ key: slot.key, file }) }}
            />
            {file.unchanged === true && <p role="status" className="ex-correction-message">
              Este archivo es idéntico a la versión actual.
            </p>}
          </div>
          : <FileDropZone slot="attachment" multiple={false} remainingSlots={1}
            disabled={inactive || blocked || files.length >= CORRECTION_MAX_FILES || pending !== null}
            uploading={uploadingKey === slot.key}
            uploadingLabel={`Subiendo «${displayTitle}»…`}
            pageDragging={pageDragging}
            label={`Cargar ${name}`}
            prompt="Arrastra el archivo corregido o haz clic"
            description={CORRECTION_FILE_HINT}
            limitMessage="Solo puedes cargar un archivo en esta ranura."
            onFiles={(incoming) => {
              const next = incoming[0]
              if (!next || pending !== null) return
              setPendingError(null)
              setPending({
                key: slot.key,
                file: next,
                description: baseName,
                item: { action: 'REPLACE', targetFileId: slot.document.fileId ?? '' },
              })
            }} />}
        <div aria-live="polite" className="ex-correction-document__feedback">
          {slotError && <p role="alert" className="ex-correction-error">{slotError}</p>}
        </div>
      </Stack>
    })}
    {!unassignedOnly && mode === 'add' && (
      <CorrectionAddDocuments
        slots={slots.add}
        totalDraftFiles={files.length}
        errors={errors}
        getFileError={getFileError}
        knownDocuments={knownDocuments}
        disabled={inactive}
        dragging={pageDragging}
        fileHint={CORRECTION_FILE_HINT}
        confirmRepeated={repeated.confirmRepeated}
        onUpload={docs.uploadToSlot}
        onQueueActiveChange={setAddQueueActive}
        renderFileRow={({ slot, file, state, stateLabel }) => (
          <CorrectionFileRow
            file={file}
            caption={slot.name === GENERIC_ADD_DOCUMENT_NAME ? (file.documentName ?? slot.name) : undefined}
            metadata={<>
              {state === 'crit' && <Badge label={stateLabel} tone={state} />}
              {shouldShowDocumentTypeBadge(file.documentName, file.documentType) && file.documentType && (
                <Badge label={file.documentType} tone="none" />
              )}
              <span className="ex-protocolo-file-dialog__wrap">{formatFileSize(file.sizeBytes)}</span>
            </>}
            disabled={inactive}
            load={docs.loadFile(file)}
            onRemove={() => setRemoving({ key: slot.key, file })}
            onEdit={() => { setEditError(null); setEditing({ key: slot.key, file }) }}
          />
        )}
      />
    )}
    {slots.unassigned.length > 0 && <Stack as="section" gap={2} className="ex-correction-document__unassigned">
      <h3 className="ex-correction-heading">Archivos del borrador anterior</h3>
      <p role="alert" className="ex-correction-message">Estos archivos no corresponden a las ranuras solicitadas. Quítalos y carga los documentos en su ranura antes de continuar.</p>
      {slots.unassigned.map((file) => <Stack as="div" gap={2} key={file.id}>
        <CorrectionFileRow
          file={file}
          metadata={<span className="ex-protocolo-file-dialog__wrap">{fileTypeLabel(file.originalName)} · {formatFileSize(file.sizeBytes)}</span>}
          disabled={inactive}
          load={docs.loadFile(file)}
          onRemove={() => setRemoving({ key: file.id, file })}
          onEdit={() => { setEditError(null); setEditing({ key: file.id, file }) }}
        />
        {errors[file.id] && <p role="alert" className="ex-correction-error">{errors[file.id]}</p>}
      </Stack>)}
    </Stack>}
    {!unassignedOnly && pending && <AttachmentUploadDialog
      key={`${pending.key}-${pending.file.lastModified}`}
      file={pending.file}
      title="Subir documento"
      description={pending.description}
      showDocumentType={false}
      showNameHint={false}
      saving={uploadingKey === pending.key}
      error={pendingError}
      onSubmit={(name) => void submitPending(name)}
      onCancel={cancelPending}
    />}
    {editing && <AttachmentUploadDialog
      key={`edit-${editing.file.id}-${editing.file.updatedAt}`}
      existingName={editing.file.originalName}
      existingSizeBytes={editing.file.sizeBytes}
      title="Editar documento"
      submitLabel="Guardar cambios"
      requireChange
      showDocumentType={isEditingAdd}
      initialDocumentType={isEditingAdd ? (editing.file.documentType ?? editing.file.documentName) : null}
      documentTypeOptions={isEditingAdd ? editingAddMeta.options : undefined}
      showNameHint={false}
      loadingLabel="Guardando cambios…"
      saving={editSaving}
      error={editError}
      onSubmit={(name, documentType) => void submitEdit(name, documentType)}
      onCancel={() => { setEditing(null); setEditError(null) }}
    />}
    {repeated.dialog}
    {removing && <ConfirmDialog open onClose={() => setRemoving(null)} title="Quitar archivo" confirmLabel="Quitar"
      description={`Se quitará «${removing.file.originalName}» del borrador.`}
      onConfirm={() => {
        const target = removing
        setRemoving(null)
        void docs.removeFile(target.file.id).then((error) => setErrors((current) => ({ ...current, [target.key]: error })))
      }} />}
  </Stack>
}
