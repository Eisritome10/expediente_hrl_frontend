import { useId } from 'react'
import { Switch, cx } from '@hrl/core-ui'
import { useController, type FieldValues } from 'react-hook-form'
import { FormKitControl, FormControlMessages, type FormControlProps } from './FormInput'

export type FormSwitchProps<T extends FieldValues> = FormControlProps<T>

export function FormSwitch<T extends FieldValues>(props: FormSwitchProps<T>) {
  const { field, fieldState } = useController<T>(props)
  const id = useId()
  const { label, hint, description, required, error } = props
  const message = fieldState.error?.message ?? error
  const help = hint
  const describedBy = [message && `${id}-error`, help && `${id}-hint`, description && `${id}-description`].filter(Boolean).join(' ') || undefined
  return <div className={cx('ex-form-field', required && 'ex-form-toggle--required')} data-invalid={Boolean(message)} data-disabled={field.disabled}>
    <FormKitControl controlRef={field.ref} onBlur={field.onBlur} data-slot="form-toggle-control"
      attributes={{ id, name: field.name, disabled: field.disabled, required,
        'aria-required': required ? 'true' : undefined, 'aria-invalid': message ? 'true' : undefined, 'aria-describedby': describedBy }}>
      <Switch label={label} checked={Boolean(field.value)}
        description={description ? <span id={`${id}-description`}>{description}</span> : <></>}
        onChange={(checked) => { if (!field.disabled) field.onChange(checked) }} />
    </FormKitControl>
    <FormControlMessages id={id} error={message} hint={help} />
  </div>
}
