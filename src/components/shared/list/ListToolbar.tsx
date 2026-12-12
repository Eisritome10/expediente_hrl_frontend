import type { JSX, ReactNode, RefObject } from 'react'
import { Button, Icon, IconButton, Stack } from '@hrl/core-ui'

type ListToolbarCount = { total?: number; singular: string; plural: string }

function countText({ total, singular, plural }: ListToolbarCount): string {
  if (total === undefined) return plural.charAt(0).toUpperCase() + plural.slice(1)
  return `${total.toLocaleString('es-PE')} ${total === 1 ? singular : plural}`
}

export function ListToolbar<K extends string>({
  searchRef, search, onSearchChange, searchLabel, placeholder, filters, chips = [], onRemoveChip,
  variant = 'inline', count, actions, onClearAll, hasActiveFilters,
}: {
  searchRef: RefObject<HTMLInputElement | null>
  search: string
  onSearchChange(value: string): void
  searchLabel: string
  placeholder: string
  filters?: ReactNode
  chips?: { key: K; label: string }[]
  onRemoveChip?(key: K): void
  variant?: 'inline' | 'panel'
  count?: ListToolbarCount
  actions?: ReactNode
  onClearAll?(): void
  hasActiveFilters?: boolean
}): JSX.Element {
  const activeFilters = hasActiveFilters ?? (Boolean(search) || chips.length > 0)
  const showClear = Boolean(onClearAll) && activeFilters
  const searchField = (
    <div className="ex-list-toolbar__search">
      <Icon name="sh-search" className="ex-list-toolbar__icon" />
      {/* hrl-nativo: requiere ref, maxLength y tipo search que Input no reenvía. */}
      <input
        ref={searchRef}
        type="search"
        maxLength={150}
        aria-label={searchLabel}
        placeholder={placeholder}
        className="ex-list-toolbar__input"
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
      />
      {search && (
        <IconButton icon="sh-close" aria-label="Limpiar búsqueda" className="ex-list-toolbar__clear"
          onClick={() => { onSearchChange(''); searchRef.current?.focus() }} />
      )}
    </div>
  )

  const chipList = chips.length > 0 && (
    <Stack as="ul" direction="row" wrap gap={2} aria-label="Filtros aplicados" className="ex-list__items">
      {chips.map(({ key, label }) => (
        <li key={key}>
          <Button type="button" size="sm" tone="ghost" aria-label={`Quitar filtro ${label}`}
            onClick={() => onRemoveChip?.(key)}>
            {label}<Icon name="sh-close" />
          </Button>
        </li>
      ))}
    </Stack>
  )

  if (variant === 'panel') {
    return (
      <Stack gap={2} data-slot="list-toolbar" className="ex-list-toolbar ex-list-toolbar--panel">
        <Stack direction="row" align="center" gap={2}
          className={`ex-list__row ex-list-toolbar__panel-row${actions ? '' : ' ex-list-toolbar__panel-row--no-actions'}`}>
          {searchField}
          {filters}
          {actions}
        </Stack>
        {(count || showClear) && (
          <div className="ex-list-toolbar__meta">
            {count ? <span className="ex-list-toolbar__count">{countText(count)}</span> : <span />}
            {showClear && (
              <Button type="button" tone="plain" size="sm" onClick={onClearAll}>Limpiar filtros</Button>
            )}
          </div>
        )}
        {chipList}
      </Stack>
    )
  }

  return (
    <Stack gap={2} data-slot="list-toolbar" className="ex-list-toolbar">
      <Stack direction="row" align="center" gap={2} className="ex-list__row">
        {searchField}
        {filters}
      </Stack>
      {chipList}
    </Stack>
  )
}
