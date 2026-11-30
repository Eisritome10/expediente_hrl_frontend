import { useId, useRef, useState, type AriaAttributes, type Ref } from 'react'
import { Check, ChevronDown, Plus, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { Dialog, DialogClose, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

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
  loading = false, error, disabled = false, emptyMessage = 'Sin resultados.', label, onCreateNew,
  id, ref, ...aria
}: Omit<ComboboxProps, 'value' | 'onChange'> & {
  value: string[]
  onChange: (ids: string[]) => void
  multiple?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const search = useRef<HTMLInputElement>(null)
  const pendingCreate = useRef<(() => void) | null>(null)
  const valueId = useId()
  const selected = value.map((id) => options.find((option) => option.id === id))
    .filter((option): option is ComboboxOption => Boolean(option))
  const blocked = disabled || loading
  const title = label ?? (multiple ? 'Agregar elementos' : 'Seleccionar una opción')
  const term = normalize(query)
  const filtered = options.filter((option) => (
    !term || normalize(option.label).includes(term) || normalize(option.meta ?? '').includes(term)
  ))

  function remove(id: string) {
    if (!blocked) onChange(value.filter((item) => item !== id))
  }

  const chips = () => selected.map((option) => (
    <Badge key={option.id} variant="secondary" className="max-w-full gap-1 py-1">
      <span data-slot="combobox-chip-label" className="min-w-0 truncate">{option.label}</span>
      <button data-slot="combobox-chip-remove" type="button" aria-label={`Quitar ${option.label}`}
        disabled={blocked} onClick={() => remove(option.id)}
        onKeyDown={(event) => { if (event.key === 'Enter') event.stopPropagation() }}
        className="inline-flex size-5 shrink-0 items-center justify-center hover:bg-accent focus-visible:outline-ring focus-visible:outline-2 disabled:opacity-50">
        <X aria-hidden="true" className="size-3" />
      </button>
    </Badge>
  ))

  const trigger = (
    <DialogTrigger asChild>
      <Button {...aria} id={id} ref={ref} type="button" variant={multiple ? 'ghost' : 'outline'}
        role="combobox" data-combobox-trigger data-combobox-value-id={valueId}
        aria-expanded={open} aria-haspopup="dialog" disabled={disabled}
        aria-invalid={aria['aria-invalid'] ?? (error ? true : undefined)}
        aria-label={aria['aria-label'] ?? (multiple ? (label ? `Agregar ${label}` : placeholder)
          : label ? `${label}: ${selected[0]?.label ?? placeholder}` : undefined)}
        aria-describedby={[aria['aria-describedby'], valueId].filter(Boolean).join(' ')}
        className={cn('h-8 min-w-0 font-normal aria-invalid:bg-danger-soft aria-invalid:text-danger-foreground', multiple ? 'shrink-0 focus-visible:outline-none' : 'w-full justify-between focus-visible:outline-offset-[-2px] focus:outline-solid focus:outline-2 focus:outline-ring focus:outline-offset-[-2px] data-[state=open]:outline-solid data-[state=open]:outline-2 data-[state=open]:outline-ring data-[state=open]:outline-offset-[-2px]')}
      >
        {multiple ? <><Plus aria-hidden="true" className="size-4" />{selected.length ? 'Agregar' : placeholder}</> : (
          <><span data-slot="combobox-value" id={valueId}
            className={cn('truncate', !selected.length && 'text-muted-foreground')}>
            {selected[0]?.label ?? placeholder}
          </span><ChevronDown aria-hidden="true" className="size-4 shrink-0 opacity-50" /></>
        )}
      </Button>
    </DialogTrigger>
  )

  return (
    <Dialog open={open} onOpenChange={(next) => {
      if (next && disabled) return
      if (next) setQuery('')
      setOpen(next)
    }}>
      {multiple ? (
        <div data-slot="multi-combobox" aria-invalid={aria['aria-invalid'] ?? (error ? true : undefined)} className="flex min-h-8 min-w-0 bg-muted flex-wrap items-center gap-1 px-2 py-1 aria-invalid:bg-danger-soft! aria-invalid:text-danger-foreground! focus-within:outline-solid focus-within:outline-2 focus-within:outline-ring focus-within:outline-offset-[-2px] has-[[aria-expanded=true]]:outline-solid has-[[aria-expanded=true]]:outline-2 has-[[aria-expanded=true]]:outline-ring has-[[aria-expanded=true]]:outline-offset-[-2px]">
          {chips()}
          {trigger}
          <span data-slot="combobox-value" id={valueId} className="sr-only">
            {selected.length ? selected.map((option) => option.label).join(', ') : placeholder}
          </span>
        </div>
      ) : trigger}
      <DialogContent aria-describedby={undefined} showCloseButton={false}
        className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0"
        onClick={(event) => event.stopPropagation()}
        onSubmit={(event) => { event.preventDefault(); event.stopPropagation() }}
        onKeyDown={(event) => {
          // El portal sigue dentro del árbol React del formulario consumidor.
          if (event.key === 'Enter' && event.target instanceof HTMLInputElement) event.preventDefault()
          event.stopPropagation()
        }}
        onEscapeKeyDown={(event) => event.stopPropagation()}
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          search.current?.focus()
        }}
        onCloseAutoFocus={() => {
          const create = pendingCreate.current
          pendingCreate.current = null
          // Radix restaura primero el campo; el diálogo de alta recuerda ese foco.
          if (create) queueMicrotask(create)
        }}>
        <DialogHeader className="shrink-0 p-4 pr-14">
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <DialogClose asChild>
          <Button data-form-dismiss type="button" variant="ghost" size="icon" aria-label="Cerrar" className="absolute top-2 right-2">
            <X aria-hidden="true" />
          </Button>
        </DialogClose>
        <Command shouldFilter={false} label={title} className="h-auto min-h-0 flex-1">
          <CommandInput ref={search} placeholder="Buscar..." aria-label="Buscar..." value={query} onValueChange={setQuery} disabled={disabled} />
          {!multiple && selected.length > 0 && (
            <div data-slot="combobox-selection" className="flex items-center gap-2 bg-muted p-2">
              <span data-slot="combobox-selected-label" className="min-w-0 flex-1 truncate text-sm">{selected[0].label}</span>
              <Button type="button" variant="ghost" size="sm" disabled={blocked} onClick={() => remove(selected[0].id)}
                onKeyDown={(event) => { if (event.key === 'Enter') event.stopPropagation() }}>
                <X aria-hidden="true" className="size-3" />Quitar
              </Button>
            </div>
          )}
          <CommandList className="h-[min(18rem,45dvh)] max-h-[45dvh] min-h-0 overscroll-contain" label={label ?? 'Disponibles'} aria-busy={loading} aria-disabled={blocked}
            aria-multiselectable={multiple || undefined}>
            {!loading && <CommandGroup heading={multiple ? 'Disponibles' : undefined}>
              {filtered.map((option) => (
                <CommandItem key={option.id} value={option.id} disabled={blocked}
                  aria-checked={value.includes(option.id)}
                  onSelect={() => {
                    if (blocked) return
                    onChange(multiple ? (value.includes(option.id) ? value.filter((id) => id !== option.id) : [...value, option.id]) : [option.id])
                    if (!multiple) setOpen(false)
                  }}>
                  <span data-slot="combobox-option-text" className="min-w-0 flex-1">
                    <span data-slot="combobox-option-label" className="block break-words">{option.label}</span>
                    {option.meta && <span data-slot="combobox-option-meta" className="block break-words text-xs text-muted-foreground">{option.meta}</span>}
                  </span>
                  {value.includes(option.id) && <Check aria-hidden="true" className="size-4 shrink-0" />}
                </CommandItem>
              ))}
            </CommandGroup>}
            <div data-slot="combobox-status" role="status" className={cn('text-center text-sm text-muted-foreground', (loading || !filtered.length) && 'p-4')}>
              {loading ? 'Cargando...' : filtered.length === 0 ? emptyMessage : ''}
            </div>
          </CommandList>
        </Command>
        {(onCreateNew || multiple) && (
          <div data-slot="combobox-footer" className="flex shrink-0 flex-wrap items-center gap-2 p-3">
            {onCreateNew && (
              <Button type="button" variant="ghost" size="sm" disabled={blocked}
                aria-label={label ? `Crear nuevo ${label}` : 'Crear nuevo'} onClick={() => {
                  if (blocked) return
                  pendingCreate.current = onCreateNew
                  setOpen(false)
                }}>
                <Plus aria-hidden="true" className="size-4" />Crear nuevo
              </Button>
            )}
            {multiple && <>
              <span data-slot="combobox-selection-heading" className="text-xs text-muted-foreground">
                Seleccionados (<span data-slot="combobox-count" className="font-mono tabular-nums">{selected.length}</span>)
              </span>
              <DialogClose asChild>
                <Button type="button" size="sm" className="ml-auto">Listo</Button>
              </DialogClose>
            </>}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
