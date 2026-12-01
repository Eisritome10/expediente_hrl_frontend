import { useId, useRef, useState } from 'react'
import { Controller, useFieldArray, useFormContext } from 'react-hook-form'
import { Plus, Trash2 } from 'lucide-react'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { ProtocolFileInput } from '@/features/protocolos/components/ProtocolFileInput'
import { validateProtocolFile } from '@/features/protocolos/components/protocol-file-rules'
import { ATTACHED_DOCUMENTS_MAX, ATTACHED_DOCUMENT_MAX_LENGTH, type ProtocolFormValues } from '@/features/protocolos/schemas/protocol.schema'
import type { useProtocolWizardFiles } from '@/features/protocolos/hooks/useProtocolWizardFiles'

export function ProtocoloDocumentosStep({ wizardFiles }: { wizardFiles: ReturnType<typeof useProtocolWizardFiles> }) {
  const { control } = useFormContext<ProtocolFormValues>()
  const { fields, append, remove } = useFieldArray({ control, name: 'attachedDocuments' })
  const id = useId()
  const selector = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [confirmRemoval, setConfirmRemoval] = useState(false)
  const removeAll = () => {
    wizardFiles.removeProtocolAndAttachments(() => remove())
    setConfirmRemoval(false)
    setError(null)
  }

  return <div className="min-w-0 space-y-6">
    <p role="note" className="bg-warning-soft p-3 text-sm text-warning-foreground">
      Los archivos no se guardan en el borrador y se pierden al salir, cargar otra versión o recargar la página.
    </p>
    <section aria-labelledby={`${id}-protocol`} className="space-y-3">
      <div className="space-y-1">
        <h3 id={`${id}-protocol`} className="text-section font-semibold">Protocolo</h3>
        <p className="text-xs text-muted-foreground">Opcional, recomendado</p>
      </div>
      <ProtocolFileInput slot="protocol" label="Archivo del protocolo" value={wizardFiles.files.protocol}
        onChange={(file) => {
          if (!file && fields.length) setConfirmRemoval(true)
          else wizardFiles.setProtocol(file)
        }} />
    </section>
    <section aria-labelledby={`${id}-attachments`} className="space-y-4">
      <div className="space-y-1">
        <h3 id={`${id}-attachments`} className="text-section font-semibold">Documentos adjuntos</h3>
        <p className="text-xs text-muted-foreground">Opcionales. Sus nombres figurarán en la constancia de ética. Cada adjunto debe tener nombre y archivo.</p>
      </div>
      {!wizardFiles.files.protocol && <p role="status" className="bg-warning-soft p-3 text-sm text-warning-foreground">
        Sube primero el archivo del protocolo para agregar o seleccionar archivos adjuntos.
      </p>}
      {fields.map((field, index) => <div key={field.id} className="min-w-0 space-y-3 bg-muted/40 p-3">
        <Controller control={control} name={`attachedDocuments.${index}.value`}
          render={({ field: input, fieldState }) => <Field data-invalid={Boolean(fieldState.error)}>
            <div className="flex items-center justify-between gap-2">
              <FieldLabel htmlFor={`${id}-name-${index}`}>{`Nombre del documento ${index + 1}`}</FieldLabel>
              <Button type="button" variant="ghost" size="icon" className="min-h-11 min-w-11 text-danger-foreground"
                aria-label={`Quitar adjunto ${index + 1}`} onClick={() => wizardFiles.removeDocument(index, () => remove(index))}>
                <Trash2 aria-hidden="true" />
              </Button>
            </div>
            <Input {...input} value={input.value ?? ''} id={`${id}-name-${index}`} maxLength={ATTACHED_DOCUMENT_MAX_LENGTH}
              aria-invalid={Boolean(fieldState.error)} aria-describedby={fieldState.error ? `${id}-name-error-${index}` : undefined} />
            {fieldState.error && <FieldError id={`${id}-name-error-${index}`}>{fieldState.error.message}</FieldError>}
          </Field>} />
        {wizardFiles.files.protocol && !wizardFiles.files.attachments[index] && <p role="status" className="bg-warning-soft p-3 text-sm text-warning-foreground">
          Falta el archivo de este documento. Selecciona un archivo o quita el adjunto para continuar.
        </p>}
        {wizardFiles.files.protocol && <ProtocolFileInput label={`Archivo del documento ${index + 1}`} value={wizardFiles.files.attachments[index] ?? null}
          onChange={(file) => wizardFiles.setAttachment(index, file)} />}
      </div>)}
      {wizardFiles.files.protocol && <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" variant="outline" className="min-h-11" disabled={fields.length >= ATTACHED_DOCUMENTS_MAX}
            aria-describedby={`${id}-help${error ? ` ${id}-error` : ''}`} onClick={() => selector.current?.click()}>
            <Plus aria-hidden="true" />Agregar adjunto
          </Button>
          <span className="font-mono text-xs tabular-nums">{fields.length} de {ATTACHED_DOCUMENTS_MAX}</span>
        </div>
        <p id={`${id}-help`} className="text-xs text-muted-foreground">JPG, PNG, WebP, PDF, DOCX o TXT, hasta 20 MB.</p>
        <Input ref={selector} type="file" className="sr-only" accept=".jpg,.jpeg,.png,.webp,.pdf,.docx,.txt"
          aria-label="Seleccionar nuevo adjunto" aria-invalid={Boolean(error)}
          aria-describedby={`${id}-help${error ? ` ${id}-error` : ''}`} disabled={fields.length >= ATTACHED_DOCUMENTS_MAX}
          onChange={(event) => {
            const file = event.currentTarget.files?.[0]
            event.currentTarget.value = ''
            if (!file || !wizardFiles.files.protocol) return
            const message = validateProtocolFile(file, 'attachment')
            setError(message)
            if (!message) wizardFiles.addAttachment(file, (row) => append(row, { shouldFocus: true }))
          }} />
        {error && <p id={`${id}-error`} role="alert" className="text-sm text-danger-foreground">{error}</p>}
      </div>}
    </section>
    {confirmRemoval && <ConfirmDialog open onClose={() => setConfirmRemoval(false)} onConfirm={removeAll}
      title="Quitar protocolo y adjuntos" confirmLabel="Quitar protocolo y adjuntos"
      description="También se quitarán todos los documentos adjuntos y sus archivos seleccionados. Esta acción no se puede deshacer." />}
  </div>
}
