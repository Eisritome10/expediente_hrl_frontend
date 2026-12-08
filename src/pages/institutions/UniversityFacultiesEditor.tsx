import { useId, useRef, useState } from 'react'
import { Button, Grid, IconButton, Skeleton, Stack } from '@hrl/core-ui'
import { FormAlert } from '@/components/shared/FormAlert'
import {
  useCreateInstitutionFaculty,
  useDeleteInstitutionFaculty,
  useInstitutionFaculties,
  useUpdateInstitutionFaculty,
} from '@/hooks/useInstitutions'
import { getInstitutionErrorMessage } from '@/pages/institutions/institution-error-messages'
import { compareAlphabetical } from '@/lib/sort'

const SEARCH_THRESHOLD = 6

/** Borradores al crear; altas, cambios de nombre y bajas inmediatas al editar. */
export function UniversityFacultiesEditor({
  institutionId,
  drafts,
  onDraftsChange,
  pendingName,
  onPendingNameChange,
}: {
  institutionId: string | null
  drafts: string[]
  onDraftsChange: (names: string[]) => void
  pendingName?: string
  onPendingNameChange?: (name: string) => void
}) {
  const nameId = useId()
  const searchId = useId()
  const editId = useId()
  const addInput = useRef<HTMLInputElement>(null)
  const [localName, setLocalName] = useState('')
  const name = pendingName ?? localName
  const setName = (next: string) => {
    if (onPendingNameChange) onPendingNameChange(next)
    else setLocalName(next)
  }
  const [search, setSearch] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [editError, setEditError] = useState<string | null>(null)
  const [editing, setEditing] = useState<{ key: string; name: string } | null>(null)
  const [confirmingId, setConfirmingId] = useState<string | null>(null)

  const faculties = useInstitutionFaculties(institutionId)
  const createFaculty = useCreateInstitutionFaculty()
  const updateFaculty = useUpdateInstitutionFaculty()
  const deleteFaculty = useDeleteInstitutionFaculty()
  const busy = createFaculty.isPending || updateFaculty.isPending || deleteFaculty.isPending

  const persisted = institutionId ? (faculties.data ?? []) : []
  const rows = [
    ...drafts.map((draft, index) => ({ key: `draft-${index}`, name: draft, draftIndex: index, facultyId: null as string | null })),
    ...persisted.map((faculty) => ({ key: faculty.id, name: faculty.name, draftIndex: null, facultyId: faculty.id })),
  ].sort((a, b) => compareAlphabetical(a.name, b.name))
  const showSearch = rows.length >= SEARCH_THRESHOLD
  const activeSearch = showSearch ? search : ''
  const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
  const matches = (value: string) => normalize(value).includes(normalize(activeSearch))
  const duplicate = (value: string, except?: string) => rows.some((row) =>
    row.key !== except && row.name.trim().toUpperCase() === value.toUpperCase())

  const restoreFocus = () => {
    addInput.current?.focus({ preventScroll: true })
    requestAnimationFrame(() => addInput.current?.focus({ preventScroll: true }))
  }
  const finishEditing = () => {
    setEditing(null)
    setEditError(null)
    restoreFocus()
  }

  const add = async () => {
    if (busy) return
    const trimmed = name.trim()
    if (!trimmed) return
    if (duplicate(trimmed)) {
      setError('Esa facultad ya está en la lista de esta universidad.')
      return
    }
    setError(null)
    if (!institutionId) {
      onDraftsChange([...drafts, trimmed])
      setName('')
      restoreFocus()
      return
    }
    try {
      await createFaculty.mutateAsync({ institutionId, payload: { name: trimmed } })
      setName('')
      restoreFocus()
    } catch (e) {
      setError(getInstitutionErrorMessage(e))
    }
  }

  const saveEdit = async () => {
    if (!editing || busy) return
    const trimmed = editing.name.trim()
    if (!trimmed) {
      setEditError('Ingresa el nombre de la facultad.')
      return
    }
    if (duplicate(trimmed, editing.key)) {
      setEditError('Esa facultad ya está en la lista de esta universidad.')
      return
    }
    const row = rows.find((item) => item.key === editing.key)
    if (!row) return
    setEditError(null)
    if (row.draftIndex !== null) {
      onDraftsChange(drafts.map((draft, index) => index === row.draftIndex ? trimmed : draft))
      finishEditing()
      return
    }
    if (!institutionId || !row.facultyId) return
    try {
      await updateFaculty.mutateAsync({ institutionId, facultyId: row.facultyId, payload: { name: trimmed } })
      finishEditing()
    } catch (e) {
      setEditError(getInstitutionErrorMessage(e))
    }
  }

  const removePersisted = async (facultyId: string) => {
    if (!institutionId || busy) return
    try {
      await deleteFaculty.mutateAsync({ institutionId, facultyId })
    } catch {
      // El hook muestra el mensaje de dominio.
    } finally {
      setConfirmingId(null)
      restoreFocus()
    }
  }

  return (
    <fieldset data-slot="university-faculties" disabled={busy} className="ex-admin__faculties"
      onKeyDown={(event) => {
        // Los botones conservan su activación con Enter; ningún control envía el formulario padre.
        if (event.key === 'Enter') {
          event.stopPropagation()
          if (event.target instanceof HTMLInputElement) event.preventDefault()
        }
      }}>
      <legend data-slot="university-faculties-legend" className="hrl-oculto-visual">Facultades</legend>
      <Grid columns={1} gap={3} data-slot="university-faculties-content" className="ex-admin__faculty-content">
        <div className="ex-admin__faculty-head">
          <h3 data-slot="university-faculties-title" className="ex-admin__faculty-title">Facultades (opcional)</h3>
          <p data-slot="university-faculties-hint" className="ex-admin__faculty-hint">
            Agrega las facultades ahora o complétalas más adelante.
          </p>
        </div>
        <div data-slot="faculty-add" className="ex-admin__faculty-add">
          <Grid columns={1} gap={1} data-slot="faculty-name-input" className="ex-admin__faculty-add-field">
            <label data-slot="label" className="ex-form-label" htmlFor={nameId}>Nueva facultad</label>
            {/* hrl-nativo: Input del kit no reenvía ref, id ni atributos de validación. */}
            <input data-slot="input" className="ex-admin__faculty-input" ref={addInput} id={nameId} value={name} placeholder="Ej. Medicina Humana"
              aria-invalid={Boolean(error)} aria-describedby={error ? `${nameId}-error` : undefined}
              onChange={(event) => { setName(event.target.value); setError(null) }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                  event.preventDefault()
                  event.stopPropagation()
                  void add()
                }
              }} />
          </Grid>
          <Button data-slot="button" type="button" tone="ghost" icon="sh-plus" className="ex-admin__faculty-add-btn"
            onClick={() => void add()} loading={createFaculty.isPending} loadingText="Agregando…">
            Agregar
          </Button>
        </div>
        {error && <div data-slot="faculty-add-error" id={`${nameId}-error`}><FormAlert>{error}</FormAlert></div>}
        {showSearch && (
          <Grid columns={1} gap={1} data-slot="faculty-search">
            <label data-slot="label" className="ex-form-label" htmlFor={searchId}>Buscar facultad</label>
            {/* hrl-nativo: Input del kit no reenvía el id asociado a la etiqueta. */}
            <input data-slot="input" className="ex-admin__faculty-input" id={searchId} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Filtrar lista de facultades..." />
          </Grid>
        )}
        {institutionId && faculties.isError && <FormAlert>No se pudieron cargar las facultades.</FormAlert>}
        {institutionId && faculties.isPending ? (
          <Grid columns={1} gap={2} data-slot="faculty-loading">
            <Skeleton height={32} /><Skeleton height={32} width="66.666667%" />
          </Grid>
        ) : rows.length === 0 ? (
          <p data-slot="faculty-empty" className="ex-admin__faculty-empty">Aún no hay facultades agregadas.</p>
        ) : !rows.some((row) => matches(row.name) || editing?.key === row.key) ? (
          <p data-slot="faculty-empty" className="ex-admin__faculty-empty">No se encontraron facultades para esa búsqueda.</p>
        ) : (
          <Grid as="ul" columns={1} gap={2} data-slot="faculty-list" className="ex-admin__faculty-list">
            {rows.filter((row) => matches(row.name) || editing?.key === row.key).map((row) => (
              <Stack as="li" direction="row" wrap align="center" justify="between" gap={2} data-slot="faculty-item" key={row.key} className="ex-admin__faculty-item">
                {editing?.key === row.key ? (
                  <Grid columns={1} gap={2} data-slot="faculty-edit" data-faculty-editing className="ex-admin__faculty-edit"
                    onKeyDown={(event) => {
                      if (event.key === 'Escape') {
                        event.preventDefault()
                        event.stopPropagation()
                        if (!busy) finishEditing()
                      }
                    }}>
                    <label data-slot="label" className="ex-form-label" htmlFor={editId}>Editar nombre de facultad</label>
                    {/* hrl-nativo: Input del kit no reenvía id ni atributos de validación. */}
                    <input data-slot="input" className="ex-admin__faculty-input" id={editId} autoFocus value={editing.name} aria-invalid={Boolean(editError)}
                      aria-describedby={editError ? `${editId}-error` : undefined}
                      onChange={(event) => { setEditing({ ...editing, name: event.target.value }); setEditError(null) }}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                          event.preventDefault()
                          event.stopPropagation()
                          void saveEdit()
                        }
                      }} />
                    {editError && <div data-slot="faculty-edit-error" id={`${editId}-error`}><FormAlert>{editError}</FormAlert></div>}
                    <Stack direction="row" wrap gap={2} data-slot="faculty-edit-actions">
                      <Button data-slot="button" type="button" size="sm" onClick={() => void saveEdit()} loading={updateFaculty.isPending} loadingText="Aplicar">Aplicar</Button>
                      <Button data-slot="button" data-form-dismiss type="button" tone="ghost" size="sm" onClick={finishEditing}>Descartar</Button>
                    </Stack>
                  </Grid>
                ) : (
                  <>
                    <span data-slot="faculty-name" className="ex-admin__faculty-name">{row.name}</span>
                    {confirmingId === row.facultyId && row.facultyId ? (
                      <Stack direction="row" wrap align="center" gap={2} data-slot="faculty-delete-confirmation">
                        <span data-slot="faculty-delete-hint" className="ex-admin__muted">¿Eliminar?</span>
                        <Button data-slot="button" type="button" tone="plain" size="sm" onClick={() => setConfirmingId(null)}>No</Button>
                        <Button data-slot="button" type="button" tone="danger" size="sm" loading={deleteFaculty.isPending} loadingText="Sí"
                          onClick={() => void removePersisted(row.facultyId!)}>Sí</Button>
                      </Stack>
                    ) : (
                      <Stack direction="row" gap={1} data-slot="faculty-row-actions">
                        <IconButton data-slot="button" type="button" icon="sh-pencil" disabled={Boolean(editing)}
                          onClick={() => { setEditing({ key: row.key, name: row.name }); setEditError(null); setConfirmingId(null) }}
                          aria-label={`Editar ${row.name}`} />
                        <IconButton data-slot="button" type="button" icon={row.facultyId ? 'sh-trash' : 'sh-close'} disabled={Boolean(editing)}
                          className={row.facultyId ? 'ex-admin__faculty-danger' : undefined}
                          onClick={() => {
                            if (row.facultyId) setConfirmingId(row.facultyId)
                            else { onDraftsChange(drafts.filter((_, index) => index !== row.draftIndex)); restoreFocus() }
                          }} aria-label={`${row.facultyId ? 'Eliminar' : 'Quitar'} ${row.name}`} />
                      </Stack>
                    )}
                  </>
                )}
              </Stack>
            ))}
          </Grid>
        )}
      </Grid>
    </fieldset>
  )
}
