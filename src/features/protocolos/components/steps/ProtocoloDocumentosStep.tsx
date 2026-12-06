import { useId, useState } from 'react'
import { Controller, useFieldArray, useFormContext } from 'react-hook-form'
import { Trash2 } from 'lucide-react'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { FileDropZone } from '@/features/protocolos/components/FileDropZone'
import { AttachmentFilePicker } from '@/features/protocolos/components/AttachmentFilePicker'
import { DraftFileDialog } from '@/features/protocolos/components/DraftFileDialog'
import { DraftFileTile } from '@/features/protocolos/components/DraftFileTile'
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

  return <div className="min-w-0 space-y-6">
    {dragging && <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-40 bg-black/35 motion-safe:transition-opacity" />}
    <p role="note" className="bg-info-soft p-3 text-sm text-info-foreground">
      Los archivos se guardan en el borrador del servidor (zona draft) y se conservan hasta 30 días sin actividad. Al registrar el protocolo pasan a su ubicación definitiva.
    </p>
    {wizardFiles.loading && <p role="status" className="text-sm text-muted-foreground">Cargando archivos del borrador…</p>}
    {wizardFiles.uploading && <p role="status" className="text-sm text-muted-foreground">
      Subiendo «{wizardFiles.uploading.name}»… ({wizardFiles.uploading.current} de {wizardFiles.uploading.total})
    </p>}
    {wizardFiles.loadFailed && <div className="space-y-2">
      <p role="status" className="bg-warning-soft p-3 text-sm text-warning-foreground">No se pudieron cargar los archivos del borrador.</p>
      <Button type="button" variant="outline" className="min-h-11" onClick={wizardFiles.reload}>Reintentar</Button>
    </div>}
    <section aria-labelledby={`${id}-protocol`} className="space-y-3">
      <div className="space-y-1">
        <h3 id={`${id}-protocol`} className="text-section font-semibold">Protocolo</h3>
        <p className="text-xs text-muted-foreground">Opcional, recomendado</p>
      </div>
      {!protocolFile && <FileDropZone slot="protocol" multiple={false} remainingSlots={1} disabled={zonesDisabled}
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
    </section>
    <section aria-labelledby={`${id}-attachments`} className="space-y-4">
      <div className="space-y-1">
        <h3 id={`${id}-attachments`} className="text-section font-semibold">Documentos adjuntos</h3>
        <p className="text-xs text-muted-foreground">Opcionales. Sus nombres figurarán en la constancia de ética. Cada adjunto debe tener nombre y archivo.</p>
      </div>
      {!protocolFile && <p role="status" className="bg-warning-soft p-3 text-sm text-warning-foreground">
        Sube primero el archivo del protocolo para agregar o completar los documentos adjuntos.
      </p>}
      <AttachmentFilePicker files={attachmentRows} max={ATTACHED_DOCUMENTS_MAX}
        disabled={zonesDisabled || !protocolFile || fields.length >= ATTACHED_DOCUMENTS_MAX}
        pageDragging={dragging} busy={wizardFiles.busy} description={ATTACHMENT_DESCRIPTION}
        onFiles={(files) => wizardFiles.enqueue('attachment', files)}
        onOpen={(file) => wizardFiles.startEdit(file)}
        onRemove={(file) => {
          const index = wizardFiles.files.attachments.findIndex((item) => item?.id === file.id)
          if (index >= 0) setRemovingIndex(index)
        }} />
      <div role="list" className="space-y-4">
        {fields.map((field, index) => {
          const file = wizardFiles.files.attachments[index] ?? null
          if (file) return null
          return <div key={field.id} role="listitem" className="min-w-0 space-y-3 bg-muted/40 p-3">
            <Controller control={control} name={`attachedDocuments.${index}.value`}
              render={({ field: input, fieldState }) => <Field data-invalid={Boolean(fieldState.error)}>
                <div className="flex items-center justify-between gap-2">
                  <FieldLabel htmlFor={`${id}-name-${index}`}>{`Nombre del documento ${index + 1}`}</FieldLabel>
                  <Button type="button" variant="ghost" size="icon" className="min-h-11 min-w-11 text-danger-foreground"
                    aria-label={`Quitar adjunto ${index + 1}`} onClick={() => void wizardFiles.removeAttachment(index, () => remove(index))}>
                    <Trash2 aria-hidden="true" />
                  </Button>
                </div>
                <Input {...input} value={input.value ?? ''} id={`${id}-name-${index}`} maxLength={ATTACHED_DOCUMENT_MAX_LENGTH}
                  onChange={(event) => input.onChange(documentNameUpperCase(event.currentTarget.value))}
                  aria-invalid={Boolean(fieldState.error)} aria-describedby={fieldState.error ? `${id}-name-error-${index}` : undefined} />
                {fieldState.error && <FieldError id={`${id}-name-error-${index}`}>{fieldState.error.message}</FieldError>}
              </Field>} />
            <p role="status" className="bg-warning-soft p-3 text-sm text-warning-foreground">
              Falta el archivo de este documento. Selecciona un archivo o quita el adjunto para continuar.
            </p>
            <FileDropZone slot="attachment" multiple={false} remainingSlots={1} disabled={zonesDisabled}
              pageDragging={dragging}
              label={`Archivo del documento ${index + 1}`} description={ATTACHMENT_DESCRIPTION}
              onFiles={([f]) => wizardFiles.enqueue('attachment', [f], index)} />
          </div>
        })}
      </div>
    </section>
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
    {reviewing && <DraftFileDialog key={`${reviewing.id}:${reviewing.documentName ?? ''}`}
      kind={reviewing.kind}
      fileName={reviewing.originalName} sizeBytes={reviewing.sizeBytes}
      initialName={currentDraftFileBaseName(reviewing)}
      existingNames={wizardFiles.attachmentNames.filter((name) => normalizeDocumentName(name) !== normalizeDocumentName(reviewing.documentName ?? ''))}
      saving={wizardFiles.saving} error={wizardFiles.dialogError}
      progress={wizardFiles.reviewProgress}
      load={wizardFiles.loadFile(reviewing)}
      onSubmit={(name) => void wizardFiles.confirmEdit(name)} onCancel={wizardFiles.cancelEdit}
      onRemove={() => void wizardFiles.deleteReviewing((index) => remove(index))} />}
  </div>
}
