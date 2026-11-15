import { useId } from 'react'
import { Checkbox } from '@hrl/core-ui'
import { useController, type FieldValues } from 'react-hook-form'
import { FormControlMessages, FormKitControl, type FormControlProps } from './FormInput'

export type FormCheckboxProps<T extends FieldValues> = FormControlProps<T>

export function FormCheckbox<T extends FieldValues>(props: FormCheckboxProps<T>) {
  const { field, fieldState } = useController<T>(props)
  const id = useId()
  const { label, hint, description, required, error } = props
  const message = fieldState.error?.message ?? error
  const help = hint ?? description

  return (
    <div className="ex-form-field">
      <FormKitControl
        controlRef={field.ref}
        onBlur={field.onBlur}
        attributes={{
          'aria-required': required ? 'true' : undefined, 'aria-invalid': message ? 'true' : undefined,
          'aria-describedby': [message && `${id}-error`, help && `${id}-hint`].filter(Boolean).join(' ') || undefined,
        }}
      >
        <Checkbox label={required ? `${label} *` : label} checked={Boolean(field.value)} onChange={field.onChange} disabled={field.disabled} />
      </FormKitControl>
      <FormControlMessages id={id} error={message} hint={help} />
    </div>
  )
}
