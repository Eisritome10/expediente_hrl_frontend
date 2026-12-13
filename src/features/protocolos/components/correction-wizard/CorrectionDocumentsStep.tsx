import { useEffect, useState } from 'react'
import { downloadProtocolFile, type ProtocolFilesScope } from '@/api/protocol-files'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { FileVisual } from '@/components/shared/FileVisual'
import { Badge, DropdownMenu, IconButton, Stack } from '@hrl/core-ui'
import { useFileDragActive } from '@/features/protocolos/hooks/useFileDragActive'
import { useRepeatedDocumentConfirm } from '@/features/protocolos/hooks/useRepeatedDocumentConfirm'
import { useCorrectionDraftFiles } from '../../hooks/useCorrectionDraftFiles'
import type { CorrectionDraftFile, ProtocolFile } from '@/types/entities'
import type { CorrectionReservations } from '../correction-submission-files'
import { CORRECTION_MAX_FILES, validateCorrectionEntries } from '../correction-submission-files'
import { groupWizardObservations, wizardDocumentSlots, type WizardObservation } from '../correction-wizard-tasks'
import { draftFilesToEntries } from '../correction-wizard-payload'
import { documentDisplayNames } from '../document-labels'
import { findRepeatedDocument, type RepeatableDocument } from '../document-repeat'
import { FileDropZone } from '../FileDropZone'
import { FileViewButton } from '../FilePreviewButton'
import { fileTypeLabel, formatFileSize } from '../protocol-file-rules'

const CORRECTION_FILE_HINT = 'PDF, DOCX, JPG, PNG, WebP o TXT · 20 MB por archivo · 100 MB en total'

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
  const [removing, setRemoving] = useState<{ key: string; file: CorrectionDraftFile } | null>(null)
  const repeated = useRepeatedDocumentConfirm()
  const slots = wizardDocumentSlots(groupWizardObservations(observations), files)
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
  const dragging = useFileDragActive(!inactive)
  const progressLabel = `${loaded} de ${visible.length} documentos ${mode === 'replace' ? 'reemplazados' : 'agregados'}`

  return <Stack gap={2} className="ex-correction-documents">
    {dragging && <div aria-hidden="true" className="ex-wizard-drag-overlay" />}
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
      return <Stack as="section" gap={2} key={slot.key} aria-label={name} aria-busy={uploadingKey === slot.key} className="ex-surface ex-correction-document">
        <Stack as="div" gap={2} direction="row" align="center" className="ex-correction-document__header">
          <FileVisual name={name} className="ex-correction-document__visual" />
          <h3 className="ex-correction-heading ex-correction-document__title">{name}</h3>
          {slot.action === 'REPLACE' && <span className="ex-correction-document__version">v{slot.document.version}</span>}
          <span className="ex-correction-document__state"><Badge label={stateLabel} tone={state} /></span>
        </Stack>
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
          ? <Stack as="div" gap={2} className="ex-protocolo-files__file ex-correction-document__file" aria-live="polite">
            <Stack as="div" gap={2} direction="row" align="center" className="ex-protocolo-files__file-head">
              <FileVisual name={file.originalName} className="ex-correction-document__file-visual" />
              <Stack as="div" gap={1} className="ex-protocolo-files__body">
                <p className="ex-protocolo-files__name">{file.originalName}</p>
                <p className="ex-protocolo-files__meta">{fileTypeLabel(file.originalName)} · {formatFileSize(file.sizeBytes)}</p>
                <p className="ex-protocolo-sr-only">Para cambiarlo, quita este archivo y carga su reemplazo.</p>
              </Stack>
              <FileViewButton iconOnly label="Ver" ariaLabel={`Ver ${file.originalName}`} name={file.originalName} variant="ghost" className="ex-correction-document__icon" load={docs.loadFile(file)} />
              <DropdownMenu label={`Opciones de ${file.originalName}`} trigger={<IconButton data-slot="button" icon="sh-more" className="ex-correction-document__icon" aria-label={`Opciones de ${file.originalName}`} title={`Opciones de ${file.originalName}`} disabled={inactive} />} items={[{ id: 'remove', label: 'Quitar', icon: 'sh-trash', tone: 'danger', disabled: inactive, onSelect: () => { setTimeout(() => setRemoving({ key: slot.key, file }), 0) } }]} />
            </Stack>
          </Stack>
          : <FileDropZone slot="attachment" multiple={false} remainingSlots={1}
            disabled={inactive || blocked || files.length >= CORRECTION_MAX_FILES}
            uploading={uploadingKey === slot.key}
            uploadingLabel={`Subiendo «${documentName}»…`}
            pageDragging={dragging}
            label={`Cargar ${name}`}
            prompt={slot.action === 'REPLACE' ? 'Arrastra el archivo corregido o haz clic' : 'Arrastra el documento solicitado o haz clic'}
            description={CORRECTION_FILE_HINT}
            limitMessage="Solo puedes cargar un archivo en esta ranura."
            onFiles={(incoming) => {
              const next = incoming[0]
              if (!next) return
              const upload = async () => {
                if (slot.action === 'ADD') {
                  const repeatedLabel = findRepeatedDocument({ name: documentName, type: documentName.trim() }, knownDocuments)
                  if (repeatedLabel && !(await repeated.confirmRepeated(repeatedLabel, 'file'))) return
                }
                setUploadingKey(slot.key)
                setErrors((current) => ({ ...current, [slot.key]: null }))
                const error = await docs.uploadToSlot(next, slot.action === 'REPLACE'
                  ? { action: 'REPLACE', targetFileId: slot.document.fileId ?? '' }
                  : {
                      action: 'ADD',
                      documentName: documentName.trim(),
                      documentType: documentName.trim(),
                    })
                setErrors((current) => ({ ...current, [slot.key]: error }))
                setUploadingKey(null)
              }
              void upload()
            }} />}
        <div aria-live="polite" className="ex-correction-document__feedback">
          {slotError && <p role="alert" className="ex-correction-error">{slotError}</p>}
        </div>
      </Stack>
    })}
    {slots.unassigned.length > 0 && <Stack as="section" gap={2} className="ex-surface ex-correction-document__unassigned">
      <h3 className="ex-correction-heading">Archivos del borrador anterior</h3>
      <p role="alert" className="ex-correction-message">Estos archivos no corresponden a las ranuras solicitadas. Quítalos y carga los documentos en su ranura antes de continuar.</p>
      {slots.unassigned.map((file) => <Stack as="div" gap={2} key={file.id} className="ex-protocolo-files__file ex-correction-document__file">
        <Stack as="div" gap={2} direction="row" align="center" className="ex-protocolo-files__file-head">
          <FileVisual name={file.originalName} className="ex-correction-document__file-visual" />
          <Stack as="div" gap={1} className="ex-protocolo-files__body">
            <p className="ex-protocolo-files__name">{file.originalName}</p>
            <p className="ex-protocolo-files__meta">{fileTypeLabel(file.originalName)} · {formatFileSize(file.sizeBytes)}</p>
          </Stack>
          <FileViewButton iconOnly label="Ver" ariaLabel={`Ver ${file.originalName}`} name={file.originalName} variant="ghost" className="ex-correction-document__icon" load={docs.loadFile(file)} />
          <DropdownMenu label={`Opciones de ${file.originalName}`} trigger={<IconButton data-slot="button" icon="sh-more" className="ex-correction-document__icon" aria-label={`Opciones de ${file.originalName}`} title={`Opciones de ${file.originalName}`} disabled={inactive} />} items={[{ id: 'remove', label: 'Quitar', icon: 'sh-trash', tone: 'danger', disabled: inactive, onSelect: () => { setTimeout(() => setRemoving({ key: file.id, file }), 0) } }]} />
        </Stack>
        {errors[file.id] && <p role="alert" className="ex-correction-error">{errors[file.id]}</p>}
      </Stack>)}
    </Stack>}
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
