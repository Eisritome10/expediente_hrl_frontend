import type { ReactNode } from 'react'
import { DataTableRowActions, type RowAction } from '@/components/shared/data-table/data-table-row-actions'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

const cardClassName = 'flex min-w-0 scroll-mt-32 flex-col gap-1.5 rounded-none border border-border bg-card p-3.5'

export function EntityCard({ title, kind, details, onOpen, badge, actions = [], actionsLabel = 'Acciones', children }: {
  title: string
  kind?: string
  details?: { label: string; value: ReactNode; wide?: boolean }[]
  onOpen?(): void
  badge?: ReactNode
  actions?: RowAction[]
  actionsLabel?: string
  children?: ReactNode
}) {
  return <article data-slot="entity-card" className={cn(cardClassName, 'relative', onOpen && 'transition-colors hover:border-foreground/30 active:bg-accent/50 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring has-[:focus-visible]:outline-offset-2')}>
    {kind && <p className="text-2xs uppercase text-muted-foreground">{kind}</p>}
    <div className="flex min-w-0 items-center justify-between gap-2">
      <h3 className="min-w-0 line-clamp-2 break-words text-sm font-semibold leading-snug text-foreground">
        {onOpen ? <button data-slot="entity-card-open" type="button"
          className="text-left after:absolute after:inset-0 focus-visible:outline-none"
          onClick={(event) => { event.currentTarget.focus(); onOpen() }}>{title}</button> : title}
      </h3>
      {badge && <div className="shrink-0">{badge}</div>}
      {actions.length > 0 && <div className="relative z-10 shrink-0"><DataTableRowActions label={actionsLabel} actions={actions} /></div>}
    </div>
    {details && <dl className="grid grid-cols-2 gap-x-3 gap-y-2">
      {details.map(({ label, value, wide }) => <div key={label} className={cn('min-w-0', wide && 'col-span-2')}>
        <dt className="text-2xs uppercase text-muted-foreground">{label}</dt>
        <dd className="text-xs break-words">{value}</dd>
      </div>)}
    </dl>}
    {children}
  </article>
}

export function EntityCardSkeleton() {
  return <div data-slot="entity-card-skeleton" aria-hidden="true" className={cardClassName}>
    <Skeleton className="h-3 w-20" />
    <div className="flex items-center justify-between gap-2"><Skeleton className="h-4 w-2/5" /><Skeleton className="h-5 w-20 shrink-0" /></div>
    <div className="grid grid-cols-2 gap-x-3 gap-y-2">
      {[false, false, true].map((wide, index) => <div key={index} className={cn('flex min-w-0 flex-col gap-1', wide && 'col-span-2')}>
        <Skeleton className="h-3 w-16" /><Skeleton className="h-4 w-3/4" />
      </div>)}
    </div>
  </div>
}
