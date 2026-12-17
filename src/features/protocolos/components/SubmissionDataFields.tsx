import { Combobox, type ComboboxOption } from '@/components/shared/Combobox'
import { Stack } from '@hrl/core-ui'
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
      // hrl-nativo: el kit no ofrece textarea con id y maxLength.
      return <textarea className="ex-textarea" id={`${idPrefix}-${field}`} rows={3} maxLength={EDITABLE_TEXT_MAX_LENGTH[field]}
        value={value} disabled={fieldDisabled(field)}
        onChange={(event) => onChange(field, event.target.value)} />
    }
    // hrl-nativo: Input del kit no reenvía el id asociado a la etiqueta existente.
    return <input className="hrl-field__control ex-protocolo-submission__text-control" id={`${idPrefix}-${field}`} value={value} disabled={fieldDisabled(field)}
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
    return <Stack gap={2} className="ex-protocolo-submission__field">
      <Stack direction="row" align="center" gap={2}>
        {/* hrl-nativo: Switch del kit no reenvía id, disabled ni aria-describedby. */}
        <button type="button" role="switch" className="ex-protocolo-submission__switch" id={controlId} aria-checked={!requiresClinicalHistory && draft[field] === true} disabled={fieldDisabled(field)}
          aria-labelledby={`${controlId}-label`} aria-describedby={help ? `${controlId}-help` : undefined}
          onClick={() => onChange(field, !(!requiresClinicalHistory && draft[field] === true))} />
        <label id={`${controlId}-label`} className="ex-form-label" htmlFor={controlId}>{EDITABLE_FIELD_LABELS[field]}</label>
      </Stack>
      {help && <p id={`${controlId}-help`} className="ex-protocolo-submission__help">{help}</p>}
    </Stack>
  }

  function renderField(field: ProtocolEditableField) {
    const kind = EDITABLE_FIELD_KIND[field]
    const control = kind === 'text'
      ? renderTextControl(field)
      : kind === 'line'
        ? renderLineControl(field)
        : renderBooleanControl(field)
    const label = <label className="ex-form-label" htmlFor={`${idPrefix}-${field}`}>{EDITABLE_FIELD_LABELS[field]}</label>

    return <Stack gap={2} key={field}
      className={kind === 'text' && (field === 'title' || field === 'studyDesign')
        ? 'ex-protocolo-submission__long-field'
        : 'ex-protocolo-submission__field'}>
      {kind === 'boolean' ? control : <>{label}{control}</>}
    </Stack>
  }

  return <Stack as="fieldset" gap={4} aria-label="Datos del protocolo a corregir" className="ex-protocolo-submission__fields">
    {EDITABLE_FIELD_GROUPS.map((group) => {
      const groupFields = group.fields.filter((field) => fields.includes(field))
      if (groupFields.length === 0) return null
      return <Stack gap={3} key={group.label} className="ex-protocolo-submission__field-group">
        <h3 className="ex-protocolo-submission__group-heading">{group.label}</h3>
        <div className="ex-protocolo-submission__field-grid">
          {groupFields.map(renderField)}
        </div>
      </Stack>
    })}
  </Stack>
}
