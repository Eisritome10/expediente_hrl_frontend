import { useController, type FieldValues } from 'react-hook-form'
import { MultiCombobox, type MultiComboboxProps } from '../MultiCombobox'
import { FormComboboxField } from './FormCombobox'
import type { FormControlProps } from './FormInput'

export type FormMultiComboboxProps<T extends FieldValues> = FormControlProps<T> &
  Omit<MultiComboboxProps, 'value' | 'onChange' | 'label' | 'disabled'> & { id?: string }

export function FormMultiCombobox<T extends FieldValues>(props: FormMultiComboboxProps<T>) {
  const { field, fieldState } = useController<T>(props)
  const { id, label, hint, description, required, error, options, placeholder, loading, emptyMessage, onCreateNew } = props
  return (
    <FormComboboxField id={id} label={label} hint={hint ?? description} required={required}
      error={fieldState.error?.message ?? error} controlRef={field.ref} onBlur={field.onBlur}>
      <MultiCombobox options={options} value={field.value ?? []} onChange={field.onChange} label={label}
        disabled={field.disabled} placeholder={placeholder} loading={loading}
        emptyMessage={emptyMessage} onCreateNew={onCreateNew} />
    </FormComboboxField>
  )
}
