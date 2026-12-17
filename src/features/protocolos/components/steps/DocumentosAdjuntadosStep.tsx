import { Button, IconButton, Stack } from '@hrl/core-ui'
import { Controller, useFieldArray, useFormContext } from 'react-hook-form'
import { ATTACHED_DOCUMENTS_MAX, ATTACHED_DOCUMENT_MAX_LENGTH, type ProtocolFormValues } from '@/features/protocolos/schemas/protocol.schema'
export function DocumentosAdjuntadosStep() {
  const { control } = useFormContext<ProtocolFormValues>()
  const { fields, append, remove } = useFieldArray({ control, name: 'attachedDocuments' })

  return (
    <Stack gap={4} data-slot="attached-documents-step" className="ex-wizard-step">
      <p data-slot="attached-documents-description" className="ex-wizard-hint">
        Opcional. Agrega los documentos que se adjuntan al protocolo; figurarán en la constancia de ética.
      </p>

      {fields.length === 0 && (
        <p data-slot="attached-documents-empty" className="ex-wizard-description">Sin documentos adjuntados.</p>
      )}

      {fields.map((field, i) => (
        <Controller key={field.id} control={control} name={`attachedDocuments.${i}.value`}
          render={({ field: input, fieldState }) => (
            <Stack gap={2} data-slot="field" className="ex-wizard-document-field"
              data-invalid={Boolean(fieldState.error)} data-disabled={input.disabled}>
              <label data-slot="field-label" htmlFor={`attached-document-${i}`} className="ex-form-label ex-wizard-document-label">
                {`Documento ${i + 1}`}
              </label>
              {/* hrl-nativo: Input no reenvía ref, id, onBlur ni maxLength. */}
              <input {...input} value={input.value ?? ''} id={`attached-document-${i}`}
                maxLength={ATTACHED_DOCUMENT_MAX_LENGTH} className="ex-wizard-input ex-wizard-document-input"
                aria-invalid={fieldState.error ? true : undefined}
                aria-describedby={fieldState.error ? `attached-document-${i}-error` : undefined} />
              {/* hrl-nativo: Tooltip omite controles habilitados; se conserva la ayuda sin añadir un control. */}
              <span className="ex-wizard-document-tooltip">
                <IconButton type="button" icon="sh-trash"
                  className="ex-wizard-document-remove"
                  aria-describedby={`attached-document-${i}-remove-tip`}
                  aria-label={`Quitar documento ${i + 1}`} onClick={() => remove(i)} />
                <span role="tooltip" id={`attached-document-${i}-remove-tip`} className="ex-wizard-document-tooltip__text">Quitar documento</span>
              </span>
              {fieldState.error && (
                <p role="alert" data-slot="field-error" id={`attached-document-${i}-error`} className="ex-wizard-error ex-wizard-document-error">
                  {fieldState.error.message}
                </p>
              )}
            </Stack>
          )} />
      ))}

      <Stack direction="row" align="center" wrap gap={3} data-slot="attached-documents-actions" className="ex-wizard-document-actions">
        <Button type="button" tone="plain" icon="sh-plus" className="ex-wizard-action"
          onClick={() => append({ value: '' }, { shouldFocus: true })}
          disabled={fields.length >= ATTACHED_DOCUMENTS_MAX}>
          Agregar documento
        </Button>
        <span data-slot="attached-documents-count" className="ex-wizard-document-count">{fields.length} de {ATTACHED_DOCUMENTS_MAX}</span>
      </Stack>
    </Stack>
  )
}
