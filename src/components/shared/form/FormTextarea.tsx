import { useId, type TextareaHTMLAttributes } from 'react'
import { useController, type FieldValues } from 'react-hook-form'
import { FormControlMessages, type FormControlProps } from './FormInput'

export type FormTextareaProps<T extends FieldValues> = FormControlProps<T> & Pick<
  TextareaHTMLAttributes<HTMLTextAreaElement>,
  'id' | 'rows' | 'maxLength' | 'minLength' | 'placeholder' | 'autoComplete' | 'autoFocus' | 'readOnly' | 'inputMode'
>

export function FormTextarea<T extends FieldValues>(props: FormTextareaProps<T>) {
  const { field, fieldState } = useController<T>(props)
  const generatedId = useId()
  const { label, hint, description, required, error, id = generatedId, rows = 3, maxLength, minLength, placeholder, autoComplete, autoFocus, readOnly, inputMode } = props
  const message = fieldState.error?.message ?? error
  const help = hint ?? description
  const describedBy = [message && `${id}-error`, help && `${id}-hint`].filter(Boolean).join(' ') || undefined

  return (
    <div className="ex-form-field">
      <label htmlFor={id} className="ex-form-label">
        {label}{required && <span className="ex-form-required" aria-hidden="true"> *</span>}
      </label>
      {/* hrl-nativo: el kit no tiene Input multilinea */}
      <textarea
        {...field}
        id={id}
        className="ex-form-textarea"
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
      <FormControlMessages id={id} error={message} hint={help} />
    </div>
  )
}
