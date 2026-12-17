import { ComboboxControl, type ComboboxProps } from '@/components/shared/Combobox'
export type { ComboboxOption } from '@/components/shared/Combobox'

export type MultiComboboxProps = Omit<ComboboxProps, 'value' | 'onChange' | 'error'> & {
  value: string[]
  onChange: (ids: string[]) => void
}

export function MultiCombobox({ placeholder = 'Agregar...', ...props }: MultiComboboxProps) {
  return <ComboboxControl {...props} placeholder={placeholder} multiple />
}
