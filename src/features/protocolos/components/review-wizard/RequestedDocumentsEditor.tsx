import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { Button, Icon, IconButton, Stack } from '@hrl/core-ui'
import { FormDialog } from '@/components/shared/FormDialog'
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
  const [active, setActive] = useState<string | null>(null)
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
  const current = disabled ? undefined : filtered.find((item) => nameKey(item) === active) ?? filtered[0]
  const activeId = current === undefined ? undefined : `${id}-option-${filtered.indexOf(current)}`
  useLayoutEffect(() => {
    if (open && activeId) document.getElementById(activeId)?.scrollIntoView({ block: 'nearest' })
  }, [open, activeId])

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

  return <Stack gap={3} role="group" aria-label="Documentos solicitados" aria-invalid={emptyError || undefined}
    aria-describedby={`${id}-status`} className="ex-review-documents">
      <div data-slot="multi-combobox" aria-invalid={emptyError || undefined}
        className="ex-review-documents__trigger">
          <Button type="button" tone="plain" className="ex-review-documents__add"
            aria-haspopup="dialog" aria-expanded={open} disabled={disabled}
            onClick={() => { if (disabled) return; setQuery(''); setError(null); setActive(null); setOpen(true) }}>
            <Icon name="sh-plus" size={16} />Agregar documento…
          </Button>
      </div>
      {open && <div className="ex-form-dialog-host"
        onClick={(event) => event.stopPropagation()}
        onSubmit={(event) => { event.preventDefault(); event.stopPropagation() }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && event.target instanceof HTMLInputElement) event.preventDefault()
          event.stopPropagation()
        }}>
        <FormDialog title="Agregar documentos" onClose={() => setOpen(false)} className="ex-review-documents__modal" bodyClassName="ex-review-documents__dialog"
          onEscapeKeyDown={(event) => event.stopPropagation()}>
        <Stack gap={2}>
          {/* hrl-nativo: Input no reenvía ref ni los atributos ARIA del foco virtual. */}
          <input ref={search} data-form-autofocus placeholder="Buscar..." aria-label="Buscar..." className="ex-review-documents__search"
            role="combobox" aria-expanded="true" aria-autocomplete="list" aria-controls={`${id}-options`}
            aria-activedescendant={activeId} value={query} disabled={disabled}
            onChange={(event) => { setQuery(event.currentTarget.value); setActive(null) }}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing || disabled) return
              const index = current === undefined ? -1 : filtered.indexOf(current)
              let next = index
              if (event.key === 'ArrowDown') next = Math.min(index + 1, filtered.length - 1)
              else if (event.key === 'ArrowUp') next = Math.max(index - 1, 0)
              else if (event.key === 'Home') next = 0
              else if (event.key === 'End') next = filtered.length - 1
              else if (event.key === 'Enter') {
                event.preventDefault()
                if (current !== undefined) {
                  const selectedIndex = value.findIndex((item) => nameKey(item) === nameKey(current))
                  if (selectedIndex >= 0) remove(selectedIndex)
                  else apply(addRequestedName(value, current), 'Documento agregado.')
                }
                return
              } else return
              event.preventDefault()
              setActive(filtered[next] === undefined ? null : nameKey(filtered[next]))
            }} />
          <p className="ex-review-documents__heading">Disponibles</p>
          {/* hrl-nativo: el kit no ofrece listbox con selección múltiple y foco virtual. */}
          <div id={`${id}-options`} role="listbox" className="ex-review-documents__options"
            aria-label="Documentos disponibles" aria-multiselectable aria-disabled={disabled}>
              {filtered.map((item, index) => {
                const selectedIndex = value.findIndex((selected) => nameKey(selected) === nameKey(item))
                return <Stack key={nameKey(item)} id={`${id}-option-${index}`} role="option" direction="row" align="center" gap={2}
                  className="ex-review-documents__option" aria-selected={current === item} aria-checked={selectedIndex >= 0}
                  aria-disabled={disabled} onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    if (disabled) return
                    if (selectedIndex >= 0) remove(selectedIndex)
                    else apply(addRequestedName(value, item), 'Documento agregado.')
                  }}>
                  <span className="ex-review-documents__option-name">{item}</span>
                  {selectedIndex >= 0 && <Icon name="sh-check" size={16} />}
                </Stack>
              })}
            {filtered.length === 0 && <div role="status" className="ex-review-documents__empty">Sin resultados.</div>}
          </div>
        </Stack>
        <Stack gap={2} className="ex-review-documents__other">
          <label htmlFor={`${id}-other`} className="ex-form-label">Otro documento</label>
          <Stack direction="row" wrap gap={2}>
            {/* hrl-nativo: Input no reenvía ref, id ni atributos ARIA. */}
            <input ref={otherInput} id={`${id}-other`} value={name} disabled={disabled} className="ex-review-documents__input"
              aria-invalid={Boolean(error)} aria-describedby={`${id}-dialog-status`}
              onChange={(event) => { setName(event.currentTarget.value); setError(null) }}
              onKeyDown={(event) => {
                if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
                event.preventDefault()
                event.stopPropagation()
                add()
              }} />
            <Button type="button" tone="ghost" className="ex-review-action" disabled={disabled} onClick={add}>Agregar</Button>
          </Stack>
          <div id={`${id}-dialog-status`} aria-live="polite" aria-atomic="true" className="ex-review-status">
            {error && <p className="ex-review-error">{error}</p>}
          </div>
        </Stack>
        <Stack direction="row" wrap align="center" gap={2} className="ex-review-documents__footer">
          <span className="ex-review-documents__heading">Seleccionados (<span className="ex-review-documents__count">{value.length}</span>)</span>
          <Button type="button" size="sm" className="ex-review-documents__done" onClick={() => setOpen(false)}>Listo</Button>
        </Stack>
        </FormDialog>
      </div>}
    {value.length === 0 ? <p className="ex-review-note">Aún no agregaste documentos. Usa «Agregar documento…».</p>
      : <Stack as="ul" gap={2} className="ex-review-documents__chosen" aria-label="Documentos a agregar">
        {value.map((item, index) => <Stack as="li" direction="row" wrap align="center" gap={2} key={`${index}:${item}`} className="ex-review-documents__chosen-item">
          {editing?.index === index ? <>
            <label htmlFor={`${id}-rename-${index}`} className="ex-protocolo-sr-only">Nuevo nombre de {item}</label>
            {/* hrl-nativo: Input no reenvía id ni atributos ARIA. */}
            <input id={`${id}-rename-${index}`} autoFocus value={editing.name} disabled={disabled}
              className="ex-review-documents__input" aria-invalid={Boolean(error)} aria-describedby={`${id}-status`}
              onChange={(event) => { setEditing({ index, name: event.currentTarget.value }); setError(null) }}
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing) return
                if (event.key === 'Enter') { event.preventDefault(); event.stopPropagation(); rename() }
                if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); setEditing(null); setError(null) }
              }} />
            <Button type="button" className="ex-review-action" disabled={disabled} onClick={rename}>Guardar nombre</Button>
            <Button type="button" tone="plain" className="ex-review-action" disabled={disabled}
              onClick={() => { setEditing(null); setError(null) }}>Cancelar</Button>
          </> : <>
            <span className="ex-review-documents__chosen-name">{item}</span>
            <Button type="button" tone="plain" className="ex-review-action" disabled={disabled} aria-label={`Renombrar ${item}`}
              onClick={() => { setEditing({ index, name: item }); setError(null) }}>Renombrar</Button>
          </>}
          <IconButton type="button" icon="sh-trash" className="ex-review-icon-action" disabled={disabled}
            aria-label={`Quitar ${item}`} onClick={() => remove(index)} />
        </Stack>)}
      </Stack>}
    <div id={`${id}-status`} role="status" aria-live="polite" aria-atomic="true" className="ex-review-status">
      {error && <p className="ex-review-error">{error}</p>}
      {emptyError && <p className="ex-review-error">Agrega al menos un documento</p>}
      {!error && !emptyError && <p className="ex-review-note">{notice?.message || 'Los nombres se guardan en mayúsculas y no se pueden repetir.'}</p>}
    </div>
  </Stack>
}
