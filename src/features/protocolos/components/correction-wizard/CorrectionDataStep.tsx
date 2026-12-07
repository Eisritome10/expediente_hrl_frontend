import { Alert, Button, Stack } from '@hrl/core-ui'
import type { ResearchLineOptions } from '@/types/entities'
import { SubmissionDataFields } from '../SubmissionDataFields'
import { buildProposedData, validateProposedDraft } from '../protocol-editable-fields'
import type {
  EditableValue,
  EditableValues,
  ProtocolEditableField,
} from '../protocol-editable-fields'

export function CorrectionDataStep({ fields, draft, original, onChange, lineOptions, lineLoading = false, lineError = false, onRetryLines, disabled = false }: {
  fields: readonly ProtocolEditableField[]
  draft: EditableValues
  original: EditableValues
  onChange: (field: ProtocolEditableField, value: EditableValue) => void
  lineOptions: ResearchLineOptions | undefined
  lineLoading?: boolean
  lineError?: boolean
  onRetryLines?: () => void
  disabled?: boolean
}) {
  if (fields.length === 0) {
    return <p className="ex-correction-muted">No hay datos del protocolo disponibles para editar.</p>
  }

  const proposed = buildProposedData(original, draft, fields)
  const dataError = proposed ? validateProposedDraft(draft, Object.keys(proposed)) : null

  return <Stack gap={4} className="ex-correction-data">
    {dataError && <div data-slot="alert"><Alert tone="error">
      <span data-slot="alert-description">{dataError}</span>
    </Alert></div>}
    {lineError && <div data-slot="alert"><Alert tone="error" action={onRetryLines && <Button data-slot="button" type="button" tone="plain" className="ex-correction-action" onClick={onRetryLines} disabled={disabled}>
          Reintentar
        </Button>}>
      <span data-slot="alert-description">No se pudieron cargar las líneas de investigación.</span>
    </Alert></div>}
    <SubmissionDataFields
      idPrefix="correction-data"
      fields={fields}
      draft={draft}
      onChange={onChange}
      lineOptions={lineOptions}
      lineLoading={lineLoading}
      disabled={disabled}
    />
    <p className="ex-correction-muted">La edición de datos es opcional. Solo se envían los datos que cambiaste.</p>
  </Stack>
}
