import type { ChangeEvent } from 'react'
import { Input, type SelectOption } from '@hrl/core-ui'
import { useController, type FieldValues } from 'react-hook-form'
import { FormKitControl, type FormControlProps } from './FormInput'

export type FormSelectProps<T extends FieldValues> = FormControlProps<T> & {
  id?: string
  options: readonly SelectOption[]
  placeholder?: string
  emptyText?: string
}

export function FormSelect<T extends FieldValues>(props: FormSelectProps<T>) {
  const { field, fieldState } = useController<T>(props)
  const { id, label, hint, description, required, error, options, placeholder = 'Selecciona...', emptyText = 'Sin opciones disponibles' } = props
  const choices = options.length === 0
    ? [{ value: '', label: emptyText }]
    : options.some((option) => option.value === '')
      ? [...options]
      : [{ value: '', label: placeholder }, ...options]

  function handleChange(change: string | number | ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const value = typeof change === 'object' ? change.target.value : change
    // El select HTML entrega cadenas: conserva el tipo de las opciones numéricas.
    field.onChange(options.find((option) => String(option.value) === String(value))?.value ?? value)
  }

  return (
    <FormKitControl controlRef={field.ref} onBlur={field.onBlur} attributes={{ id, 'aria-required': required ? 'true' : undefined }}>
      <Input
        kind="select"
        label={label}
        options={choices}
        value={field.value ?? ''}
        onChange={handleChange}
        hint={hint ?? description}
        error={fieldState.error?.message ?? error}
        required={required}
        disabled={field.disabled || options.length === 0}
      />
    </FormKitControl>
  )
}
