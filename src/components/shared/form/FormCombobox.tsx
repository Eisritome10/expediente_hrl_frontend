import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { useController, type FieldValues } from 'react-hook-form'
import { Combobox, type ComboboxProps } from '../Combobox'
import { FormControlMessages, type FormControlProps } from './FormInput'

export type FormComboboxProps<T extends FieldValues> = FormControlProps<T> &
  Omit<ComboboxProps, 'value' | 'onChange' | 'label' | 'disabled'> & { id?: string }

/** Puente al trigger real: FormKitControl solo busca inputs, selects y switches. */
export function FormComboboxField({
  id: suppliedId, label, hint, required, error, controlRef, onBlur, children,
}: {
  id?: string; label: string; hint?: ReactNode; required?: boolean; error?: string
  controlRef: (element: HTMLElement | null) => void; onBlur: () => void; children: ReactNode
}) {
  const generatedId = useId()
  const id = suppliedId ?? generatedId
  const root = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const trigger = root.current?.querySelector<HTMLButtonElement>('button[aria-haspopup="dialog"]')
    controlRef(trigger ?? null)
    return () => controlRef(null)
  }, [controlRef])
  useLayoutEffect(() => {
    const trigger = root.current?.querySelector<HTMLButtonElement>('button[aria-haspopup="dialog"]')
    if (!trigger) return
    const attributes = {
      id, 'aria-labelledby': `${id}-label`, 'aria-required': required ? 'true' : undefined,
      'aria-invalid': error ? 'true' : undefined,
      'aria-describedby': [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined,
    }
    for (const [key, value] of Object.entries(attributes)) {
      if (value === undefined) trigger.removeAttribute(key)
      else trigger.setAttribute(key, value)
    }
  })
  return (
    // hrl-nativo: etiqueta, mensajes y puente de RHF al botón del combobox propio.
    <div ref={root} className="ex-form-field" onBlur={onBlur}>
      <label id={`${id}-label`} htmlFor={id} className="ex-form-label">{label}
        {required && <span className="ex-form-required"> *</span>}
      </label>
      {children}
      <FormControlMessages id={id} error={error} hint={hint} />
    </div>
  )
}

export function FormCombobox<T extends FieldValues>(props: FormComboboxProps<T>) {
  const { field, fieldState } = useController<T>(props)
  const { id, label, hint, description, required, error, options, placeholder, loading, emptyMessage, onCreateNew } = props
  const message = fieldState.error?.message ?? error
  return (
    <FormComboboxField id={id} label={label} hint={hint ?? description} required={required} error={message}
      controlRef={field.ref} onBlur={field.onBlur}>
      <Combobox options={options} value={field.value ?? ''} onChange={field.onChange} label={label}
        error={message} disabled={field.disabled} placeholder={placeholder} loading={loading}
        emptyMessage={emptyMessage} onCreateNew={onCreateNew} />
    </FormComboboxField>
  )
}
