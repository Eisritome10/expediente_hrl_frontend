import { Combobox, type ComboboxOption } from '@/components/shared/Combobox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import type { ResearchLineOptions } from '@/types/entities'
import {
  EDITABLE_FIELD_GROUPS,
  EDITABLE_FIELD_KIND,
  EDITABLE_FIELD_LABELS,
  EDITABLE_TEXT_MAX_LENGTH,
  type EditableValue,
  type EditableValues,
  type ProtocolEditableField,
} from './protocol-editable-fields'

const REVIEW_NOTICE = 'Para exigir revisión de HC, OADI debe tener registrados el monto y el comprobante.'

export function SubmissionDataFields({
  idPrefix,
  fields,
  draft,
  onChange,
  lineOptions,
  lineLoading = false,
  disabled = false,
}: {
  idPrefix: string
  fields: readonly ProtocolEditableField[]
  draft: EditableValues
  onChange: (field: ProtocolEditableField, value: EditableValue) => void
  lineOptions: ResearchLineOptions | undefined
  lineLoading?: boolean
  disabled?: boolean
}) {
  if (fields.length === 0) return null

  // Sin uso de historias clínicas no tiene sentido exigir su revisión ni el certificado.
  const clinicalHistoryOff = draft.usesClinicalHistory === false

  function fieldDisabled(field: ProtocolEditableField): boolean {
    if (disabled) return true
    return clinicalHistoryOff && (field === 'requiresClinicalHistoryReview' || field === 'goodPracticesCertificate')
  }

  function renderTextControl(field: ProtocolEditableField) {
    const value = typeof draft[field] === 'string' ? draft[field] : ''
    if (field === 'title' || field === 'studyDesign') {
      return <Textarea id={`${idPrefix}-${field}`} rows={3} maxLength={EDITABLE_TEXT_MAX_LENGTH[field]}
        value={value} disabled={fieldDisabled(field)}
        onChange={(event) => onChange(field, event.target.value)} />
    }
    return <Input id={`${idPrefix}-${field}`} value={value} disabled={fieldDisabled(field)}
      onChange={(event) => onChange(field, event.target.value)} />
  }

  function renderLineControl(field: ProtocolEditableField) {
    const isHrl = field === 'hrlResearchLineId'
    const options: ComboboxOption[] = ((isHrl ? lineOptions?.hrl : lineOptions?.meta2030) ?? [])
      .map((line) => ({ id: line.id, label: line.name }))
    const value = typeof draft[field] === 'string' ? draft[field] : ''
    return <Combobox id={`${idPrefix}-${field}`} options={options} value={value}
      onChange={(id) => onChange(field, id)} loading={lineLoading} disabled={fieldDisabled(field)}
      placeholder={isHrl ? 'Selecciona la línea HRL' : 'Selecciona la línea Meta 2030'} />
  }

  function renderBooleanControl(field: ProtocolEditableField) {
    const controlId = `${idPrefix}-${field}`
    const requiresClinicalHistory = clinicalHistoryOff
      && (field === 'requiresClinicalHistoryReview' || field === 'goodPracticesCertificate')
    const help = requiresClinicalHistory
      ? 'Requiere que el protocolo use historias clínicas.'
      : field === 'requiresClinicalHistoryReview' ? REVIEW_NOTICE : null
    return <div className="grid min-w-0 gap-1.5">
      <div className="flex min-h-8 items-center gap-2">
        <Switch id={controlId} checked={!requiresClinicalHistory && draft[field] === true} disabled={fieldDisabled(field)}
          aria-describedby={help ? `${controlId}-help` : undefined}
          onCheckedChange={(checked) => onChange(field, checked)} />
        <Label htmlFor={controlId}>{EDITABLE_FIELD_LABELS[field]}</Label>
      </div>
      {help && <p id={`${controlId}-help`} className="text-sm text-muted-foreground">{help}</p>}
    </div>
  }

  function renderField(field: ProtocolEditableField) {
    const kind = EDITABLE_FIELD_KIND[field]
    const control = kind === 'text'
      ? renderTextControl(field)
      : kind === 'line'
        ? renderLineControl(field)
        : renderBooleanControl(field)
    const label = <Label htmlFor={`${idPrefix}-${field}`}>{EDITABLE_FIELD_LABELS[field]}</Label>

    return <div key={field}
      className={kind === 'text' && (field === 'title' || field === 'studyDesign')
        ? 'grid min-w-0 gap-1.5 sm:col-span-2'
        : 'grid min-w-0 gap-1.5'}>
      {kind === 'boolean' ? control : <>{label}{control}</>}
    </div>
  }

  return <fieldset aria-label="Datos del protocolo a corregir" className="grid min-w-0 gap-4">
    {EDITABLE_FIELD_GROUPS.map((group) => {
      const groupFields = group.fields.filter((field) => fields.includes(field))
      if (groupFields.length === 0) return null
      return <div key={group.label} className="grid min-w-0 gap-3">
        <h3 className="text-section font-semibold">{group.label}</h3>
        <div className="grid min-w-0 gap-4 sm:grid-cols-2">
          {groupFields.map(renderField)}
        </div>
      </div>
    })}
  </fieldset>
}
