import { useRef } from 'react'
import { MoreHorizontal, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'

export interface RowAction {
  label: string
  icon?: LucideIcon
  onSelect(): void
  destructive?: boolean
  disabled?: boolean
}

export interface DataTableRowActionsProps {
  label: string
  actions: RowAction[]
}

export function DataTableRowActions({ label, actions }: DataTableRowActionsProps) {
  const pendingAction = useRef<(() => void) | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  if (actions.length === 0) return null

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button ref={triggerRef} type="button" variant="ghost" size="icon" aria-label={label}>
          <MoreHorizontal aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" onCloseAutoFocus={(event) => {
        const action = pendingAction.current
        pendingAction.current = null
        if (!action) return
        event.preventDefault()
        triggerRef.current?.focus()
        action()
      }}>
        {actions.map(({ label: actionLabel, icon: Icon, onSelect, destructive, disabled }, index) => (
          <DropdownMenuItem key={`${actionLabel}-${index}`} disabled={disabled}
            variant={destructive ? 'destructive' : 'default'} onSelect={() => { pendingAction.current = onSelect }}>
            {Icon && <Icon aria-hidden="true" />}
            {actionLabel}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
