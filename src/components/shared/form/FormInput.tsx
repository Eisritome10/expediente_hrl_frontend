import { useId, useState, useRef, useLayoutEffect, useEffect, type ChangeEvent, type InputHTMLAttributes, type ReactNode } from 'react'
import { Icon, Input } from '@hrl/core-ui'
import { useController, type FieldValues, type Path, type UseControllerProps } from 'react-hook-form'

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

type NativeAttributes = Record<string, string | number | boolean | undefined>
const controlSelector = 'input, select, button[role="switch"]'

/** Puente de atributos y foco para los controles que el kit no reenvía. */
export function FormKitControl({ controlRef, onBlur, attributes = {}, children, password = false, ...props }: {
  controlRef: (element: HTMLElement | null) => void
  onBlur?: () => void
  attributes?: NativeAttributes
  children: ReactNode
  password?: boolean
  'data-slot'?: string
}) {
  const wrapper = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const control = wrapper.current?.querySelector<HTMLElement>(controlSelector)
    controlRef(control ?? null)
    return () => controlRef(null)
  }, [controlRef])
  useLayoutEffect(() => {
    const root = wrapper.current
    const control = root?.querySelector<HTMLElement>(controlSelector)
    if (!root || !control) return
    for (const [key, value] of Object.entries(attributes)) {
      if (key === 'type' || key === 'value') continue
      const next = value === undefined ? null : key.startsWith('aria-') ? String(value)
        : value === false ? null : value === true ? '' : String(value)
      if (next === null) {
        if (control.hasAttribute(key)) control.removeAttribute(key)
      } else if (control.getAttribute(key) !== next) control.setAttribute(key, next)
    }
    root.querySelectorAll('.hrl-field__req').forEach((marker) => {
      if (marker.getAttribute('aria-hidden') !== 'true') marker.setAttribute('aria-hidden', 'true')
      if (marker.getAttribute('data-slot') !== 'form-required') marker.setAttribute('data-slot', 'form-required')
    })
    const error = root.querySelector('.hrl-field__error')
    if (error && error.getAttribute('role') !== 'alert') error.setAttribute('role', 'alert')
    const button = root.querySelector('.hrl-field__ver')
    if (button && control.id && button.getAttribute('aria-controls') !== control.id) button.setAttribute('aria-controls', control.id)
  })
  useEffect(() => {
    if (!password) return
    const button = wrapper.current?.querySelector('.hrl-field__ver')
    if (!button) return
    const update = () => {
      const label = button.getAttribute('aria-pressed') === 'true' ? 'Ocultar contraseña' : 'Mostrar contraseña'
      if (button.getAttribute('aria-label') !== label) button.setAttribute('aria-label', label)
    }
    update()
    const observer = new MutationObserver(update)
    observer.observe(button, { attributes: true, attributeFilter: ['aria-label'] })
    return () => observer.disconnect()
  }, [password])
  return <div {...props} ref={wrapper} className="ex-form-control" onBlur={(event) => {
    if (event.target === wrapper.current?.querySelector(controlSelector)) onBlur?.()
  }}>{children}</div>
}

export function FormControlMessages({ error, hint, id }: { error?: string; hint?: ReactNode; id: string }) {
  return <>
    {error && <span id={`${id}-error`} role="alert" data-slot="field-error" className="ex-form-error"><Icon name="sh-crit" size={15} />{error}</span>}
    {hint && <span id={`${id}-hint`} className="ex-form-hint">{hint}</span>}
  </>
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
  const value = valueAsNumber && draft && Object.is(draft.value, field.value)
    ? draft.text
    : typeof field.value === 'number' && Number.isNaN(field.value) ? '' : String(field.value ?? '')
  const message = fieldState.error?.message ?? error
  const help = hint ?? description
  function handleChange(event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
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
    <FormKitControl controlRef={controlRef} onBlur={field.onBlur} password={type === 'password'} data-slot="form-input-control"
      attributes={{ id, name: field.name, required, readonly: readOnly, maxlength: maxLength, minlength: minLength,
        min, max, step, tabindex: tabIndex, inputmode: inputMode ?? (type === 'number' ? 'decimal' : type === 'email' ? 'email' : undefined),
        'aria-required': required ? 'true' : undefined, 'data-form-autofocus': autoFocus,
        'data-slot': type === 'date' ? 'date-picker-trigger' : undefined }}>
      <Input label={label} kind={type === 'email' ? 'text' : type} value={value} onChange={handleChange}
        hint={help} error={message} required={required} disabled={field.disabled} placeholder={placeholder}
        autoComplete={autoComplete} autoFocus={autoFocus} />
    </FormKitControl>
  )
}
