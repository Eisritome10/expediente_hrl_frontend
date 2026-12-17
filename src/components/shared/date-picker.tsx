import { type ComponentProps, type Ref } from 'react'
import { Input } from '@hrl/core-ui'
import { FormKitControl } from './form/FormInput'
import { formatDisplayDate } from '@/lib/iso-date'

export interface DatePickerProps extends Pick<ComponentProps<'button'>,
  'id' | 'autoFocus' | 'tabIndex' | 'aria-invalid' | 'aria-required' | 'aria-describedby'> {
  value: string
  onChange(value: string): void
  onBlur?(): void
  disabled?: boolean
  readOnly?: boolean
  min?: string
  max?: string
  placeholder?: string
  ref?: Ref<HTMLInputElement>
}

export function DatePicker({
  value, onChange, onBlur, disabled, readOnly, min, max, placeholder = 'Selecciona una fecha', ref, ...props
}: DatePickerProps) {
  return <FormKitControl onBlur={onBlur} controlRef={(element) => {
    const input = element as HTMLInputElement | null
    if (typeof ref === 'function') ref(input)
    else if (ref) ref.current = input
  }} attributes={{ id: props.id, min, max, readonly: readOnly, tabindex: props.tabIndex,
    'aria-invalid': props['aria-invalid'], 'aria-required': props['aria-required'],
    'aria-describedby': props['aria-describedby'], 'aria-readonly': readOnly ? 'true' : undefined,
    'aria-label': props.id ? undefined : value ? `Cambiar fecha: ${formatDisplayDate(value)}` : placeholder,
    'data-slot': 'date-picker-trigger', 'data-form-autofocus': props.autoFocus }}>
    <Input kind="date" label="" labelHidden value={value} disabled={disabled} autoFocus={props.autoFocus}
      onChange={(event) => { if (!disabled && !readOnly) onChange(event.target.value) }} />
  </FormKitControl>
}
