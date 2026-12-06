import { useEffect, useId, useRef, useState } from 'react'
import { Check, Plus, Trash2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { Dialog, DialogClose, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { RequestableDocument } from '@/types/entities'
import { addRequestedName, normalizeRequestedName, removeRequestedName, renameRequestedName } from '@/features/protocolos/components/review-wizard-model'

interface RequestedDocumentsEditorProps {
  value: string[]
  onChange: (list: string[]) => void
  suggestions: RequestableDocument[]
  showError: boolean
  disabled?: boolean
}

function nameKey(name: string) {
  return normalizeRequestedName(name).normalize('NFD').replace(/\p{M}/gu, '')
}

export function RequestedDocumentsEditor({ value, onChange, suggestions, showError, disabled = false }: RequestedDocumentsEditorProps) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const search = useRef<HTMLInputElement>(null)
  const otherInput = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [editing, setEditing] = useState<{ index: number; name: string } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<{ message: string } | null>(null)
  useEffect(() => {
    if (!notice) return
    const timeout = setTimeout(() => setNotice(null), 4000)
    return () => clearTimeout(timeout)
  }, [notice])
  const emptyError = showError && value.length === 0
  const options = [...suggestions.map((suggestion) => suggestion.name),
    ...value.filter((item) => !suggestions.some((suggestion) => nameKey(suggestion.name) === nameKey(item)))]
  const filtered = options.filter((item) => nameKey(item).includes(nameKey(query)))

  function apply(result: ReturnType<typeof addRequestedName>, message: string) {
    if (disabled) return false
    setError(result.error)
    if (result.error) return false
    onChange(result.list)
    setNotice({ message })
    return true
  }

  function add() {
    if (apply(addRequestedName(value, name), 'Documento agregado.')) {
      setName('')
      otherInput.current?.focus()
    }
  }

  function rename() {
    if (editing && apply(renameRequestedName(value, editing.index, editing.name), 'Nombre actualizado.')) setEditing(null)
  }

  function remove(index: number) {
    if (apply(removeRequestedName(value, index), 'Documento quitado.')) setEditing(null)
  }

  return <div role="group" aria-label="Documentos solicitados" aria-invalid={emptyError || undefined}
    aria-describedby={`${id}-status`} className="grid min-w-0 gap-3">
    <Dialog open={open} onOpenChange={(next) => {
      if (next && disabled) return
      if (next) { setQuery(''); setError(null) }
      setOpen(next)
    }}>
      <div data-slot="multi-combobox" aria-invalid={emptyError || undefined}
        className="flex min-h-11 min-w-0 bg-muted flex-wrap items-center gap-1 px-2 py-1 aria-invalid:bg-danger-soft! aria-invalid:text-danger-foreground! focus-within:outline-solid focus-within:outline-2 focus-within:outline-ring focus-within:outline-offset-[-2px] has-[[aria-expanded=true]]:outline-solid has-[[aria-expanded=true]]:outline-2 has-[[aria-expanded=true]]:outline-ring has-[[aria-expanded=true]]:outline-offset-[-2px]">
        <DialogTrigger asChild>
          <Button type="button" variant="ghost" className="min-h-11 min-w-0 shrink-0 font-normal focus-visible:outline-none"
            aria-haspopup="dialog" aria-expanded={open} disabled={disabled}>
            <Plus aria-hidden="true" className="size-4" />Agregar documento…
          </Button>
        </DialogTrigger>
      </div>
      <DialogContent aria-describedby={undefined} showCloseButton={false}
        className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0"
        onClick={(event) => event.stopPropagation()}
        onSubmit={(event) => { event.preventDefault(); event.stopPropagation() }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && event.target instanceof HTMLInputElement) event.preventDefault()
          event.stopPropagation()
        }}
        onEscapeKeyDown={(event) => event.stopPropagation()}
        onOpenAutoFocus={(event) => { event.preventDefault(); search.current?.focus() }}>
        <DialogHeader className="shrink-0 p-4 pr-14">
          <DialogTitle>Agregar documentos</DialogTitle>
        </DialogHeader>
        <DialogClose asChild>
          <Button type="button" variant="ghost" size="icon" aria-label="Cerrar" className="absolute top-2 right-2 min-h-11 min-w-11">
            <X aria-hidden="true" />
          </Button>
        </DialogClose>
        <Command shouldFilter={false} label="Agregar documentos" className="h-auto min-h-0 flex-1 **:data-[slot=command-input-wrapper]:min-h-11">
          <CommandInput ref={search} placeholder="Buscar..." aria-label="Buscar..." className="min-h-11"
            value={query} onValueChange={setQuery} disabled={disabled} />
          <CommandList className="h-[min(18rem,35dvh)] max-h-[35dvh] min-h-0 overscroll-contain"
            label="Documentos disponibles" aria-multiselectable aria-disabled={disabled}>
            <CommandGroup heading="Disponibles">
              {filtered.map((item) => {
                const selectedIndex = value.findIndex((selected) => nameKey(selected) === nameKey(item))
                return <CommandItem key={nameKey(item)} value={nameKey(item)} disabled={disabled}
                  className="min-h-11" aria-checked={selectedIndex >= 0}
                  onSelect={() => {
                    if (disabled) return
                    if (selectedIndex >= 0) remove(selectedIndex)
                    else apply(addRequestedName(value, item), 'Documento agregado.')
                  }}>
                  <span className="min-w-0 flex-1 break-words">{item}</span>
                  {selectedIndex >= 0 && <Check aria-hidden="true" className="size-4 shrink-0" />}
                </CommandItem>
              })}
            </CommandGroup>
            {filtered.length === 0 && <div role="status" className="p-4 text-center text-sm text-muted-foreground">Sin resultados.</div>}
          </CommandList>
        </Command>
        <div className="grid shrink-0 gap-1.5 p-3">
          <Label htmlFor={`${id}-other`}>Otro documento</Label>
          <div className="flex flex-wrap gap-2">
            <Input ref={otherInput} id={`${id}-other`} value={name} disabled={disabled} className="min-h-11 min-w-40 flex-1"
              aria-invalid={Boolean(error)} aria-describedby={`${id}-dialog-status`}
              onChange={(event) => { setName(event.currentTarget.value); setError(null) }}
              onKeyDown={(event) => {
                if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
                event.preventDefault()
                event.stopPropagation()
                add()
              }} />
            <Button type="button" variant="outline" className="min-h-11" disabled={disabled} onClick={add}>Agregar</Button>
          </div>
          <div id={`${id}-dialog-status`} aria-live="polite" aria-atomic="true" className="text-sm">
            {error && <p className="m-0 text-danger-foreground">{error}</p>}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2 p-3">
          <span className="text-xs text-muted-foreground">Seleccionados (<span className="font-mono tabular-nums">{value.length}</span>)</span>
          <DialogClose asChild><Button type="button" size="sm" className="ml-auto min-h-11">Listo</Button></DialogClose>
        </div>
      </DialogContent>
    </Dialog>
    {value.length === 0 ? <p className="m-0 text-sm text-muted-foreground">Aún no agregaste documentos. Usa «Agregar documento…».</p>
      : <ul className="m-0 grid list-none gap-2 p-0" aria-label="Documentos a agregar">
        {value.map((item, index) => <li key={`${index}:${item}`} className="flex min-w-0 flex-wrap items-center gap-2 border-b border-border py-2">
          {editing?.index === index ? <>
            <Label htmlFor={`${id}-rename-${index}`} className="sr-only">Nuevo nombre de {item}</Label>
            <Input id={`${id}-rename-${index}`} autoFocus value={editing.name} disabled={disabled}
              className="min-h-11 min-w-40 flex-1" aria-invalid={Boolean(error)} aria-describedby={`${id}-status`}
              onChange={(event) => { setEditing({ index, name: event.currentTarget.value }); setError(null) }}
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing) return
                if (event.key === 'Enter') { event.preventDefault(); event.stopPropagation(); rename() }
                if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); setEditing(null); setError(null) }
              }} />
            <Button type="button" className="min-h-11" disabled={disabled} onClick={rename}>Guardar nombre</Button>
            <Button type="button" variant="ghost" className="min-h-11" disabled={disabled}
              onClick={() => { setEditing(null); setError(null) }}>Cancelar</Button>
          </> : <>
            <span className="min-w-0 flex-1 break-words text-sm">{item}</span>
            <Button type="button" variant="ghost" className="min-h-11" disabled={disabled} aria-label={`Renombrar ${item}`}
              onClick={() => { setEditing({ index, name: item }); setError(null) }}>Renombrar</Button>
          </>}
          <Button type="button" variant="ghost" size="icon" className="min-h-11 min-w-11" disabled={disabled}
            aria-label={`Quitar ${item}`} onClick={() => remove(index)}><Trash2 aria-hidden="true" /></Button>
        </li>)}
      </ul>}
    <div id={`${id}-status`} role="status" aria-live="polite" aria-atomic="true" className="text-sm">
      {error && <p className="m-0 text-danger-foreground">{error}</p>}
      {emptyError && <p className="m-0 text-danger-foreground">Agrega al menos un documento</p>}
      {!error && !emptyError && <p className="m-0 text-muted-foreground">{notice?.message || 'Los nombres se guardan en mayúsculas y no se pueden repetir.'}</p>}
    </div>
  </div>
}
