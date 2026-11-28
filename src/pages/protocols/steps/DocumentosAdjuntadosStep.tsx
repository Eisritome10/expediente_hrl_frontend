import { useFieldArray, useFormContext } from 'react-hook-form'
import { Button, IconButton, Stack, Tooltip } from '@hrl/core-ui'
import { FormInput } from '@/components/shared/form'
import { ATTACHED_DOCUMENTS_MAX, ATTACHED_DOCUMENT_MAX_LENGTH, type ProtocolFormValues } from '@/schemas/protocol.schema'

export function DocumentosAdjuntadosStep() {
  const { control } = useFormContext<ProtocolFormValues>()
  const { fields, append, remove } = useFieldArray({ control, name: 'attachedDocuments' })

  return (
    <Stack gap={4} className="ex-protocol-step">
      {/* hrl-nativo: texto introductorio sin primitivo tipográfico en el kit. */}
      <p className="ex-protocol-step-description">
        Opcional. Agrega los documentos que se adjuntan al protocolo; figurarán en la constancia de ética.
      </p>

      {fields.length === 0 && (
        /* hrl-nativo: estado vacío sin primitivo tipográfico en el kit. */
        <p className="ex-protocol-step-text">Sin documentos adjuntados.</p>
      )}

      {fields.map((field, i) => (
        <Stack key={field.id} direction="row" align="end" gap={2} className="ex-protocol-document-row">
          <Stack className="ex-protocol-document-input">
            <FormInput control={control} name={`attachedDocuments.${i}.value`}
              id={`attached-document-${i}`} label={`Documento ${i + 1}`} maxLength={ATTACHED_DOCUMENT_MAX_LENGTH} />
          </Stack>
          <Tooltip title="Quitar documento" focusable={false}>
            <IconButton type="button" icon="sh-trash" className="ex-catalog-delete" aria-label={`Quitar documento ${i + 1}`}
              onClick={() => remove(i)} />
          </Tooltip>
        </Stack>
      ))}

      <Stack direction="row" align="center" gap={3} wrap>
        <Button type="button" tone="ghost" icon="sh-plus"
          onClick={() => append({ value: '' }, { shouldFocus: true })}
          disabled={fields.length >= ATTACHED_DOCUMENTS_MAX}>
          Agregar documento
        </Button>
        {/* hrl-nativo: contador textual sin primitivo tipográfico en el kit. */}
        <span className="ex-protocol-step-text">{fields.length} de {ATTACHED_DOCUMENTS_MAX}</span>
      </Stack>
    </Stack>
  )
}
