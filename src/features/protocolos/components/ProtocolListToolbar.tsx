import type { JSX, RefObject } from 'react'
import { Search, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ProtocolListFiltersPanel } from '@/features/protocolos/components/ProtocolListFiltersPanel'
import { activeFilterChips, removeProtocolFilter, type ProtocolListFilterState } from '@/features/protocolos/components/protocol-list-filters'

export function ProtocolListToolbar({ searchRef, search, onSearchChange, filters, onFiltersChange }: {
  searchRef: RefObject<HTMLInputElement | null>
  search: string
  onSearchChange(value: string): void
  filters: ProtocolListFilterState
  onFiltersChange(next: ProtocolListFilterState): void
}): JSX.Element {
  const chips = activeFilterChips(filters)

  return (
    <div data-slot="protocol-list-toolbar" className="sticky top-12 z-20 -mx-4 flex flex-col gap-2 border-b border-border bg-background/95 px-4 py-2.5 backdrop-blur">
      <div className="flex min-w-0 items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            ref={searchRef}
            type="search"
            maxLength={150}
            aria-label="Buscar protocolo"
            placeholder="Buscar expediente, título o investigador..."
            className="h-8 pr-9 pl-9 [&::-webkit-search-cancel-button]:appearance-none"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
          />
          {search && (
            <Button type="button" variant="ghost" size="icon-xs" aria-label="Limpiar búsqueda"
              className="absolute top-1/2 right-1 -translate-y-1/2"
              onClick={() => { onSearchChange(''); searchRef.current?.focus() }}>
              <X aria-hidden="true" />
            </Button>
          )}
        </div>
        <ProtocolListFiltersPanel value={filters} activeCount={chips.length} onApply={onFiltersChange} />
      </div>
      {chips.length > 0 && (
        <ul aria-label="Filtros aplicados" className="m-0 flex list-none flex-wrap gap-1.5 p-0">
          {chips.map(({ key, label }) => (
            <li key={key}>
              <Button type="button" size="xs" variant="outline" aria-label={`Quitar filtro ${label}`}
                onClick={() => onFiltersChange(removeProtocolFilter(filters, key))}>
                {label}<X aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
