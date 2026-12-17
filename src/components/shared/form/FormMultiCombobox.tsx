import { useId } from 'react'
import { useController, type FieldValues } from 'react-hook-form'
import { MultiCombobox, type MultiComboboxProps } from '@/components/shared/MultiCombobox'
import { FormControlMessages, type FormControlProps } from '@/components/shared/form/FormInput'

export type FormMultiComboboxProps<T extends FieldValues> = FormControlProps<T> &
  Omit<MultiComboboxProps, 'value' | 'onChange' | 'label' | 'disabled'> & { id?: string }

export function FormMultiCombobox<T extends FieldValues>(props: FormMultiComboboxProps<T>) {
  const { field: { ref: controlRef, ...field }, fieldState } = useController<T>(props)
  const generatedId = useId()
  const { id = generatedId, label, hint, description, required, error, options, placeholder, loading, emptyMessage, createLabel, onCreateNew } = props
  const message = fieldState.error?.message ?? error
  const help = hint ?? description
  return (
    <div className="ex-form-field" data-invalid={Boolean(message)} onBlur={(event) => {
      if (!event.currentTarget.contains(event.target)) return
      const trigger = event.currentTarget.querySelector('[data-combobox-trigger]')
      // La apertura mueve el foco al portal; sus eventos también burbujean aquí.
      if (trigger?.getAttribute('aria-expanded') === 'true') return
      if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return
      field.onBlur()
    }}>
      {/* hrl-nativo: etiqueta asociada al trigger; el kit no ofrece este campo compuesto. */}
      <label id={`${id}-label`} htmlFor={id} className="ex-form-label">{label}
        {required && <span data-slot="form-required" aria-hidden="true" className="ex-form-required"> *</span>}
      </label>
      <MultiCombobox id={id} ref={controlRef} aria-labelledby={`${id}-label`}
        aria-required={required ? 'true' : undefined} aria-invalid={message ? 'true' : undefined}
        aria-describedby={[message && `${id}-error`, help && `${id}-hint`].filter(Boolean).join(' ') || undefined}
        options={options} value={field.value ?? []} onChange={field.onChange} label={label}
        disabled={field.disabled} placeholder={placeholder} loading={loading}
        emptyMessage={emptyMessage} createLabel={createLabel} onCreateNew={onCreateNew} />
      <FormControlMessages id={id} error={message} hint={help} />
    </div>
  )
}
