import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Badge, Button, Dialog, Icon, IconButton, Input, Stack } from '@hrl/core-ui'

export interface ComboboxOption {
  id: string
  label: string
  meta?: string
}

export interface ComboboxProps {
  options: ComboboxOption[]
  value: string
  onChange: (id: string) => void
  placeholder?: string
  loading?: boolean
  error?: string
  disabled?: boolean
  emptyMessage?: string
  /** Se usa en el título «Seleccionar {label}». */
  label?: string
  onCreateNew?: () => void
}

function normalize(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
}

export function Combobox({ value, onChange, ...props }: ComboboxProps) {
  return <ComboboxControl {...props} value={[value]} onChange={(ids) => onChange(ids[0] ?? '')} />
}

/** Implementación compartida: el kit no dispone de combobox ni listbox. */
export function ComboboxControl({
  options, value, onChange, multiple = false, placeholder = 'Selecciona una opción',
  loading = false, error, disabled = false, emptyMessage = 'Sin resultados.', label, onCreateNew,
}: Omit<ComboboxProps, 'value' | 'onChange'> & {
  value: string[]
  onChange: (ids: string[]) => void
  multiple?: boolean
}) {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLDivElement>(null)
  const selected = value.map((id) => options.find((option) => option.id === id))
    .filter((option): option is ComboboxOption => Boolean(option))
  const close = useCallback(() => setOpen(false), [])
  const remove = (id: string) => onChange(value.filter((item) => item !== id))
  const title = multiple ? (label ? `Agregar ${label}` : 'Agregar elementos')
    : (label ? `Seleccionar ${label}` : 'Seleccionar una opción')

  const chips = (inside: boolean) => (
    <Stack direction="row" wrap gap={2} className="ex-combobox-chips">
      {selected.map((option) => (
        <Badge key={option.id} tone="info" label={
          <Stack direction="row" align="center" gap={1}>
            {/* hrl-nativo: texto del chip, sin equivalente tipográfico en el kit. */}
            <span className="ex-combobox-chip-label">{option.label}</span>
            <IconButton icon="sh-close" aria-label={`Quitar ${option.label}`} disabled={disabled}
              onClick={() => remove(option.id)} />
          </Stack>
        } />
      ))}
      {!inside && (
        <Button tone="link" icon="sh-plus" disabled={disabled} aria-label={label ? `Agregar ${label}` : placeholder}
          aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
          {selected.length === 0 ? placeholder : 'Agregar'}
        </Button>
      )}
    </Stack>
  )

  return (
    // hrl-nativo: referencia al trigger del kit para devolver el foco; Button no declara ref.
    <div ref={trigger} className="ex-combobox">
      {multiple ? chips(false) : (
        <Button tone="plain" className="ex-combobox-trigger" disabled={disabled}
          aria-haspopup="dialog" aria-expanded={open} aria-invalid={error ? true : undefined}
          aria-label={label ? `${label}: ${selected[0]?.label ?? placeholder}` : undefined}
          onClick={() => setOpen(true)}>
          {/* hrl-nativo: valor y marcador de posición del selector sin primitivo equivalente. */}
          <span className="ex-combobox-value" data-placeholder={!selected.length || undefined}>
            {selected[0]?.label ?? placeholder}
          </span>
          <Icon name="sh-chevron-down" size={14} />
        </Button>
      )}
      {open && (
        <Dialog title={title} onClose={close} maxWidth="calc(var(--space-6) * 18)"
          footer={multiple ? <Button onClick={close}>Listo</Button> : undefined}>
          <ComboboxOptions options={options} value={value} multiple={multiple} loading={loading}
            disabled={disabled} emptyMessage={emptyMessage} label={label} onCreateNew={onCreateNew}
            onClose={close} restoreFocus={() => trigger.current?.querySelector<HTMLButtonElement>('button[aria-haspopup="dialog"]')?.focus()}
            onSelect={(id) => {
              if (disabled) return
              onChange(multiple ? [...value, id] : [id])
              if (!multiple) close()
            }}>
            {multiple ? selected.length > 0 && (
              <Stack gap={2}>
                {/* hrl-nativo: encabezado del grupo de chips seleccionados. */}
                <p className="ex-combobox-heading">Seleccionados ({selected.length})</p>
                {chips(true)}
              </Stack>
            ) : selected[0] && (
              <Stack direction="row" align="center" justify="between" gap={3} className="ex-combobox-selection">
                {/* hrl-nativo: texto de la selección actual. */}
                <span className="ex-combobox-value">{selected[0].label}</span>
                <Button tone="link" icon="sh-close" size="sm" disabled={disabled} onClick={() => onChange([])}>Quitar</Button>
              </Stack>
            )}
          </ComboboxOptions>
        </Dialog>
      )}
    </div>
  )
}

function ComboboxOptions({
  options, value, multiple, loading, disabled, emptyMessage, label, onCreateNew, onSelect, onClose, restoreFocus, children,
}: Pick<ComboboxProps, 'options' | 'loading' | 'disabled' | 'emptyMessage' | 'label' | 'onCreateNew'> & {
  value: string[]
  multiple: boolean
  onSelect: (id: string) => void
  onClose: () => void
  restoreFocus: () => void
  children: ReactNode
}) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState<string | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const listId = useId()
  const filtered = useMemo(() => {
    const term = normalize(query)
    return options.filter((option) => (!multiple || !value.includes(option.id)) && (
      !term || normalize(option.label).includes(term) || normalize(option.meta ?? '').includes(term)
    ))
  }, [options, value, multiple, query])
  const current = loading || disabled ? undefined : filtered.find((option) => option.id === active) ?? filtered[0]
  const activeId = current ? `${listId}-${current.id}` : undefined

  useLayoutEffect(() => {
    const input = root.current?.querySelector('input')
    // GAP del kit: Input no propaga ref ni atributos ARIA al control real.
    input?.setAttribute('role', 'combobox')
    input?.setAttribute('aria-expanded', 'true')
    input?.setAttribute('aria-autocomplete', 'list')
    input?.setAttribute('aria-controls', listId)
    if (activeId) input?.setAttribute('aria-activedescendant', activeId)
    else input?.removeAttribute('aria-activedescendant')
    if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: 'nearest' })
  }, [listId, activeId])

  // Conserva los callbacks actuales sin reinstalar la captura ni restaurar foco al cambiar el valor.
  const lifecycle = useRef({ onClose, restoreFocus })
  useLayoutEffect(() => { lifecycle.current = { onClose, restoreFocus } })
  useEffect(() => {
    const dialog = root.current?.closest('[role="dialog"]')
    root.current?.querySelector('input')?.focus()
    const capture = (event: globalThis.KeyboardEvent) => {
      const dialogs = document.querySelectorAll('[role="dialog"][aria-modal="true"], dialog[open]')
      if (dialogs[dialogs.length - 1] !== dialog) return
      // Dialog escucha Esc en window (burbuja): capturarlo aquí evita cerrar el padre.
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        event.stopImmediatePropagation()
        lifecycle.current.onClose()
      } else if (event.key === 'Tab') {
        // El kit no atrapa el foco: Tab permanece en este selector mientras está abierto.
        const controls = dialog?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), [tabindex="0"]')
        const first = controls?.[0]
        const last = controls?.[controls.length - 1]
        if (first && last && (event.shiftKey ? document.activeElement === first : document.activeElement === last)) {
          event.preventDefault()
          const target = event.shiftKey ? last : first
          target.focus()
        }
      }
    }
    document.addEventListener('keydown', capture, true)
    return () => {
      document.removeEventListener('keydown', capture, true)
      lifecycle.current.restoreFocus()
    }
  }, [])

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!(event.target instanceof HTMLInputElement) || event.nativeEvent.isComposing) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!current) return
      const index = filtered.findIndex((option) => option.id === current.id)
      setActive(filtered[(index + (event.key === 'ArrowDown' ? 1 : -1) + filtered.length) % filtered.length].id)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      if (current) onSelect(current.id)
    }
  }

  return (
    // hrl-nativo: puente de teclado y ARIA para el Input del kit y la lista propia.
    <div ref={root} onKeyDown={handleKeyDown}>
      <Stack gap={4}>
        <Input autoFocus label="Buscar..." labelHidden searchIcon placeholder="Buscar..." value={query} disabled={disabled}
          onChange={(event) => { setQuery(event.target.value); setActive(null) }} />
        {children}
        <Stack direction="row" align="center" justify="between" gap={2}>
          {/* hrl-nativo: encabezado específico de opciones disponibles. */}
          {multiple && <p className="ex-combobox-heading">Disponibles</p>}
          {onCreateNew && <Button tone="link" size="sm" icon="sh-plus" disabled={disabled}
            onClick={onCreateNew} aria-label={`Crear nuevo ${label}`}>Crear nuevo</Button>}
        </Stack>
        {/* hrl-nativo: el kit no tiene listbox/option; la búsqueda mantiene el foco y la opción activa. */}
        <div id={listId} role="listbox" aria-label={label ?? 'Disponibles'} aria-multiselectable={multiple || undefined}
          aria-busy={loading} aria-disabled={disabled} className="ex-combobox-options">
          {!loading && filtered.map((option) => (
            <div key={option.id} id={`${listId}-${option.id}`} role="option" aria-selected={value.includes(option.id)}
              aria-disabled={disabled} title={option.meta} data-active={option.id === current?.id || undefined} className="ex-combobox-option"
              onMouseDown={(event) => event.preventDefault()} onMouseMove={() => setActive(option.id)}
              onClick={() => { if (!disabled) onSelect(option.id) }}>
              <span className="ex-combobox-value">{option.label}
                {option.meta && <span className="ex-combobox-meta">{option.meta}</span>}
              </span>
              {multiple ? <Icon name="sh-plus" size={14} /> : value.includes(option.id) && <Icon name="sh-check" size={14} />}
            </div>
          ))}
        </div>
        {/* hrl-nativo: anuncios de carga y lista vacía, sin contraparte en el kit. */}
        <div role="status" className="ex-combobox-status">{loading ? 'Cargando...' : filtered.length === 0 ? emptyMessage : ''}</div>
      </Stack>
    </div>
  )
}
