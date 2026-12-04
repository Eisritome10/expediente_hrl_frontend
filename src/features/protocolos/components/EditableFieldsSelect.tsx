import { MultiCombobox } from '@/components/shared/MultiCombobox'
import { Button } from '@/components/ui/button'
import {
  editableFieldOptions,
  suggestedEditableFields,
  unionEditableFields,
} from './protocol-editable-fields'

const LABEL_CLASS = 'text-xs font-medium'

function enabledFieldsLabel(count: number): string {
  if (count === 0) return 'Sin campos habilitados'
  return count === 1 ? '1 campo habilitado' : `${count} campos habilitados`
}

/** Selector de los campos del protocolo que el investigador podrá corregir. */
export function EditableFieldsSelect({
  id,
  value,
  onChange,
  typeName,
  disabled = false,
}: {
  id: string
  value: string[]
  onChange: (fields: string[]) => void
  typeName?: string | null
  disabled?: boolean
}) {
  const suggested = suggestedEditableFields(typeName)
  const options = editableFieldOptions(suggested).map((option) => (
    option.suggested
      ? { id: option.value, label: option.label, meta: 'Sugerido' }
      : { id: option.value, label: option.label }
  ))
  const count = unionEditableFields([value]).length

  return <div className="grid min-w-0 gap-1.5">
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
      <label htmlFor={id} className={LABEL_CLASS}>Habilitar campos editables del protocolo</label>
      {suggested.length > 0 && <Button type="button" variant="ghost" size="xs" disabled={disabled}
        onClick={() => onChange(unionEditableFields([value, suggested]))}>
        Usar campos sugeridos
      </Button>}
    </div>
    <MultiCombobox id={id} label="Habilitar campos editables del protocolo"
      aria-label="Habilitar campos editables del protocolo" options={options} value={value}
      onChange={onChange} placeholder="Agregar campo..." disabled={disabled} />
    <p className="m-0 text-xs text-muted-foreground">
      El investigador solo podrá proponer cambios en estos campos. El tipo de observación solo sugiere; tú eliges.
    </p>
    <p className="m-0 text-xs text-muted-foreground" aria-live="polite">{enabledFieldsLabel(count)}</p>
  </div>
}
