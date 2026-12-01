import type { ReactNode } from 'react'

export function ListHeading({ total, action }: { total?: number; action?: ReactNode }) {
  return <div data-slot="list-heading" className="flex items-center justify-between gap-3">
    <h2 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Listado{total !== undefined ? ` (${total})` : ''}</h2>
    {action}
  </div>
}
