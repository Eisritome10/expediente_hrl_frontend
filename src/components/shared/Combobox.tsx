import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type AriaAttributes, type Ref } from 'react'
import { Badge, Button, Icon, IconButton, Input, Stack, cx } from '@hrl/core-ui'
import { FormDialog } from '@/components/shared/FormDialog'
import { useIsMobileOrTouch } from '@/hooks/useIsDesktop'
import { sortByLabel } from '@/lib/sort'

export interface ComboboxOption {
  id: string
  label: string
  meta?: string
}

export interface ComboboxProps extends AriaAttributes {
  options: ComboboxOption[]
  value: string
  onChange: (id: string) => void
  placeholder?: string
  loading?: boolean
  error?: string
  disabled?: boolean
  emptyMessage?: string
  label?: string
  createLabel?: string
  onCreateNew?: () => void
  id?: string
  ref?: Ref<HTMLButtonElement>
}

function normalize(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
}

export function Combobox({ value, onChange, ...props }: ComboboxProps) {
  return <ComboboxControl {...props} value={[value]} onChange={(ids) => onChange(ids[0] ?? '')} />
}

export function ComboboxControl({
  options, value, onChange, multiple = false, placeholder = 'Selecciona una opción',
  loading = false, error, disabled = false, emptyMessage = 'Sin resultados.', label, createLabel, onCreateNew,
  id, ref, ...aria
}: Omit<ComboboxProps, 'value' | 'onChange'> & {
  value: string[]
  onChange: (ids: string[]) => void
  multiple?: boolean
}) {
  const isMobileOrTouch = useIsMobileOrTouch()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState<string | null>(null)
  const search = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const pendingCreate = useRef<(() => void) | null>(null)
  const valueId = useId()
  const listId = useId()
  const sortedOptions = useMemo(() => sortByLabel(options), [options])
  const selected = value.map((id) => sortedOptions.find((option) => option.id === id))
    .filter((option): option is ComboboxOption => Boolean(option))
  const blocked = disabled || loading
  const title = label ?? (multiple ? 'Agregar elementos' : 'Seleccionar una opción')
  const term = normalize(query)
  const filtered = sortedOptions.filter((option) => (
    !term || normalize(option.label).includes(term) || normalize(option.meta ?? '').includes(term)
  ))
  const current = blocked ? undefined : filtered.find((option) => option.id === active) ?? (isMobileOrTouch ? undefined : filtered[0])
  const activeId = current ? `${listId}-${filtered.indexOf(current)}` : undefined
  const close = () => setOpen(false)

  useLayoutEffect(() => {
    if (!open) {
      searchInputRef.current = null
      return
    }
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
  }, [open, listId, activeId, isMobileOrTouch])

  useEffect(() => {
    if (open || !pendingCreate.current) return
    const create = pendingCreate.current
    pendingCreate.current = null
    // SharedDialogBody restaura el foco en su limpieza antes de abrir el alta.
    setTimeout(create, 0)
  }, [open])

  function remove(id: string) {
    if (!blocked) onChange(value.filter((item) => item !== id))
  }
  function select(option: ComboboxOption) {
    if (blocked) return
    onChange(multiple ? (value.includes(option.id) ? value.filter((id) => id !== option.id) : [...value, option.id]) : [option.id])
    if (!multiple) close()
  }
  const trigger = (
    <Button {...aria} id={id} ref={ref} type="button" tone={multiple ? 'plain' : 'ghost'}
      role="combobox" data-combobox-trigger data-combobox-value-id={valueId}
      aria-expanded={open} aria-haspopup="dialog" disabled={disabled}
      aria-invalid={aria['aria-invalid'] ?? (error ? true : undefined)}
      aria-label={aria['aria-label'] ?? (multiple ? (label ? `Agregar ${label}` : placeholder)
        : label ? `${label}: ${selected[0]?.label ?? placeholder}` : undefined)}
      aria-describedby={[aria['aria-describedby'], valueId].filter(Boolean).join(' ')}
      className={cx('ex-combobox-trigger', multiple && 'ex-combobox-trigger--multiple')}
      onClick={() => { setQuery(''); setActive(null); setOpen(true) }}>
      {multiple ? <><Icon name="sh-plus" size={16} />{selected.length ? 'Agregar' : placeholder}</> : <>
        <span data-slot="combobox-value" id={valueId} className="ex-combobox-value" data-placeholder={!selected.length || undefined}>
          {selected[0]?.label ?? placeholder}
        </span><Icon name="sh-chevron-down" size={16} />
      </>}
    </Button>
  )
  return <>
    {multiple ? <Stack direction="row" wrap align="center" gap={1} data-slot="multi-combobox"
      aria-invalid={aria['aria-invalid'] ?? (error ? true : undefined)} className="ex-combobox-chips">
      {selected.map((option) => <Badge key={option.id} tone="none" label={
        <Stack direction="row" align="center" gap={1} className="ex-combobox-chip">
          <span data-slot="combobox-chip-label" className="ex-combobox-chip-label">{option.label}</span>
          <IconButton data-slot="combobox-chip-remove" icon="sh-close" aria-label={`Quitar ${option.label}`}
            disabled={blocked} onClick={() => remove(option.id)}
            onKeyDown={(event) => { if (event.key === 'Enter') event.stopPropagation() }} />
        </Stack>
      } />)}
      {trigger}
      <span data-slot="combobox-value" id={valueId} className="hrl-oculto-visual">
        {selected.length ? selected.map((option) => option.label).join(', ') : placeholder}
      </span>
    </Stack> : trigger}
    {open && <div className="ex-form-dialog-host" onClick={(event) => event.stopPropagation()}
      onSubmit={(event) => { event.preventDefault(); event.stopPropagation() }}
      onKeyDown={(event) => {
        if (event.key === 'Enter' && event.target instanceof HTMLInputElement) event.preventDefault()
        event.stopPropagation()
      }}>
      <FormDialog title={title} size="md" onClose={close} initialFocus={isMobileOrTouch ? listRef : searchInputRef}
        className="ex-combobox-modal" bodyClassName="ex-combobox-dialog">
        <Stack gap={3}>
          {/* hrl-nativo: puente ARIA y teclado al input real; el kit no tiene combobox. */}
          <div ref={search} onKeyDown={(event) => {
            if (!(event.target instanceof HTMLInputElement) || event.nativeEvent.isComposing || blocked) return
            const index = current ? filtered.indexOf(current) : -1
            let next = index
            if (event.key === 'ArrowDown') next = Math.min(index + 1, filtered.length - 1)
            else if (event.key === 'ArrowUp') next = Math.max(index - 1, 0)
            else if (event.key === 'Home') next = 0
            else if (event.key === 'End') next = filtered.length - 1
            else if (event.key === 'Enter') { event.preventDefault(); if (current) select(current); return }
            else return
            event.preventDefault()
            setActive(filtered[next]?.id ?? null)
          }}>
            <Input autoFocus={!isMobileOrTouch} label="Buscar..." labelHidden searchIcon placeholder="Buscar..." value={query}
              onChange={(event) => { setQuery(event.target.value); setActive(null) }} disabled={disabled} />
          </div>
          {!multiple && selected.length > 0 && <Stack direction="row" align="center" gap={2}
            data-slot="combobox-selection" className="ex-combobox-selection">
            <span data-slot="combobox-selected-label" className="ex-combobox-value">{selected[0].label}</span>
            <Button tone="plain" size="sm" icon="sh-close" disabled={blocked} onClick={() => remove(selected[0].id)}
              onKeyDown={(event) => { if (event.key === 'Enter') event.stopPropagation() }}>Quitar</Button>
          </Stack>}
          {multiple && <p className="ex-combobox-heading">Disponibles</p>}
          {/* hrl-nativo: el kit no ofrece listbox ni opciones con foco virtual. */}
          <div ref={listRef} tabIndex={-1} id={listId} role="listbox" aria-label={label ?? 'Disponibles'} aria-busy={loading}
            aria-disabled={blocked} aria-multiselectable={multiple || undefined} className="ex-combobox-options">
            {!loading && filtered.map((option, index) => <Stack key={option.id} direction="row" align="center" gap={2}
              id={`${listId}-${index}`} role="option" aria-selected={current?.id === option.id}
              aria-checked={value.includes(option.id)} aria-disabled={blocked || undefined}
              className="ex-combobox-option" onMouseDown={(event) => event.preventDefault()} onClick={() => select(option)}>
              <span data-slot="combobox-option-text" className="ex-combobox-option-text">
                <span data-slot="combobox-option-label" className="ex-combobox-option-label">{option.label}</span>
                {option.meta && <span data-slot="combobox-option-meta" className="ex-combobox-meta">{option.meta}</span>}
              </span>
              {value.includes(option.id) && <Icon name="sh-check" size={16} />}
            </Stack>)}
            <div data-slot="combobox-status" role="status" className="ex-combobox-status">
              {loading ? 'Cargando...' : filtered.length === 0 ? emptyMessage : ''}
            </div>
          </div>
          {(onCreateNew || multiple) && <Stack direction="row" wrap align="center" gap={2}
            data-slot="combobox-footer" className="ex-combobox-footer">
            {onCreateNew && <Button tone="ghost" size="sm" icon="sh-plus" disabled={blocked}
              aria-label={createLabel ?? (label ? `Crear nuevo ${label}` : 'Crear nuevo')} onClick={() => {
                if (blocked) return
                pendingCreate.current = onCreateNew
                close()
              }}>{createLabel ?? 'Crear nuevo'}</Button>}
            {multiple && <>
              <span data-slot="combobox-selection-heading" className="ex-combobox-heading">
                Seleccionados (<span data-slot="combobox-count" className="ex-combobox-count">{selected.length}</span>)
              </span>
              <Button size="sm" className="ex-combobox-done" onClick={close}>Listo</Button>
            </>}
          </Stack>}
        </Stack>
      </FormDialog>
    </div>}
  </>
}
