import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Badge, Button, Icon, IconButton, Input, Stack } from '@hrl/core-ui'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { FormDialog } from '@/components/shared/FormDialog'
import { useAuth } from '@/hooks/useAuth'
import { useIsMobileOrTouch } from '@/hooks/useIsDesktop'
import { useDeleteRequestableDocument } from '@/hooks/useRequestableDocuments'
import { RequestableDocumentFormDialog } from '@/pages/requestable-documents/RequestableDocumentFormDialog'
import type { RequestableDocument } from '@/types/entities'
import { addRequestedName, normalizeRequestedName, removeRequestedName, renameRequestedName } from '@/features/protocolos/components/review-wizard-model'

interface RequestedDocumentsEditorProps {
  id?: string
  value: string[]
  onChange: (list: string[]) => void
  suggestions: RequestableDocument[]
  showError: boolean
  disabled?: boolean
}

function nameKey(name: string) {
  return normalizeRequestedName(name).normalize('NFD').replace(/\p{M}/gu, '')
}

export function RequestedDocumentsEditor({ id: controlId, value, onChange, suggestions, showError, disabled = false }: RequestedDocumentsEditorProps) {
  const generatedId = useId()
  const id = controlId ?? generatedId
  const { user } = useAuth()
  const userRoles = user?.roles ?? (user?.role ? [user.role] : [])
  const canCreateCatalog = userRoles.includes('SUPERADMIN') || userRoles.includes('ADMIN')
  const isMobileOrTouch = useIsMobileOrTouch()
  const [open, setOpen] = useState(false)
  const [catalogDialog, setCatalogDialog] = useState<{ open: boolean; doc: RequestableDocument | null } | null>(null)
  const [deletingCatalogDoc, setDeletingCatalogDoc] = useState<RequestableDocument | null>(null)
  const deleteRequestableDocument = useDeleteRequestableDocument()
  const [query, setQuery] = useState('')
  const search = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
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
  const suggestionByKey = new Map(suggestions.map((suggestion) => [nameKey(suggestion.name), suggestion]))
  const options = [...suggestions.map((suggestion) => suggestion.name),
    ...value.filter((item) => !suggestionByKey.has(nameKey(item)))]
  const filtered = options.filter((item) => nameKey(item).includes(nameKey(query)))
  const current = disabled ? undefined : filtered.find((item) => nameKey(item) === active) ?? (isMobileOrTouch ? undefined : filtered[0])
  const activeId = current === undefined ? undefined : `${id}-option-${filtered.indexOf(current)}`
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
    input?.setAttribute('role', 'combobox')
    input?.setAttribute('aria-label', 'Buscar...')
    input?.setAttribute('aria-expanded', 'true')
    input?.setAttribute('aria-autocomplete', 'list')
    input?.setAttribute('aria-controls', `${id}-options`)
    if (activeId) input?.setAttribute('aria-activedescendant', activeId)
    else input?.removeAttribute('aria-activedescendant')
    if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: 'nearest' })
  }, [open, id, activeId, isMobileOrTouch])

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

  return <Stack gap={2} role="group" aria-label="Documentos a agregar" aria-invalid={emptyError || undefined}
    aria-describedby={`${id}-status`} className="ex-review-documents">
      <Stack direction="row" wrap align="center" gap={1} data-slot="multi-combobox"
        aria-invalid={emptyError || undefined} className="ex-combobox-chips">
        {value.map((item, index) => <Badge key={`${index}:${item}`} tone="none" label={
          <Stack direction="row" align="center" gap={1} className="ex-combobox-chip">
            <span data-slot="combobox-chip-label" className="ex-combobox-chip-label">{item}</span>
            <IconButton data-slot="combobox-chip-rename" icon="sh-pencil" disabled={disabled}
              aria-label={`Renombrar ${item}`} onClick={() => { setEditing({ index, name: item }); setError(null) }} />
            <IconButton data-slot="combobox-chip-remove" icon="sh-close" disabled={disabled}
              aria-label={`Quitar ${item}`} onClick={() => remove(index)} />
          </Stack>
        } />)}
        <Button id={id} type="button" tone="plain"
          role="combobox" data-combobox-trigger aria-haspopup="dialog" aria-expanded={open}
          disabled={disabled} aria-invalid={emptyError || undefined}
          aria-label={`Agregar Documentos a agregar: ${value.length ? value.join(', ') : 'Agregar documento...'}`}
          className="ex-combobox-trigger ex-combobox-trigger--multiple"
          onClick={() => { if (disabled) return; setQuery(''); setError(null); setActive(null); setOpen(true) }}>
          <Icon name="sh-plus" size={16} />{value.length ? 'Agregar' : 'Agregar documento...'}
        </Button>
      </Stack>
      {open && <div className="ex-form-dialog-host"
        onClick={(event) => event.stopPropagation()}
        onSubmit={(event) => { event.preventDefault(); event.stopPropagation() }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && event.target instanceof HTMLInputElement) event.preventDefault()
          event.stopPropagation()
        }}>
        <FormDialog title="Agregar documentos" size="md" initialFocus={isMobileOrTouch ? listRef : searchInputRef} onClose={() => setOpen(false)}
          className="ex-combobox-modal" bodyClassName="ex-combobox-dialog" onEscapeKeyDown={(event) => event.stopPropagation()}>
        <Stack gap={3}>
          {/* hrl-nativo: puente ARIA y teclado al Input del kit para el listbox. */}
          <div ref={search} onKeyDown={(event) => {
            if (!(event.target instanceof HTMLInputElement) || event.nativeEvent.isComposing || disabled) return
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
          }}>
            <Input autoFocus={!isMobileOrTouch} label="Buscar..." labelHidden searchIcon placeholder="Buscar..." value={query}
              onChange={(event) => { setQuery(event.target.value); setActive(null) }} disabled={disabled} />
          </div>
          <p className="ex-combobox-heading">Disponibles</p>
          {/* hrl-nativo: el kit no ofrece listbox con selección múltiple y foco virtual. */}
          <div ref={listRef} tabIndex={-1} id={`${id}-options`} role="listbox" className="ex-combobox-options"
            aria-label="Documentos disponibles" aria-multiselectable aria-disabled={disabled}>
              {filtered.map((item, index) => {
                const selectedIndex = value.findIndex((selected) => nameKey(selected) === nameKey(item))
                const catalogSuggestion = canCreateCatalog ? suggestionByKey.get(nameKey(item)) : undefined
                return <Stack key={nameKey(item)} id={`${id}-option-${index}`} role="option" direction="row" align="center" gap={2}
                  className="ex-combobox-option" aria-selected={current === item} aria-checked={selectedIndex >= 0}
                  aria-disabled={disabled} onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    if (disabled) return
                    if (selectedIndex >= 0) remove(selectedIndex)
                    else apply(addRequestedName(value, item), 'Documento agregado.')
                  }}>
                  <span className="ex-combobox-option-text">
                    <span className="ex-combobox-option-label">{item}</span>
                  </span>
                  {selectedIndex >= 0 && <Icon name="sh-check" size={16} />}
                  {catalogSuggestion && (
                    <span className="ex-review-documents__option-actions"
                      onMouseDown={(event) => event.stopPropagation()}
                      onClick={(event) => event.stopPropagation()}>
                      <IconButton type="button" icon="sh-pencil" disabled={disabled}
                        className="ex-review-documents__option-action"
                        aria-label={`Editar ${catalogSuggestion.name} en catálogo`}
                        onClick={() => {
                          setOpen(false)
                          setTimeout(() => setCatalogDialog({ open: true, doc: catalogSuggestion }), 0)
                        }} />
                      <IconButton type="button" icon="sh-trash" disabled={disabled}
                        className="ex-review-documents__option-action ex-review-documents__option-action--danger"
                        aria-label={`Eliminar ${catalogSuggestion.name} del catálogo`}
                        onClick={() => {
                          setOpen(false)
                          setTimeout(() => setDeletingCatalogDoc(catalogSuggestion), 0)
                        }} />
                    </span>
                  )}
                </Stack>
              })}
            {filtered.length === 0 && <div role="status" className="ex-combobox-status">Sin resultados.</div>}
          </div>
          <Stack gap={2} className="ex-review-documents__other">
            <label htmlFor={`${id}-other`} className="ex-form-label">Otro documento (solo esta observación)</label>
            <Stack direction="row" wrap gap={2}>
              {/* hrl-nativo: Input no reenvía ref, id ni atributos ARIA. */}
              <input ref={otherInput} id={`${id}-other`} value={name} disabled={disabled} placeholder="Ej. CONSENTIMIENTO INFORMADO" className="ex-review-documents__input"
                aria-invalid={Boolean(error)} aria-describedby={`${id}-dialog-status`}
                onChange={(event) => { setName(event.currentTarget.value); setError(null) }}
                onKeyDown={(event) => {
                  if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
                  event.preventDefault()
                  event.stopPropagation()
                  add()
                }} />
              <Button type="button" tone="ghost" size="sm" disabled={disabled} onClick={add}>Agregar</Button>
            </Stack>
            <div id={`${id}-dialog-status`} aria-live="polite" aria-atomic="true" className="ex-review-status">
              {error && <p className="ex-review-error">{error}</p>}
            </div>
          </Stack>
          <Stack direction="row" wrap align="center" gap={2} data-slot="combobox-footer" className="ex-combobox-footer">
            {canCreateCatalog && (
              <Button type="button" tone="ghost" size="sm" icon="sh-plus" disabled={disabled}
                onClick={() => {
                  setOpen(false)
                  setTimeout(() => setCatalogDialog({ open: true, doc: null }), 0)
                }}>
                Crear en catálogo
              </Button>
            )}
            <span className="ex-combobox-heading">Seleccionados (<span className="ex-combobox-count">{value.length}</span>)</span>
            <Button type="button" size="sm" className="ex-combobox-done" onClick={() => setOpen(false)}>Listo</Button>
          </Stack>
        </Stack>
        </FormDialog>
      </div>}
      {canCreateCatalog && catalogDialog?.open && createPortal(
        <RequestableDocumentFormDialog
          open={catalogDialog.open}
          variant="dialog"
          requestableDocument={catalogDialog.doc}
          onClose={() => {
            setCatalogDialog(null)
            setTimeout(() => setOpen(true), 0)
          }}
          onCreated={(created) => {
            apply(addRequestedName(value, created.name), 'Documento creado y agregado.')
          }}
          onUpdated={(updated) => {
            const editedDoc = catalogDialog.doc
            if (!editedDoc) return
            const index = value.findIndex((item) => nameKey(item) === nameKey(editedDoc.name))
            if (index >= 0) apply(renameRequestedName(value, index, updated.name), 'Documento actualizado en catálogo.')
            else setNotice({ message: 'Documento actualizado en catálogo.' })
          }}
        />,
        document.body,
      )}
      {canCreateCatalog && deletingCatalogDoc && createPortal(
        <ConfirmDialog
          open
          onClose={() => {
            if (deleteRequestableDocument.isPending) return
            setDeletingCatalogDoc(null)
            setTimeout(() => setOpen(true), 0)
          }}
          onConfirm={() => {
            const target = deletingCatalogDoc
            void deleteRequestableDocument.mutateAsync(target.id).then(() => {
              const index = value.findIndex((item) => nameKey(item) === nameKey(target.name))
              if (index >= 0) remove(index)
              else setNotice({ message: 'Documento eliminado del catálogo.' })
              setDeletingCatalogDoc(null)
              setTimeout(() => setOpen(true), 0)
            }).catch(() => {})
          }}
          loading={deleteRequestableDocument.isPending}
          title="Eliminar documento solicitable"
          description={<>¿Seguro que deseas eliminar el documento solicitable <strong>{deletingCatalogDoc.name}</strong> del catálogo? Esta acción no se puede deshacer.</>}
        />,
        document.body,
      )}
      {editing && (
        <Stack direction="row" wrap align="center" gap={2} className="ex-review-documents__rename">
          <label htmlFor={`${id}-rename-${editing.index}`} className="ex-protocolo-sr-only">Nuevo nombre de {value[editing.index]}</label>
          {/* hrl-nativo: Input no reenvía id ni atributos ARIA. */}
          <input id={`${id}-rename-${editing.index}`} autoFocus value={editing.name} disabled={disabled}
            className="ex-review-documents__input" aria-invalid={Boolean(error)} aria-describedby={`${id}-status`}
            onChange={(event) => { setEditing({ index: editing.index, name: event.currentTarget.value }); setError(null) }}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing) return
              if (event.key === 'Enter') { event.preventDefault(); event.stopPropagation(); rename() }
              if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); setEditing(null); setError(null) }
            }} />
          <Button type="button" className="ex-review-action" disabled={disabled} onClick={rename}>Guardar nombre</Button>
          <Button type="button" tone="plain" className="ex-review-action" disabled={disabled}
            onClick={() => { setEditing(null); setError(null) }}>Cancelar</Button>
        </Stack>
      )}
    <div id={`${id}-status`} role="status" aria-live="polite" aria-atomic="true" className="ex-review-status">
      {error && <p className="ex-review-error">{error}</p>}
      {!error && !emptyError && notice?.message && <p className="ex-review-note">{notice.message}</p>}
    </div>
  </Stack>
}
