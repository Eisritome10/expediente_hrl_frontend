import { useEffect, useState } from 'react'
import { downloadProtocolFile, type ProtocolFilesScope } from '@/api/protocol-files'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { Button, Stack } from '@hrl/core-ui'
import { useCorrectionDraftFiles } from '../../hooks/useCorrectionDraftFiles'
import type { CorrectionDraftFile, ProtocolFile } from '@/types/entities'
import type { CorrectionReservations } from '../correction-submission-files'
import { CORRECTION_MAX_FILES, validateCorrectionEntries } from '../correction-submission-files'
import { groupWizardObservations, wizardDocumentSlots, type WizardObservation } from '../correction-wizard-tasks'
import { draftFilesToEntries } from '../correction-wizard-payload'
import { FileDropZone } from '../FileDropZone'
import { FileViewButton } from '../FilePreviewButton'
import { fileTypeLabel, formatFileSize } from '../protocol-file-rules'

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
  const slots = wizardDocumentSlots(groupWizardObservations(observations), files)
  const visible = mode === 'replace' ? slots.replace : slots.add
  const loaded = visible.filter((slot) => slot.file !== null).length
  const inactive = disabled || docs.busy

  return <Stack gap={5} className="ex-correction-documents">
    <p className="ex-correction-muted">{mode === 'replace'
      ? 'Carga un archivo corregido para cada documento original solicitado.'
      : 'Carga un archivo por cada documento solicitado. El nombre identifica el documento que se agregará.'}</p>
    <p className="ex-correction-muted">JPG, PNG, WebP, PDF, DOCX o TXT, hasta 20 MB por archivo y 100 MB en total.</p>
    <p role="status" aria-live="polite" className="ex-correction-document__count">{loaded} de {visible.length} documentos {mode === 'replace' ? 'reemplazados' : 'agregados'}</p>
    {slots.replace.length + slots.add.length > CORRECTION_MAX_FILES && <p role="alert" className="ex-correction-document__limit">Los documentos solicitados superan el máximo de {CORRECTION_MAX_FILES} archivos por subsanación.</p>}
    {visible.map((slot) => {
      const original = slot.action === 'REPLACE' ? currentFiles.find((file) => file.id === slot.document.fileId) : undefined
      const blocked = slot.action === 'REPLACE' && (slot.document.superseded || !original?.current)
      const file = slot.file
      const name = slot.action === 'REPLACE' ? slot.document.name : slot.name
      const fileError = file ? validateCorrectionEntries({
        entries: draftFilesToEntries([file]), requiresFiles: false, currentFiles,
        attachedDocuments: [...attachedDocuments], reservations,
      }) : null
      const slotError = errors[slot.key] ?? fileError
      const documentName = names[slot.key] ?? file?.documentName ?? name
      return <Stack as="section" gap={3} key={slot.key} aria-label={name} aria-busy={uploadingKey === slot.key} className="ex-correction-document">
        <Stack as="div" gap={2} direction="row" wrap align="center" justify="between" className="ex-correction-document__header">
          <h3 className="ex-correction-heading">{name}</h3>
          <span className="ex-correction-message">{file ? 'Cargado' : 'Pendiente'}</span>
        </Stack>
        {slot.action === 'REPLACE' && <Stack as="div" gap={1} className="ex-correction-document__original">
          <p className="ex-correction-message">Original: {slot.document.name} · v{slot.document.version}</p>
          {original && <FileViewButton label="Ver documento" name={original.originalName} load={() => downloadProtocolFile(protocolId, original.id, scope)} />}
        </Stack>}
        {blocked && <p role="alert" className="ex-correction-error">El documento original ya no está vigente. No se puede reemplazar; solicita revisar la observación.</p>}
        {slot.action === 'ADD' && slot.name === 'Documento nuevo' && <label className="ex-correction-document__name">
          Nombre del documento
          {/* hrl-nativo: Input no reenvía data-slot; se conserva la etiqueta y el control original. */}
          <input data-slot="input" className="hrl-field__control ex-correction-document__input" value={documentName} disabled={inactive || file !== null} onChange={(event) => setNames((current) => ({ ...current, [slot.key]: event.target.value }))} />
        </label>}
        {file && <Stack as="div" gap={2} className="ex-correction-document__files">
          <p className="ex-correction-message">{file.originalName}</p>
          <p className="ex-correction-metadata">{fileTypeLabel(file.originalName)} · {formatFileSize(file.sizeBytes)}</p>
          <Stack as="div" gap={2} direction="row" wrap className="ex-correction-document__actions">
            <FileViewButton label="Ver documento" name={file.originalName} load={docs.loadFile(file)} />
            <Button data-slot="button" type="button" tone="plain" className="ex-correction-remove" disabled={inactive} onClick={() => setRemoving({ key: slot.key, file })}>Quitar</Button>
          </Stack>
          <p className="ex-correction-metadata">Para cambiarlo, quita este archivo y carga su reemplazo.</p>
        </Stack>}
        {!file && <FileDropZone slot="attachment" multiple={false} remainingSlots={1}
          disabled={inactive || blocked || file !== null || files.length >= CORRECTION_MAX_FILES}
          label={`Cargar ${name}`} prompt={slot.action === 'REPLACE' ? 'Arrastra el archivo que lo reemplaza o haz clic' : 'Arrastra el documento solicitado o haz clic'}
          description="Un solo archivo por documento." limitMessage="Solo puedes cargar un archivo en esta ranura."
          onFiles={(incoming) => {
            const next = incoming[0]
            if (!next) return
            setUploadingKey(slot.key)
            setErrors((current) => ({ ...current, [slot.key]: null }))
            void docs.uploadToSlot(next, slot.action === 'REPLACE'
              ? { action: 'REPLACE', targetFileId: slot.document.fileId ?? '' }
              : { action: 'ADD', documentName: documentName.trim() }).then((error) => {
                setErrors((current) => ({ ...current, [slot.key]: error }))
                setUploadingKey(null)
              })
          }} />}
        <div aria-live="polite">
          {uploadingKey === slot.key && <p className="ex-correction-message">Subiendo archivo…</p>}
          {slotError && <p role="alert" className="ex-correction-error">{slotError}</p>}
        </div>
      </Stack>
    })}
    {slots.unassigned.length > 0 && <Stack as="section" gap={2} className="ex-correction-document__files">
      <h3 className="ex-correction-heading">Archivos del borrador anterior</h3>
      <p role="alert" className="ex-correction-message">Estos archivos no corresponden a las ranuras solicitadas. Quítalos y carga los documentos en su ranura antes de continuar.</p>
      {slots.unassigned.map((file) => <Stack as="div" gap={2} key={file.id} className="ex-correction-document__files">
        <p className="ex-correction-message">{file.originalName}</p>
        <FileViewButton label="Ver documento" name={file.originalName} load={docs.loadFile(file)} />
        <Button data-slot="button" type="button" tone="plain" className="ex-correction-remove" disabled={inactive} onClick={() => setRemoving({ key: file.id, file })}>Quitar</Button>
        {errors[file.id] && <p role="alert" className="ex-correction-document__error">{errors[file.id]}</p>}
      </Stack>)}
    </Stack>}
    {removing && <ConfirmDialog open onClose={() => setRemoving(null)} title="Quitar archivo" confirmLabel="Quitar"
      description={`Se quitará «${removing.file.originalName}» del borrador.`}
      onConfirm={() => {
        const target = removing
        setRemoving(null)
        void docs.removeFile(target.file.id).then((error) => setErrors((current) => ({ ...current, [target.key]: error })))
      }} />}
  </Stack>
}
