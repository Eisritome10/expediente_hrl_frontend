import { Button, IconButton, Stack } from '@hrl/core-ui'
import { useId, useState } from 'react'
import { Controller, useFieldArray, useFormContext } from 'react-hook-form'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { FileDropZone } from '@/features/protocolos/components/FileDropZone'
import { AttachmentFilePicker } from '@/features/protocolos/components/AttachmentFilePicker'
import { DraftFileDialog } from '@/features/protocolos/components/DraftFileDialog'
import { DraftFileTile } from '@/features/protocolos/components/DraftFileTile'
import { UploadLoadingBanner } from '@/features/protocolos/components/UploadLoadingBanner'
import { documentNameUpperCase } from '@/features/protocolos/components/document-name'
import { normalizeDocumentName, splitFileName } from '@/features/protocolos/components/protocol-file-rules'
import { useFileDragActive } from '@/features/protocolos/hooks/useFileDragActive'
import { ATTACHED_DOCUMENTS_MAX, ATTACHED_DOCUMENT_MAX_LENGTH, type ProtocolFormValues } from '@/features/protocolos/schemas/protocol.schema'
import type { useWizardDraftFiles } from '@/features/protocolos/hooks/useWizardDraftFiles'
import type { ProtocolDraftFile } from '@/types/entities'

const ATTACHMENT_DESCRIPTION = 'JPG, PNG, WebP, PDF, DOCX o TXT, hasta 20 MB.'

/**
 * Nombre vigente del archivo del borrador sin extensión. El «Nombre del
 * documento» del adjunto puede diferir del nombre original; solo se quita la
 * extensión de documentName cuando coincide con la del archivo original para no
 * duplicarla ni recortar un nombre que legítimamente termina en punto.
 */
function currentDraftFileBaseName(file: ProtocolDraftFile): string {
  const original = splitFileName(file.originalName)
  const documentName = file.documentName?.trim()
  if (!documentName) return original.base
  const current = splitFileName(documentName)
  if (current.extension && original.extension && current.extension.toLowerCase() === original.extension.toLowerCase()) {
    return current.base
  }
  return documentName
}

export function ProtocoloDocumentosStep({ wizardFiles }: { wizardFiles: ReturnType<typeof useWizardDraftFiles> }) {
  const { control } = useFormContext<ProtocolFormValues>()
  const { fields, remove } = useFieldArray({ control, name: 'attachedDocuments' })
  const id = useId()
  const [confirmRemoval, setConfirmRemoval] = useState(false)
  const [removingIndex, setRemovingIndex] = useState<number | null>(null)
  const protocolFile = wizardFiles.files.protocol
  const zonesDisabled = wizardFiles.loading || wizardFiles.loadFailed || wizardFiles.uploading !== null
  const uploadLabel = wizardFiles.uploading ? `Subiendo «${wizardFiles.uploading.name}»…` : undefined
  const reviewing = wizardFiles.reviewing
  const dragging = useFileDragActive(!reviewing && !wizardFiles.uploading && !wizardFiles.loading)
  const removeAll = () => {
    void wizardFiles.removeAll(() => remove())
    setConfirmRemoval(false)
  }
  const attachmentRows = fields.flatMap((field, index) => {
    const file = wizardFiles.files.attachments[index]
    return file ? [{ file, documentName: documentNameUpperCase(file.documentName ?? field.value) }] : []
  })

  return <Stack gap={5} className="ex-wizard-documents">
    {dragging && <div aria-hidden="true" className="ex-wizard-drag-overlay" />}
    <p role="note" className="ex-wizard-draft-note">
      Los archivos se guardan en el borrador del servidor (zona draft) y se conservan hasta 30 días sin actividad. Al registrar el protocolo pasan a su ubicación definitiva.
    </p>
    {wizardFiles.loading && <p role="status" className="ex-wizard-file-progress">Cargando archivos del borrador…</p>}
    {wizardFiles.uploading?.slot === 'protocol' && <UploadLoadingBanner
      label={`Subiendo «${wizardFiles.uploading.name}»…`}
      detail={`Archivo ${wizardFiles.uploading.current} de ${wizardFiles.uploading.total}`}
    />}
    {wizardFiles.loadFailed && <Stack gap={2} className="ex-wizard-details">
      <p role="status" className="ex-wizard-file-warning">No se pudieron cargar los archivos del borrador.</p>
      <Button type="button" tone="ghost" className="ex-wizard-action" onClick={wizardFiles.reload}>Reintentar</Button>
    </Stack>}
    <Stack as="section" gap={3} aria-labelledby={`${id}-protocol`} className="ex-surface ex-wizard-card ex-wizard-section">
      <Stack gap={1} className="ex-wizard-section-heading">
        <h3 id={`${id}-protocol`} className="ex-wizard-heading">Protocolo</h3>
        <p className="ex-wizard-hint">Opcional, recomendado</p>
      </Stack>
      {!protocolFile && <FileDropZone slot="protocol" multiple={false} remainingSlots={1} disabled={zonesDisabled}
        uploading={wizardFiles.uploading?.slot === 'protocol'} uploadingLabel={uploadLabel}
        pageDragging={dragging}
        label="Archivo del protocolo" description="PDF o DOCX, hasta 20 MB."
        onFiles={([file]) => wizardFiles.enqueue('protocol', [file])} />}
      {protocolFile && <DraftFileTile file={protocolFile} removeLabel="Quitar archivo del protocolo"
        busy={wizardFiles.busy} load={wizardFiles.loadFile(protocolFile)}
        onEdit={() => wizardFiles.startEdit(protocolFile)}
        onRemove={() => {
          if (fields.length) setConfirmRemoval(true)
          else void wizardFiles.removeProtocol()
        }} />}
    </Stack>
    <Stack as="section" gap={4} aria-labelledby={`${id}-attachments`} className="ex-surface ex-wizard-card ex-wizard-step">
      <Stack gap={1} className="ex-wizard-section-heading">
        <h3 id={`${id}-attachments`} className="ex-wizard-heading">Documentos adjuntos</h3>
        <p className="ex-wizard-hint">Opcionales. Sus nombres figurarán en la constancia de ética. Cada adjunto debe tener nombre y archivo.</p>
      </Stack>
      {!protocolFile && <p role="status" className="ex-wizard-file-warning">
        Sube primero el archivo del protocolo para agregar o completar los documentos adjuntos.
      </p>}
      <AttachmentFilePicker files={attachmentRows} max={ATTACHED_DOCUMENTS_MAX}
        disabled={zonesDisabled || !protocolFile || fields.length >= ATTACHED_DOCUMENTS_MAX}
        uploading={wizardFiles.uploading?.slot === 'attachment' ? wizardFiles.uploading : null}
        pageDragging={dragging} busy={wizardFiles.busy} description={ATTACHMENT_DESCRIPTION}
        onFiles={(files) => wizardFiles.enqueue('attachment', files)}
        onOpen={(file) => wizardFiles.startEdit(file)}
        onRemove={(file) => {
          const index = wizardFiles.files.attachments.findIndex((item) => item?.id === file.id)
          if (index >= 0) setRemovingIndex(index)
        }} />
      <Stack gap={4} role="list" className="ex-wizard-step">
        {fields.map((field, index) => {
          const file = wizardFiles.files.attachments[index] ?? null
          if (file) return null
          return <Stack gap={3} key={field.id} role="listitem" className="ex-wizard-missing-file">
            <Controller control={control} name={`attachedDocuments.${index}.value`}
              render={({ field: input, fieldState }) => <Stack gap={2} data-slot="field" data-invalid={Boolean(fieldState.error)}>
                <Stack direction="row" align="center" justify="between" gap={2} className="ex-wizard-document-heading">
                  <label data-slot="field-label" className="ex-form-label" htmlFor={`${id}-name-${index}`}>{`Nombre del documento ${index + 1}`}</label>
                  <IconButton type="button" icon="sh-trash" className="ex-wizard-file-remove"
                    aria-label={`Quitar adjunto ${index + 1}`} onClick={() => void wizardFiles.removeAttachment(index, () => remove(index))} />
                </Stack>
                {/* hrl-nativo: Input no reenvía ref, id, onBlur ni maxLength. */}
                <input {...input} className="ex-wizard-input" value={input.value ?? ''} id={`${id}-name-${index}`} maxLength={ATTACHED_DOCUMENT_MAX_LENGTH}
                  onChange={(event) => input.onChange(documentNameUpperCase(event.currentTarget.value))}
                  aria-invalid={Boolean(fieldState.error)} aria-describedby={fieldState.error ? `${id}-name-error-${index}` : undefined} />
                {fieldState.error && <p role="alert" data-slot="field-error" className="ex-wizard-error" id={`${id}-name-error-${index}`}>{fieldState.error.message}</p>}
              </Stack>} />
            <p role="status" className="ex-wizard-file-warning">
              Falta el archivo de este documento. Selecciona un archivo o quita el adjunto para continuar.
            </p>
            <FileDropZone slot="attachment" multiple={false} remainingSlots={1} disabled={zonesDisabled}
              uploading={wizardFiles.uploading?.slot === 'attachment'} uploadingLabel={uploadLabel}
              pageDragging={dragging}
              label={`Archivo del documento ${index + 1}`} description={ATTACHMENT_DESCRIPTION}
              onFiles={([f]) => wizardFiles.enqueue('attachment', [f], index)} />
          </Stack>
        })}
      </Stack>
    </Stack>
    {confirmRemoval && <ConfirmDialog open onClose={() => setConfirmRemoval(false)} onConfirm={removeAll}
      title="Quitar protocolo y adjuntos" confirmLabel="Quitar protocolo y adjuntos"
      description="También se quitarán todos los documentos adjuntos y sus archivos del borrador. Esta acción no se puede deshacer." />}
    {removingIndex !== null && <ConfirmDialog open onClose={() => setRemovingIndex(null)}
      title="Eliminar adjunto" confirmLabel="Eliminar"
      description={`Se quitará «${documentNameUpperCase(wizardFiles.files.attachments[removingIndex]?.documentName ?? fields[removingIndex]?.value ?? '')}» del borrador. Esta acción no se puede deshacer.`}
      onConfirm={() => {
        const index = removingIndex
        setRemovingIndex(null)
        void wizardFiles.removeAttachment(index, () => remove(index))
      }} />}
    {reviewing && <DraftFileDialog key={`${reviewing.id}:${reviewing.documentName ?? ''}:${reviewing.documentType ?? ''}`}
      kind={reviewing.kind}
      fileName={reviewing.originalName} sizeBytes={reviewing.sizeBytes}
      initialName={currentDraftFileBaseName(reviewing)}
      initialDocumentType={reviewing.documentType}
      existingNames={wizardFiles.attachmentNames.filter((name) => normalizeDocumentName(name) !== normalizeDocumentName(reviewing.documentName ?? ''))}
      saving={wizardFiles.saving} error={wizardFiles.dialogError}
      progress={wizardFiles.reviewProgress}
      load={wizardFiles.loadFile(reviewing)}
      onSubmit={(name, documentType) => void wizardFiles.confirmEdit(name, documentType)} onCancel={wizardFiles.cancelEdit}
      onRemove={() => void wizardFiles.deleteReviewing((index) => remove(index))} />}
  </Stack>
}
