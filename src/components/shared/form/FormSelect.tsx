import { useId, useLayoutEffect, useRef } from 'react'
import { Input } from '@hrl/core-ui'
import { useController, type FieldValues } from 'react-hook-form'
import { FormKitControl, type FormControlProps } from './FormInput'

export interface SelectOption { value: string | number; label: string; disabled?: boolean }

export type FormSelectProps<T extends FieldValues> = FormControlProps<T> & {
  id?: string
  options: readonly SelectOption[]
  placeholder?: string
  emptyText?: string
}

export function FormSelect<T extends FieldValues>(props: FormSelectProps<T>) {
  const { field, fieldState } = useController<T>(props)
  const generatedId = useId()
  const { id = generatedId, label, hint, description, required, error, options, placeholder = 'Selecciona...', emptyText = 'Sin opciones disponibles' } = props
  const root = useRef<HTMLDivElement>(null)
  const choices = options.length === 0 ? [{ value: '', label: emptyText }]
    : options.some((option) => option.value === '') ? [...options] : [{ value: '', label: placeholder }, ...options]
  useLayoutEffect(() => {
    root.current?.querySelectorAll('option').forEach((option) => {
      const disabled = Boolean(options.find((item) => String(item.value) === option.value)?.disabled)
      if (option.disabled !== disabled) option.disabled = disabled
    })
  })
  return <div ref={root} className="ex-form-field">
    <FormKitControl controlRef={field.ref} onBlur={field.onBlur}
      attributes={{ id, name: field.name, 'aria-required': required ? 'true' : undefined }}>
      <Input kind="select" label={label} required={required} options={choices} value={String(field.value ?? '')}
        disabled={field.disabled || options.length === 0} error={fieldState.error?.message ?? error} hint={hint ?? description}
        onChange={(event) => {
          const value = event.target.value
          field.onChange(value === '' ? '' : options.find((option) => String(option.value) === value)?.value ?? value)
        }} />
    </FormKitControl>
  </div>
}
