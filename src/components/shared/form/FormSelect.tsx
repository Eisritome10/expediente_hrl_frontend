import { useId, useRef, useState } from 'react'
import { useController, type FieldValues } from 'react-hook-form'
import { Field, FieldLabel, FieldDescription, FieldError } from '@/components/ui/field'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { FormControlProps } from '@/components/shared/form/FormInput'

export interface SelectOption { value: string | number; label: string; disabled?: boolean }

export type FormSelectProps<T extends FieldValues> = FormControlProps<T> & {
  id?: string
  options: readonly SelectOption[]
  placeholder?: string
  emptyText?: string
}

export function FormSelect<T extends FieldValues>(props: FormSelectProps<T>) {
  const { field: { ref: controlRef, ...field }, fieldState } = useController<T>(props)
  const generatedId = useId()
  const { id = generatedId, label, hint, description, required, error, options, placeholder = 'Selecciona...', emptyText = 'Sin opciones disponibles' } = props
  const [open, setOpen] = useState(false)
  const openRef = useRef(false)
  const message = fieldState.error?.message ?? error
  const help = hint ?? description
  const choices = options.length === 0
    ? [{ value: '', label: emptyText }]
    : options.some((option) => option.value === '')
      ? [...options]
      : [{ value: '', label: placeholder }, ...options]
  const value = options.length === 0 ? '__empty__' : String(field.value ?? '') || '__empty__'

  return (
    <Field className="gap-1.5" data-invalid={Boolean(message)} data-disabled={field.disabled || options.length === 0}>
      <FieldLabel htmlFor={id} className="text-xs font-medium">
        {label}{required && <span data-slot="form-required" aria-hidden="true" className="text-destructive"> *</span>}
      </FieldLabel>
      <Select value={value} open={open} disabled={field.disabled || options.length === 0}
        onOpenChange={(next) => {
          openRef.current = next
          setOpen(next)
        }}
        onValueChange={(next) => {
          // Radix puede emitir '' al actualizar opciones dentro de un formulario.
          if (next === '') return
          field.onChange(next === '__empty__' ? '' : options.find((option) => String(option.value) === next)?.value ?? next)
        }}>
        <SelectTrigger ref={controlRef} id={id} className="h-8 w-full"
          onBlur={() => { if (!openRef.current) field.onBlur() }}
          aria-invalid={message ? true : undefined} aria-required={required || undefined}
          aria-describedby={[message && `${id}-error`, help && `${id}-hint`].filter(Boolean).join(' ') || undefined}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {choices.map((option) => (
            <SelectItem key={String(option.value) || '__empty__'} value={String(option.value) || '__empty__'} disabled={option.disabled}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {message && <FieldError id={`${id}-error`} className="text-xs">{message}</FieldError>}
      {help && <FieldDescription id={`${id}-hint`} className="text-xs text-muted-foreground">{help}</FieldDescription>}
    </Field>
  )
}
