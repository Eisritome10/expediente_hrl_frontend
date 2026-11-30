import { useId } from 'react'
import { useController, type FieldValues } from 'react-hook-form'
import { Checkbox } from '@/components/ui/checkbox'
import { Field, FieldLabel, FieldDescription, FieldError } from '@/components/ui/field'
import type { FormControlProps } from '@/components/shared/form/FormInput'

export type FormCheckboxProps<T extends FieldValues> = FormControlProps<T>

export function FormCheckbox<T extends FieldValues>(props: FormCheckboxProps<T>) {
  const { field: { ref: controlRef, ...field }, fieldState } = useController<T>(props)
  const id = useId()
  const { label, hint, description, required, error } = props
  const message = fieldState.error?.message ?? error
  const help = hint ?? description
  const describedBy = [message && `${id}-error`, help && `${id}-hint`].filter(Boolean).join(' ') || undefined

  return (
    <Field className="gap-1.5" data-invalid={Boolean(message)} data-disabled={field.disabled}>
      <div data-slot="form-toggle-control" className="flex min-h-8 items-center gap-2">
        <Checkbox ref={controlRef} id={id} name={field.name} checked={Boolean(field.value)}
          disabled={field.disabled} required={required} onBlur={field.onBlur}
          onCheckedChange={(checked) => { if (!field.disabled) field.onChange(checked === true) }}
          aria-required={required || undefined} aria-invalid={message ? true : undefined} aria-describedby={describedBy} />
        <FieldLabel htmlFor={id} className="text-xs font-medium">
          {label}{required && <span data-slot="form-required" aria-hidden="true" className="text-destructive"> *</span>}
        </FieldLabel>
      </div>
      {message && <FieldError id={`${id}-error`} className="text-xs">{message}</FieldError>}
      {help && <FieldDescription id={`${id}-hint`} className="text-xs text-muted-foreground">{help}</FieldDescription>}
    </Field>
  )
}
