import { useId, useLayoutEffect, useRef, useState, type JSX, type ReactNode } from 'react'
import { Button, Icon, Input, Stack, cx, type IconName } from '@hrl/core-ui'
import { FormDialog } from '@/components/shared/FormDialog'
import { useIsMobileOrTouch } from '@/hooks/useIsDesktop'
import { customOptionText, filterOptions, moveActiveIndex } from '@/lib/selection-list'

export interface SelectionDialogOption {
  id: string
  label: string
  meta?: string
  disabled?: boolean
  actions?: ReactNode
  icon?: IconName
  custom?: boolean
}

export interface SelectionDialogProps {
  title: string
  options: readonly SelectionDialogOption[]
  selectedIds: readonly string[]
  multiple?: boolean
  loading?: boolean
  disabled?: boolean
  emptyMessage?: string
  error?: string | null
  notice?: string | null
  /** Si se pasa: cuando customOptionText(query, labels) no es null, se agrega esta opción al final de la lista. */
  customOption?: (text: string) => SelectionDialogOption | null
  /** Se llama cada vez que cambia la búsqueda (incluido el reinicio tras elegir una opción custom). */
  onQueryChange?(query: string): void
  onToggle(id: string): void
  onClearSelection?(id: string): void
  onCreateNew?(): void
  createLabel?: string
  onClose(): void
}

export function SelectionDialog({
  title, options, selectedIds, multiple = false, loading = false, disabled = false,
  emptyMessage = 'Sin resultados.', error, notice, customOption, onQueryChange, onToggle, onClearSelection,
  onCreateNew, createLabel, onClose,
}: SelectionDialogProps): JSX.Element {
  const isMobileOrTouch = useIsMobileOrTouch()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState<string | null>(null)
  const search = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const listId = useId()
  const blocked = disabled || loading
  const filtered = filterOptions(options, query)
  if (customOption) {
    const text = customOptionText(query, options.map((option) => option.label))
    const option = text === null ? null : customOption(text)
    if (option) filtered.push(option)
  }
  const selectedOptions = selectedIds
    .map((id) => options.find((option) => option.id === id))
    .filter((option): option is SelectionDialogOption => Boolean(option))
  const current = blocked ? undefined : filtered.find((option) => option.id === active) ?? (isMobileOrTouch ? undefined : filtered[0])
  const activeId = current ? `${listId}-${filtered.indexOf(current)}` : undefined

  useLayoutEffect(() => {
    const input = search.current?.querySelector('input') ?? null
    searchInputRef.current = input
    if (input) {
      if (isMobileOrTouch) input.removeAttribute('data-form-autofocus')
      else input.setAttribute('data-form-autofocus', '')
    }
    // Input no reenvía ref ni los atributos ARIA al control real.
    input?.setAttribute('role', 'combobox')
    input?.setAttribute('aria-label', 'Buscar...')
    input?.setAttribute('aria-expanded', 'true')
    input?.setAttribute('aria-autocomplete', 'list')
    input?.setAttribute('aria-controls', listId)
    if (activeId) input?.setAttribute('aria-activedescendant', activeId)
    else input?.removeAttribute('aria-activedescendant')
    if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: 'nearest' })
  }, [listId, activeId, isMobileOrTouch])

  function select(option: SelectionDialogOption) {
    if (blocked || option.disabled) return
    onToggle(option.id)
    if (option.custom) {
      setQuery('')
      onQueryChange?.('')
      setActive(null)
    }
  }

  const statusMessage = error ?? notice ?? (loading ? 'Cargando...' : filtered.length === 0 ? emptyMessage : '')

  return (
    <div className="ex-form-dialog-host" onClick={(event) => event.stopPropagation()}
      onSubmit={(event) => { event.preventDefault(); event.stopPropagation() }}
      onKeyDown={(event) => {
        if (event.key === 'Enter' && event.target instanceof HTMLInputElement) event.preventDefault()
        event.stopPropagation()
      }}>
      <FormDialog title={title} size="md" onClose={onClose} initialFocus={isMobileOrTouch ? listRef : searchInputRef}
        className={cx('ex-combobox-modal', 'ex-selection-dialog')} bodyClassName="ex-combobox-dialog">
        <Stack gap={3} className="ex-selection-dialog__content">
          {/* hrl-nativo: puente ARIA y teclado al input real; el kit no tiene combobox. */}
          <div ref={search} onKeyDown={(event) => {
            if (!(event.target instanceof HTMLInputElement) || event.nativeEvent.isComposing || blocked) return
            const index = current ? filtered.indexOf(current) : -1
            if (event.key === 'Enter') {
              event.preventDefault()
              if (current) select(current)
              return
            }
            if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' && event.key !== 'Home' && event.key !== 'End') return
            event.preventDefault()
            const next = moveActiveIndex(event.key, index, filtered.length)
            setActive(filtered[next]?.id ?? null)
          }}>
            <Input autoFocus={!isMobileOrTouch} label="Buscar..." labelHidden searchIcon placeholder="Buscar..." value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setActive(null)
                onQueryChange?.(event.target.value)
              }} disabled={disabled} />
          </div>
          {!multiple && selectedOptions.length > 0 && <Stack direction="row" align="center" gap={2}
            data-slot="combobox-selection" className="ex-combobox-selection">
            <span data-slot="combobox-selected-label" className="ex-combobox-value">{selectedOptions[0].label}</span>
            {onClearSelection && <Button tone="plain" size="sm" icon="sh-close" disabled={blocked}
              onClick={() => onClearSelection(selectedOptions[0].id)}
              onKeyDown={(event) => { if (event.key === 'Enter') event.stopPropagation() }}>Quitar</Button>}
          </Stack>}
          <p className="ex-combobox-heading">Disponibles</p>
          {/* hrl-nativo: el kit no ofrece listbox ni opciones con foco virtual. */}
          <div ref={listRef} tabIndex={-1} id={listId} role="listbox" aria-label={title} aria-busy={loading}
            aria-disabled={blocked} aria-multiselectable={multiple || undefined} className="ex-combobox-options">
            {!loading && filtered.map((option, index) => <Stack key={option.id} direction="row" align="center" gap={2}
              id={`${listId}-${index}`} role="option" aria-selected={current?.id === option.id}
              aria-checked={selectedIds.includes(option.id)} aria-disabled={blocked || option.disabled || undefined}
              className="ex-combobox-option" onMouseDown={(event) => event.preventDefault()} onClick={() => select(option)}>
              <span data-slot="combobox-option-text" className="ex-combobox-option-text">
                <span data-slot="combobox-option-label" className="ex-combobox-option-label ex-selection-dialog__option-label">
                  {option.icon && <Icon name={option.icon} size={16} />}
                  {option.label}
                </span>
                {option.meta && <span data-slot="combobox-option-meta" className="ex-combobox-meta">{option.meta}</span>}
              </span>
              {option.actions && <span data-slot="combobox-option-actions" className="ex-selection-dialog__option-actions">{option.actions}</span>}
              {selectedIds.includes(option.id) && <Icon name="sh-check" size={16} />}
            </Stack>)}
          </div>
          <div data-slot="combobox-status" role="status"
            className={cx('ex-combobox-status', 'ex-selection-dialog__status',
              error ? 'ex-selection-dialog__status--error' : notice ? 'ex-selection-dialog__status--notice' : undefined)}>
            {statusMessage}
          </div>
          <Stack direction="row" wrap align="center" gap={2} data-slot="combobox-footer"
            className="ex-combobox-footer ex-selection-dialog__footer">
            {onCreateNew && <Button tone="ghost" size="sm" icon="sh-plus" disabled={blocked}
              className="ex-selection-dialog__create"
              aria-label={createLabel ?? `Crear nuevo ${title}`}
              onClick={() => { if (blocked) return; onCreateNew() }}>{createLabel ?? 'Crear nuevo'}</Button>}
            {multiple && <span data-slot="combobox-selection-heading" className="ex-combobox-heading ex-selection-dialog__count">
              Seleccionados (<span data-slot="combobox-count" className="ex-combobox-count">{selectedIds.length}</span>)
            </span>}
            {multiple
              ? <Button size="sm" tone="cta" className="ex-combobox-done" onClick={onClose}>Listo</Button>
              : <Button size="sm" tone="ghost" onClick={onClose}>Cancelar</Button>}
          </Stack>
        </Stack>
      </FormDialog>
    </div>
  )
}
