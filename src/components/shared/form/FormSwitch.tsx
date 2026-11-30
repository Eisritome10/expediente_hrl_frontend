import { useId } from 'react'
import { useController, type FieldValues } from 'react-hook-form'
import { Switch } from '@/components/ui/switch'
import { Field, FieldLabel, FieldDescription, FieldError } from '@/components/ui/field'
import type { FormControlProps } from '@/components/shared/form/FormInput'

export type FormSwitchProps<T extends FieldValues> = FormControlProps<T>

export function FormSwitch<T extends FieldValues>(props: FormSwitchProps<T>) {
  const { field: { ref: controlRef, ...field }, fieldState } = useController<T>(props)
  const id = useId()
  const { label, hint, description, required, error } = props
  const message = fieldState.error?.message ?? error
  const help = hint
  const describedBy = [message && `${id}-error`, help && `${id}-hint`, description && `${id}-description`].filter(Boolean).join(' ') || undefined

  return (
    <Field className="gap-1.5" data-invalid={Boolean(message)} data-disabled={field.disabled}>
      <div data-slot="form-toggle-control" className="flex min-h-8 items-center gap-2">
        <Switch ref={controlRef} id={id} name={field.name} checked={Boolean(field.value)}
          disabled={field.disabled} required={required} onBlur={field.onBlur}
          onCheckedChange={(checked) => { if (!field.disabled) field.onChange(checked === true) }}
          aria-required={required || undefined} aria-invalid={message ? true : undefined} aria-describedby={describedBy} />
        <FieldLabel htmlFor={id} className="text-xs font-medium">
          {label}{required && <span data-slot="form-required" aria-hidden="true" className="text-destructive"> *</span>}
        </FieldLabel>
      </div>
      {description && <FieldDescription id={`${id}-description`} className="text-xs text-muted-foreground">{description}</FieldDescription>}
      {message && <FieldError id={`${id}-error`} className="text-xs">{message}</FieldError>}
      {help && <FieldDescription id={`${id}-hint`} className="text-xs text-muted-foreground">{help}</FieldDescription>}
    </Field>
  )
}
