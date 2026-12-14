import { useEffect, useState, type ReactNode } from 'react'
import { downloadProtocolFile, type ProtocolFilesScope } from '@/api/protocol-files'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { FileVisual } from '@/components/shared/FileVisual'
import { Badge, Stack, type DropdownItem } from '@hrl/core-ui'
import { notify } from '@/lib/notify'
import { useFileDragActive } from '@/features/protocolos/hooks/useFileDragActive'
import { useRepeatedDocumentConfirm } from '@/features/protocolos/hooks/useRepeatedDocumentConfirm'
import { useCorrectionDraftFiles } from '../../hooks/useCorrectionDraftFiles'
import type { CorrectionDraftFile, CorrectionDraftItemInput, ProtocolFile } from '@/types/entities'
import type { CorrectionReservations } from '../correction-submission-files'
import { CORRECTION_MAX_FILES, validateCorrectionEntries } from '../correction-submission-files'
import { groupWizardObservations, wizardDocumentSlots, type WizardObservation } from '../correction-wizard-tasks'
import { AttachmentUploadDialog } from '../AttachmentUploadDialog'
import { draftFilesToEntries } from '../correction-wizard-payload'
import { documentDisplayNames } from '../document-labels'
import { findRepeatedDocument, type RepeatableDocument } from '../document-repeat'
import { FileDropZone } from '../FileDropZone'
import { FileViewButton } from '../FilePreviewButton'
import { FileViewerDialog } from '../FileViewerDialog'
import { getProtocolErrorMessage } from '../protocol-error-messages'
import { ProtocolFileRowView } from '../ProtocolFileRowView'
import { fileTypeLabel, formatFileSize, splitFileName, viewerKind } from '../protocol-file-rules'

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

export function CorrectionDocumentsStep({ protocolId, scope, files, currentFiles, reservations, attachedDocuments, observations, mode, disabled = false, onBusyChange }: {
  protocolId: string
  scope: ProtocolFilesScope
  files: readonly CorrectionDraftFile[]
  currentFiles: readonly ProtocolFile[]
  reservations: CorrectionReservations
  attachedDocuments: readonly string[]
  observations: readonly WizardObservation[]
  mode: 'replace' | 'add'
  disabled?: boolean
  onBusyChange: (busy: boolean) => void
}) {
  const docs = useCorrectionDraftFiles({ protocolId, scope, files, currentFiles, reservations, attachedDocuments })
  useEffect(() => { onBusyChange(docs.busy) }, [docs.busy, onBusyChange])
  const [errors, setErrors] = useState<Record<string, string | null>>({})
  const [names, setNames] = useState<Record<string, string>>({})
  const [uploadingKey, setUploadingKey] = useState<string | null>(null)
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
  const knownDocuments: RepeatableDocument[] = [
    ...currentFiles
      .filter((file) => file.kind === 'ATTACHMENT' && file.current)
      .map((file) => ({ name: file.documentName, type: file.documentType })),
    ...files
      .filter((file) => file.action === 'ADD')
      .map((file) => ({ name: file.documentName, type: file.documentName })),
  ]
  const visible = mode === 'replace' ? slots.replace : slots.add
  const loaded = visible.filter((slot) => slot.file !== null).length
  const complete = visible.length > 0 && loaded === visible.length
  const inactive = disabled || docs.busy
  const dragging = useFileDragActive(!inactive && pending === null)
  const progressLabel = `${loaded} de ${visible.length} documentos ${mode === 'replace' ? 'reemplazados' : 'agregados'}`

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

  async function submitEdit(baseName: string) {
    if (!editing) return
    const { extension } = splitFileName(editing.file.originalName)
    setEditSaving(true)
    setEditError(null)
    const error = await docs.renameFile(editing.file, `${baseName}${extension}`)
    setEditSaving(false)
    if (error) setEditError(error)
    else {
      setEditing(null)
      setErrors((current) => ({ ...current, [editing.key]: null }))
    }
  }

  return <Stack gap={2} className="ex-correction-documents">
    {dragging && <div aria-hidden="true" className="ex-wizard-drag-overlay" />}
    {groups.length > 0 && <Stack as="section" gap={2} aria-label="Observaciones que estás subsanando" className="ex-correction-observations-summary">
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
    {mode === 'add' && removedDocuments.length > 0 && <p role="status" className="ex-correction-message">
      El documento original fue retirado. Sube el archivo corregido como documento nuevo.
    </p>}
    <Stack as="div" gap={2} direction="row" wrap align="center" justify="between" className="ex-correction-documents__header">
      <span role="status" aria-live="polite" className="ex-correction-documents__progress">
        <Badge label={progressLabel} tone={complete ? 'ok' : 'none'} />
      </span>
    </Stack>
    {slots.replace.length + slots.add.length > CORRECTION_MAX_FILES && <p role="alert" className="ex-correction-document__limit">Los documentos solicitados superan el máximo de {CORRECTION_MAX_FILES} archivos por subsanación.</p>}
    {visible.map((slot) => {
      const original = slot.action === 'REPLACE' ? currentFiles.find((file) => file.id === slot.document.fileId) : undefined
      const blocked = slot.action === 'REPLACE' && (slot.document.superseded || !original?.current)
      const file = slot.file
      const baseName = slot.action === 'REPLACE' ? slot.document.name : slot.name
      const name = slot.action === 'REPLACE' && original?.documentName
        ? displayNames.get(original.id) ?? original.documentName
        : baseName
      const fileError = file ? validateCorrectionEntries({
        entries: draftFilesToEntries([file]), requiresFiles: false, currentFiles,
        attachedDocuments: [...attachedDocuments], reservations,
      }) : null
      const slotError = errors[slot.key] ?? fileError
      const documentName = names[slot.key] ?? file?.documentName ?? name
      const state = blocked || slotError ? 'crit' : file ? 'ok' : 'none'
      const stateLabel = state === 'crit' ? 'Error' : file ? 'Cargado' : 'Pendiente'
      return <Stack as="section" gap={2} key={slot.key} aria-label={name} aria-busy={uploadingKey === slot.key} className={file === null ? 'ex-surface ex-correction-document' : 'ex-correction-document'}>
        {file === null && <Stack as="div" gap={2} direction="row" align="center" className="ex-correction-document__header">
          <FileVisual name={name} className="ex-correction-document__visual" />
          <h3 className="ex-correction-heading ex-correction-document__title">{name}</h3>
          {slot.action === 'REPLACE' && <span className="ex-correction-document__version">v{slot.document.version}</span>}
          <span className="ex-correction-document__state"><Badge label={stateLabel} tone={state} /></span>
        </Stack>}
        {slot.action === 'REPLACE' && <Stack as="div" gap={2} direction="row" align="center" justify="between" className="ex-correction-document__original">
          <p className="ex-correction-metadata ex-correction-document__original-label">Documento a reemplazar</p>
          {original && <FileViewButton label="Ver original" ariaLabel={`Ver original de ${slot.document.name}`} name={original.originalName} variant="ghost" className="ex-correction-document__view" load={() => downloadProtocolFile(protocolId, original.id, scope)} />}
        </Stack>}
        {blocked && <p role="alert" className="ex-correction-error">El documento original ya no está vigente. No se puede reemplazar; solicita revisar la observación.</p>}
        {slot.action === 'ADD' && slot.name === 'Documento nuevo' && <label className="ex-correction-document__name">
          Nombre del documento
          {/* hrl-nativo: Input no reenvía data-slot; se conserva la etiqueta y el control original. */}
          <input data-slot="input" className="hrl-field__control ex-correction-document__input" value={documentName} disabled={inactive || file !== null} onChange={(event) => setNames((current) => ({ ...current, [slot.key]: event.target.value }))} />
        </label>}
        {file
          ? <div aria-live="polite">
            <CorrectionFileRow
              file={file}
              caption={slot.action === 'REPLACE' ? `${name} · v${slot.document.version}` : documentName}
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
            uploadingLabel={`Subiendo «${documentName}»…`}
            pageDragging={dragging}
            label={`Cargar ${name}`}
            prompt={slot.action === 'REPLACE' ? 'Arrastra el archivo corregido o haz clic' : 'Arrastra el documento solicitado o haz clic'}
            description={CORRECTION_FILE_HINT}
            limitMessage="Solo puedes cargar un archivo en esta ranura."
            onFiles={(incoming) => {
              const next = incoming[0]
              if (!next || pending !== null) return
              const open = async () => {
                if (slot.action === 'ADD') {
                  const repeatedLabel = findRepeatedDocument({ name: documentName, type: documentName.trim() }, knownDocuments)
                  if (repeatedLabel && !(await repeated.confirmRepeated(repeatedLabel, 'file'))) return
                }
                setPendingError(null)
                setPending({
                  key: slot.key,
                  file: next,
                  description: baseName,
                  item: slot.action === 'REPLACE'
                    ? { action: 'REPLACE', targetFileId: slot.document.fileId ?? '' }
                    : {
                        action: 'ADD',
                        documentName: documentName.trim(),
                        documentType: documentName.trim(),
                      },
                })
              }
              void open()
            }} />}
        <div aria-live="polite" className="ex-correction-document__feedback">
          {slotError && <p role="alert" className="ex-correction-error">{slotError}</p>}
        </div>
      </Stack>
    })}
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
    {pending && <AttachmentUploadDialog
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
      showDocumentType={false}
      showNameHint={false}
      loadingLabel="Guardando cambios…"
      saving={editSaving}
      error={editError}
      onSubmit={(name) => void submitEdit(name)}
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
