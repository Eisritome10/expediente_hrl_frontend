import { useId } from 'react'
import { Switch } from '@hrl/core-ui'
import { useController, type FieldValues } from 'react-hook-form'
import { FormControlMessages, FormKitControl, type FormControlProps } from './FormInput'

export type FormSwitchProps<T extends FieldValues> = FormControlProps<T>

export function FormSwitch<T extends FieldValues>(props: FormSwitchProps<T>) {
  const { field, fieldState } = useController<T>(props)
  const id = useId()
  const { label, hint, description, required, error } = props
  const message = fieldState.error?.message ?? error

  return (
    <div className="ex-form-field">
      <FormKitControl
        controlRef={field.ref}
        onBlur={field.onBlur}
        attributes={{
          disabled: field.disabled, 'aria-required': required ? 'true' : undefined,
          'aria-invalid': message ? 'true' : undefined,
          'aria-describedby': [message && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined,
        }}
      >
        <Switch
          label={required ? `${label} *` : label}
          checked={Boolean(field.value)}
          onChange={(checked) => { if (!field.disabled) field.onChange(checked) }}
          description={description}
          className="ex-form-switch"
        />
      </FormKitControl>
      <FormControlMessages id={id} error={message} hint={hint} />
    </div>
  )
}
