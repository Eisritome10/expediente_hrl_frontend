import type { ReactNode, Ref } from 'react'
import { Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

export interface DataTableToolbarProps {
  search?: {
    value: string
    onChange(value: string): void
    label: string
    placeholder: string
    inputRef?: Ref<HTMLInputElement>
  }
  children?: ReactNode
  actions?: ReactNode
}

export function DataTableToolbar({ search, children, actions }: DataTableToolbarProps) {
  const { inputRef, value, onChange, label, placeholder } = search ?? {}
  return (
    <div data-slot="data-table-toolbar" className={cn('grid min-w-0 gap-3',
      search && 'xl:grid-cols-[minmax(0,1fr)_minmax(max-content,1fr)] xl:items-end',
    )}>
      {onChange && (
        <div data-slot="data-table-search" className="relative min-w-0 xl:col-start-1">
          <Search aria-hidden="true" className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
          <Input ref={inputRef} type="search" value={value} onChange={(event) => onChange(event.target.value)}
            aria-label={label} placeholder={placeholder} className="h-8 pl-9" />
        </div>
      )}
      {(children || actions) && <div data-slot="data-table-toolbar-actions" className={cn(
        'flex min-w-0 flex-col items-stretch gap-2 sm:flex-row sm:flex-wrap sm:items-end sm:justify-end [&>*]:min-w-0',
        search && 'xl:col-start-2 xl:flex-nowrap',
      )}>
        {children}
        {actions}
      </div>}
    </div>
  )
}
