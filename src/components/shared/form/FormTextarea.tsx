import { useId, type TextareaHTMLAttributes } from 'react'
import { useController, type FieldValues } from 'react-hook-form'
import type { FormControlProps } from '@/components/shared/form/FormInput'
import { Field, FieldLabel, FieldDescription, FieldError } from '@/components/ui/field'
import { Textarea } from '@/components/ui/textarea'

export type FormTextareaProps<T extends FieldValues> = FormControlProps<T> & Pick<
  TextareaHTMLAttributes<HTMLTextAreaElement>,
  'id' | 'rows' | 'maxLength' | 'minLength' | 'placeholder' | 'autoComplete' | 'autoFocus' | 'readOnly' | 'inputMode'
>

export function FormTextarea<T extends FieldValues>(props: FormTextareaProps<T>) {
  const { field: { ref: controlRef, ...field }, fieldState } = useController<T>(props)
  const generatedId = useId()
  const { label, hint, description, required, error, id = generatedId, rows = 3, maxLength, minLength, placeholder, autoComplete, autoFocus, readOnly, inputMode } = props
  const message = fieldState.error?.message ?? error
  const help = hint ?? description
  const describedBy = [message && `${id}-error`, help && `${id}-hint`].filter(Boolean).join(' ') || undefined

  return (
    <Field className="gap-1.5" data-invalid={Boolean(message)} data-disabled={field.disabled}>
      <FieldLabel htmlFor={id} className="text-xs font-medium">
        {label}{required && <span data-slot="form-required" className="text-destructive" aria-hidden="true"> *</span>}
      </FieldLabel>
      <Textarea
        {...field}
        ref={controlRef}
        id={id}
        className="min-h-8"
        value={String(field.value ?? '')}
        rows={rows}
        maxLength={maxLength}
        minLength={minLength}
        placeholder={placeholder}
        autoComplete={autoComplete}
        autoFocus={autoFocus}
        readOnly={readOnly}
        inputMode={inputMode}
        required={required}
        aria-required={required || undefined}
        aria-invalid={message ? true : undefined}
        aria-describedby={describedBy}
      />
      <FieldError id={`${id}-error`} className="text-xs">{message}</FieldError>
      {help && <FieldDescription id={`${id}-hint`} className="text-xs text-muted-foreground">{help}</FieldDescription>}
    </Field>
  )
}
