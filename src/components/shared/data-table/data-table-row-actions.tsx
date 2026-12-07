import type { ComponentType } from 'react'
import { DropdownMenu, IconButton, type IconName } from '@hrl/core-ui'

export interface RowAction {
  label: string
  // Puente temporal para los llamadores que aún pasan componentes de icono.
  icon?: IconName | ComponentType<any>
  onSelect(): void
  destructive?: boolean
  disabled?: boolean
}

export interface DataTableRowActionsProps {
  label: string
  actions: RowAction[]
}

export function DataTableRowActions({ label, actions }: DataTableRowActionsProps) {
  if (actions.length === 0) return null
  return <DropdownMenu label={label}
    trigger={<IconButton icon="sh-more" aria-label={label} />}
    items={actions.map(({ label: actionLabel, icon, onSelect, destructive, disabled }, index) => ({
      id: `${actionLabel}-${index}`, label: actionLabel,
      icon: typeof icon === 'string' ? icon : undefined,
      tone: destructive ? 'danger' : undefined, disabled,
      // El kit cierra y devuelve el foco al disparador después de onSelect.
      onSelect: () => { setTimeout(onSelect, 0) },
    }))} />
}
