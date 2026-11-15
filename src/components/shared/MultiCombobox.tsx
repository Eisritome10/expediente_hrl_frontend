import { ComboboxControl, type ComboboxProps } from './Combobox'
export type { ComboboxOption } from './Combobox'

export type MultiComboboxProps = Omit<ComboboxProps, 'value' | 'onChange' | 'error'> & {
  value: string[]
  onChange: (ids: string[]) => void
}

export function MultiCombobox({ placeholder = 'Agregar...', ...props }: MultiComboboxProps) {
  return <ComboboxControl {...props} placeholder={placeholder} multiple />
}
