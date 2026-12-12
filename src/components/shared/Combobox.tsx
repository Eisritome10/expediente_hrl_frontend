import { useEffect, useId, useMemo, useRef, useState, type AriaAttributes, type Ref } from 'react'
import { Badge, Button, Icon, IconButton, Stack, cx } from '@hrl/core-ui'
import { SelectionDialog } from '@/components/shared/SelectionDialog'
import { sortByLabel } from '@/lib/sort'
import { toggleSelection } from '@/lib/selection-list'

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
  const [open, setOpen] = useState(false)
  const pendingCreate = useRef<(() => void) | null>(null)
  const valueId = useId()
  const sortedOptions = useMemo(() => sortByLabel(options), [options])
  const selected = value.map((item) => sortedOptions.find((option) => option.id === item))
    .filter((option): option is ComboboxOption => Boolean(option))
  const blocked = disabled || loading
  const title = label ?? (multiple ? 'Agregar elementos' : 'Seleccionar una opción')
  const close = () => setOpen(false)

  useEffect(() => {
    if (open || !pendingCreate.current) return
    const create = pendingCreate.current
    pendingCreate.current = null
    // SharedDialogBody restaura el foco en su limpieza antes de abrir el alta.
    setTimeout(create, 0)
  }, [open])

  function remove(optionId: string) {
    if (!blocked) onChange(value.filter((item) => item !== optionId))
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
      onClick={() => setOpen(true)}>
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
    {open && <SelectionDialog
      title={title}
      options={sortedOptions}
      selectedIds={value}
      multiple={multiple}
      loading={loading}
      disabled={disabled}
      emptyMessage={emptyMessage}
      error={error ?? null}
      createLabel={createLabel}
      onCreateNew={onCreateNew ? () => { pendingCreate.current = onCreateNew; close() } : undefined}
      onToggle={(optionId) => {
        if (multiple) onChange(toggleSelection(value, optionId, true))
        else { onChange([optionId]); close() }
      }}
      onClearSelection={remove}
      onClose={close}
    />}
  </>
}
