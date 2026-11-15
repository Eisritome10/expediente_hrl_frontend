import { useLayoutEffect, useRef, useState, type ChangeEvent, type InputHTMLAttributes, type ReactNode } from 'react'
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

type NativeAttributes = Record<string, string | number | boolean | undefined>

/** GAP del kit: no propaga ref, onBlur ni atributos HTML adicionales.
 * El puente conserva foco de RHF y atributos sobre el control real, sin inventar props del kit.
 */
export function FormKitControl({
  controlRef, onBlur, attributes = {}, children,
}: {
  controlRef: (element: HTMLElement | null) => void
  onBlur: () => void
  attributes?: NativeAttributes
  children: ReactNode
}) {
  const wrapper = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const element = wrapper.current?.querySelector<HTMLElement>('input, select, button[role="switch"]')
    controlRef(element ?? null)
    return () => controlRef(null)
  }, [controlRef])

  useLayoutEffect(() => {
    const element = wrapper.current?.querySelector<HTMLElement>('input, select, button[role="switch"]')
    if (!element) return
    for (const [key, value] of Object.entries(attributes)) {
      // Pisar un atributo con el mismo valor que ya tiene reinicia el cursor en
      // algunos navegadores (p. ej. `type` en un input de texto): solo se toca
      // si realmente cambió.
      const next = value === undefined || value === false ? null : value === true ? '' : String(value)
      const current = element.getAttribute(key)
      if (next === null) {
        if (current !== null) element.removeAttribute(key)
      } else if (current !== next) {
        element.setAttribute(key, next)
      }
    }
  })

  return <div ref={wrapper} className="ex-form-control" onBlur={onBlur}>{children}</div>
}

export function FormControlMessages({ error, hint, id }: { error?: string; hint?: ReactNode; id: string }) {
  return (
    <>
      {error && <span id={`${id}-error`} role="alert" className="ex-form-error"><Icon name="sh-crit" size={15} />{error}</span>}
      {hint && <span id={`${id}-hint`} className="ex-form-hint">{hint}</span>}
    </>
  )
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
  const { field, fieldState } = useController<T>(props)
  const {
    label, hint, description, required, error, type = 'text', valueAsNumber = type === 'number',
    id, inputMode, maxLength, minLength, placeholder, autoComplete, autoFocus, readOnly, min, max, step, tabIndex,
  } = props
  // El kit usa texto para números. Conservamos «1.» y «-» mientras se escribe,
  // pero RHF recibe el número, igual que en los formularios actuales.
  const [draft, setDraft] = useState<{ text: string; value: number } | null>(null)
  const value = valueAsNumber && draft && Object.is(draft.value, field.value)
    ? draft.text
    : typeof field.value === 'number' && Number.isNaN(field.value) ? '' : String(field.value ?? '')

  function handleChange(change: string | number | ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const raw = typeof change === 'object' ? change.target.value : change
    if (valueAsNumber) {
      const parsed = String(raw).trim() === '' ? NaN : Number(raw)
      const numeric = Number.isFinite(parsed) ? parsed : NaN
      setDraft({ text: String(raw), value: numeric })
      field.onChange(numeric)
    } else {
      field.onChange(raw)
    }
  }

  return (
    <FormKitControl
      controlRef={field.ref}
      onBlur={field.onBlur}
      attributes={{
        id, inputmode: inputMode ?? (type === 'email' ? 'email' : type === 'number' ? 'decimal' : undefined),
        maxlength: maxLength, minlength: minLength, readonly: readOnly, min, max, step, tabindex: tabIndex,
        // GAP del kit: kind no incluye email, así que el control real queda como texto.
        // No se fuerza `type="email"` a mano: React reafirma su propio `type` en cada
        // commit de un input controlado, y pisarlo reinicia el cursor a 0 en Chrome
        // (se reproduce letra por letra). `inputmode`/`autoComplete` ya alcanzan para
        // el teclado y el autocompletado del navegador.
        'aria-required': required ? 'true' : undefined,
      }}
    >
      <Input
        label={label}
        kind={type === 'email' ? 'text' : type}
        value={value}
        onChange={handleChange}
        hint={hint ?? description}
        error={fieldState.error?.message ?? error}
        required={required}
        disabled={field.disabled}
        placeholder={placeholder}
        autoComplete={autoComplete}
        autoFocus={autoFocus}
      />
    </FormKitControl>
  )
}
