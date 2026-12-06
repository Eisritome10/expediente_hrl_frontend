import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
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
    return <p className="m-0 text-sm text-muted-foreground">No hay datos del protocolo disponibles para editar.</p>
  }

  const proposed = buildProposedData(original, draft, fields)
  const dataError = proposed ? validateProposedDraft(draft, Object.keys(proposed)) : null

  return <div className="grid min-w-0 gap-4">
    {dataError && <Alert variant="destructive">
      <AlertDescription>{dataError}</AlertDescription>
    </Alert>}
    {lineError && <Alert variant="destructive">
      <AlertDescription>
        <p className="m-0">No se pudieron cargar las líneas de investigación.</p>
        {onRetryLines && <Button type="button" variant="ghost" className="min-h-11" onClick={onRetryLines} disabled={disabled}>
          Reintentar
        </Button>}
      </AlertDescription>
    </Alert>}
    <SubmissionDataFields
      idPrefix="correction-data"
      fields={fields}
      draft={draft}
      onChange={onChange}
      lineOptions={lineOptions}
      lineLoading={lineLoading}
      disabled={disabled}
    />
    <p className="m-0 text-sm text-muted-foreground">La edición de datos es opcional. Solo se envían los datos que cambiaste.</p>
  </div>
}
