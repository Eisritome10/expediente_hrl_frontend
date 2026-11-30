import { useId, useState, type ChangeEvent, type InputHTMLAttributes, type ReactNode } from 'react'
import { useController, type FieldValues, type Path, type UseControllerProps } from 'react-hook-form'

import { Eye, EyeOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Field, FieldLabel, FieldDescription, FieldError } from '@/components/ui/field'
import { DatePicker } from '@/components/shared/date-picker'
import { cn } from '@/lib/utils'

export type FormControlProps<T extends FieldValues> = UseControllerProps<T> & {
  name: Path<T>
  label: string
  hint?: ReactNode
  description?: ReactNode
  required?: boolean
  error?: string
}

export type FormInputProps<T extends FieldValues> = FormControlProps<T> & Pick<
  InputHTMLAttributes<HTMLInputElement>,
  'id' | 'inputMode' | 'maxLength' | 'minLength' | 'placeholder' | 'autoComplete' | 'autoFocus' | 'readOnly' | 'min' | 'max' | 'step' | 'tabIndex'
> & {
  type?: 'text' | 'email' | 'password' | 'number' | 'date'
  /** Equivale a register(..., { valueAsNumber: true }); vacío o inválido produce NaN. */
  valueAsNumber?: boolean
}

export function FormInput<T extends FieldValues>(props: FormInputProps<T>) {
  const { field: { ref: controlRef, ...field }, fieldState } = useController<T>(props)
  const generatedId = useId()
  const {
    label, hint, description, required, error, type = 'text', valueAsNumber = type === 'number',
    id = generatedId, inputMode, maxLength, minLength, placeholder, autoComplete, autoFocus, readOnly, min, max, step, tabIndex,
  } = props
  // El borrador conserva «1.» y «-» mientras RHF recibe un número o NaN.
  const [draft, setDraft] = useState<{ text: string; value: number } | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const value = valueAsNumber && draft && Object.is(draft.value, field.value)
    ? draft.text
    : typeof field.value === 'number' && Number.isNaN(field.value) ? '' : String(field.value ?? '')
  const message = fieldState.error?.message ?? error
  const help = hint ?? description
  const aria = {
    'aria-invalid': message ? true : undefined,
    'aria-required': required || undefined,
    'aria-describedby': [message && `${id}-error`, help && `${id}-hint`].filter(Boolean).join(' ') || undefined,
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const raw = event.target.value
    if (valueAsNumber) {
      const parsed = raw.trim() === '' ? NaN : Number(raw)
      const numeric = Number.isFinite(parsed) ? parsed : NaN
      setDraft({ text: raw, value: numeric })
      field.onChange(numeric)
    } else {
      field.onChange(raw)
    }
  }

  return (
    <Field className="gap-1.5" data-invalid={Boolean(message)} data-disabled={field.disabled}>
      <FieldLabel htmlFor={id} className="text-xs font-medium">
        {label}{required && <span data-slot="form-required" aria-hidden="true" className="text-destructive"> *</span>}
      </FieldLabel>
      {type === 'date' ? (
        <DatePicker
          {...aria} ref={controlRef} id={id} value={value} onChange={field.onChange} onBlur={field.onBlur}
          disabled={field.disabled} readOnly={readOnly} min={min === undefined ? undefined : String(min)}
          max={max === undefined ? undefined : String(max)} placeholder={placeholder} autoFocus={autoFocus} tabIndex={tabIndex}
        />
      ) : (
        <div data-slot="form-input-control" className="relative">
          <Input
            {...aria} ref={controlRef} id={id} name={field.name} value={value} onChange={handleChange} onBlur={field.onBlur}
            type={type === 'number' ? 'text' : type === 'password' && showPassword ? 'text' : type}
            disabled={field.disabled} required={required} readOnly={readOnly}
            inputMode={inputMode ?? (type === 'number' ? 'decimal' : undefined)}
            maxLength={maxLength} minLength={minLength} placeholder={placeholder} autoComplete={autoComplete}
            autoFocus={autoFocus} min={min} max={max} step={step} tabIndex={tabIndex}
            className={cn('h-8', type === 'password' && 'pr-10')}
          />
          {type === 'password' && (
            <Button type="button" variant="ghost" size="icon" disabled={field.disabled}
              className="absolute top-0 right-0 size-8"
              aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              aria-pressed={showPassword} aria-controls={id}
              onClick={() => setShowPassword((visible) => !visible)}>
              {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
            </Button>
          )}
        </div>
      )}
      {message && <FieldError id={`${id}-error`} className="text-xs">{message}</FieldError>}
      {help && <FieldDescription id={`${id}-hint`} className="text-xs text-muted-foreground">{help}</FieldDescription>}
    </Field>
  )
}
