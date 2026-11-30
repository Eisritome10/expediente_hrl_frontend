import { Controller, useFieldArray, useFormContext } from 'react-hook-form'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Field, FieldLabel, FieldError } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { ATTACHED_DOCUMENTS_MAX, ATTACHED_DOCUMENT_MAX_LENGTH, type ProtocolFormValues } from '@/features/protocolos/schemas/protocol.schema'

export function DocumentosAdjuntadosStep() {
  const { control } = useFormContext<ProtocolFormValues>()
  const { fields, append, remove } = useFieldArray({ control, name: 'attachedDocuments' })

  return (
    <div data-slot="attached-documents-step" className="min-w-0 space-y-4">
      <p data-slot="attached-documents-description" className="text-xs text-muted-foreground">
        Opcional. Agrega los documentos que se adjuntan al protocolo; figurarán en la constancia de ética.
      </p>

      {fields.length === 0 && (
        <p data-slot="attached-documents-empty" className="text-sm">Sin documentos adjuntados.</p>
      )}

      {fields.map((field, i) => (
        <Controller key={field.id} control={control} name={`attachedDocuments.${i}.value`}
          render={({ field: input, fieldState }) => (
            <Field className="grid grid-cols-[minmax(0,1fr)_2rem] items-start gap-x-2 gap-y-1.5"
              data-invalid={Boolean(fieldState.error)} data-disabled={input.disabled}>
              <FieldLabel htmlFor={`attached-document-${i}`} className="col-start-1 row-start-1 text-xs font-medium">
                {`Documento ${i + 1}`}
              </FieldLabel>
              <Input {...input} value={input.value ?? ''} id={`attached-document-${i}`}
                maxLength={ATTACHED_DOCUMENT_MAX_LENGTH} className="col-start-1 row-start-2 h-8 min-w-0"
                aria-invalid={fieldState.error ? true : undefined}
                aria-describedby={fieldState.error ? `attached-document-${i}-error` : undefined} />
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button type="button" variant="ghost" size="icon"
                    className="col-start-2 row-start-2 text-danger-foreground hover:text-danger-foreground"
                    aria-label={`Quitar documento ${i + 1}`} onClick={() => remove(i)}>
                    <Trash2 aria-hidden="true" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Quitar documento</TooltipContent>
              </Tooltip>
              {fieldState.error && (
                <FieldError id={`attached-document-${i}-error`} className="col-start-1 row-start-3 text-xs">
                  {fieldState.error.message}
                </FieldError>
              )}
            </Field>
          )} />
      ))}

      <div data-slot="attached-documents-actions" className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="ghost"
          onClick={() => append({ value: '' }, { shouldFocus: true })}
          disabled={fields.length >= ATTACHED_DOCUMENTS_MAX}>
          <Plus aria-hidden="true" />
          Agregar documento
        </Button>
        <span data-slot="attached-documents-count" className="font-mono text-xs tabular-nums">{fields.length} de {ATTACHED_DOCUMENTS_MAX}</span>
      </div>
    </div>
  )
}
