import { useId } from 'react'
import { useController, type FieldValues } from 'react-hook-form'
import { MultiCombobox, type MultiComboboxProps } from '@/components/shared/MultiCombobox'
import { Field, FieldLabel, FieldDescription, FieldError } from '@/components/ui/field'
import type { FormControlProps } from '@/components/shared/form/FormInput'

export type FormMultiComboboxProps<T extends FieldValues> = FormControlProps<T> &
  Omit<MultiComboboxProps, 'value' | 'onChange' | 'label' | 'disabled'> & { id?: string }

export function FormMultiCombobox<T extends FieldValues>(props: FormMultiComboboxProps<T>) {
  const { field: { ref: controlRef, ...field }, fieldState } = useController<T>(props)
  const generatedId = useId()
  const { id = generatedId, label, hint, description, required, error, options, placeholder, loading, emptyMessage, onCreateNew } = props
  const message = fieldState.error?.message ?? error
  const help = hint ?? description
  return (
    <Field className="gap-1.5" data-invalid={Boolean(message)} onBlur={(event) => {
      if (!event.currentTarget.contains(event.target)) return
      const trigger = event.currentTarget.querySelector('[data-combobox-trigger]')
      // La apertura mueve el foco al portal; sus eventos también burbujean aquí.
      if (trigger?.getAttribute('aria-expanded') === 'true') return
      if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return
      field.onBlur()
    }}>
      <FieldLabel id={`${id}-label`} htmlFor={id} className="text-xs font-medium">{label}
        {required && <span data-slot="form-required" aria-hidden="true" className="text-destructive"> *</span>}
      </FieldLabel>
      <MultiCombobox id={id} ref={controlRef} aria-labelledby={`${id}-label`}
        aria-required={required ? 'true' : undefined} aria-invalid={message ? 'true' : undefined}
        aria-describedby={[message && `${id}-error`, help && `${id}-hint`].filter(Boolean).join(' ') || undefined}
        options={options} value={field.value ?? []} onChange={field.onChange} label={label}
        disabled={field.disabled} placeholder={placeholder} loading={loading}
        emptyMessage={emptyMessage} onCreateNew={onCreateNew} />
      {message && <FieldError id={`${id}-error`} className="text-xs">{message}</FieldError>}
      {help && <FieldDescription id={`${id}-hint`} className="text-xs text-muted-foreground">{help}</FieldDescription>}
    </Field>
  )
}
