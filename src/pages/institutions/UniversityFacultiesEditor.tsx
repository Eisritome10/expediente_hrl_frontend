import { useId, useRef, useState } from 'react'
import { Pencil, Plus, Trash2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { FormAlert } from '@/components/shared/FormAlert'
import {
  useCreateInstitutionFaculty,
  useDeleteInstitutionFaculty,
  useInstitutionFaculties,
  useUpdateInstitutionFaculty,
} from '@/hooks/useInstitutions'
import { getInstitutionErrorMessage } from '@/pages/institutions/institution-error-messages'

/** Borradores al crear; altas, cambios de nombre y bajas inmediatas al editar. */
export function UniversityFacultiesEditor({
  institutionId,
  drafts,
  onDraftsChange,
}: {
  institutionId: string | null
  drafts: string[]
  onDraftsChange: (names: string[]) => void
}) {
  const nameId = useId()
  const searchId = useId()
  const editId = useId()
  const addInput = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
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
  const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
  const matches = (value: string) => normalize(value).includes(normalize(search))
  const rows = [
    ...drafts.map((draft, index) => ({ key: `draft-${index}`, name: draft, draftIndex: index, facultyId: null as string | null })),
    ...persisted.map((faculty) => ({ key: faculty.id, name: faculty.name, draftIndex: null, facultyId: faculty.id })),
  ]
  const duplicate = (value: string, except?: string) => rows.some((row) =>
    row.key !== except && row.name.trim().toUpperCase() === value.toUpperCase())

  const restoreFocus = () => requestAnimationFrame(() => addInput.current?.focus())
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
    <fieldset data-slot="university-faculties" disabled={busy} className="min-w-0 bg-background p-4"
      onKeyDown={(event) => {
        // Los botones conservan su activación con Enter; ningún control envía el formulario padre.
        if (event.key === 'Enter') {
          event.stopPropagation()
          if (event.target instanceof HTMLInputElement) event.preventDefault()
        }
      }}>
      <legend data-slot="university-faculties-legend" className="sr-only">Facultades de la universidad</legend>
      <div data-slot="university-faculties-content" className="grid min-w-0 gap-3">
        <h3 data-slot="university-faculties-title" className="text-section font-semibold">Facultades de la universidad</h3>
        <p data-slot="university-faculties-hint" className="text-xs text-muted-foreground">
          Cada universidad tiene sus propias facultades. Escribe el nombre y agrégala; puedes dejar la lista vacía y
          completarla después.
        </p>
        <div data-slot="faculty-add" className="flex flex-wrap items-end gap-2">
          <div data-slot="faculty-name-input" className="grid min-w-0 flex-1 basis-40 gap-1.5">
            <Label htmlFor={nameId}>Nombre de la facultad</Label>
            <Input ref={addInput} id={nameId} value={name} placeholder="Ej. Medicina Humana"
              aria-invalid={Boolean(error)} aria-describedby={error ? `${nameId}-error` : undefined}
              onChange={(event) => { setName(event.target.value); setError(null) }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.nativeEvent.isComposing) { event.preventDefault(); void add() }
              }} />
          </div>
          <Button type="button" variant="ghost" onClick={() => void add()} loading={createFaculty.isPending}>
            <Plus aria-hidden="true" />Agregar
          </Button>
        </div>
        {error && <div data-slot="faculty-add-error" id={`${nameId}-error`}><FormAlert>{error}</FormAlert></div>}
        <div data-slot="faculty-search" className="grid gap-1.5">
          <Label htmlFor={searchId}>Buscar facultad</Label>
          <Input id={searchId} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar facultad..." />
        </div>
        {institutionId && faculties.isError && <FormAlert>No se pudieron cargar las facultades.</FormAlert>}
        {institutionId && faculties.isPending ? (
          <div data-slot="faculty-loading" className="grid gap-2">
            <Skeleton className="h-8" /><Skeleton className="h-8 w-2/3" />
          </div>
        ) : rows.length === 0 ? (
          <p data-slot="faculty-empty" className="text-sm text-muted-foreground">Aún no hay facultades registradas para esta universidad.</p>
        ) : !rows.some((row) => matches(row.name) || editing?.key === row.key) ? (
          <p data-slot="faculty-empty" className="text-sm text-muted-foreground">No se encontraron facultades para esa búsqueda.</p>
        ) : (
          <ul data-slot="faculty-list" className="m-0 grid max-h-64 min-w-0 list-none gap-2 overflow-y-auto p-0">
            {rows.filter((row) => matches(row.name) || editing?.key === row.key).map((row) => (
              <li data-slot="faculty-item" key={row.key} className="flex min-w-0 flex-wrap items-center justify-between gap-2 bg-card px-3 py-1 text-sm">
                {editing?.key === row.key ? (
                  <div data-slot="faculty-edit" data-faculty-editing className="grid w-full min-w-0 gap-2 py-2"
                    onKeyDown={(event) => {
                      if (event.key === 'Escape') {
                        event.preventDefault()
                        event.stopPropagation()
                        if (!busy) finishEditing()
                      }
                    }}>
                    <Label htmlFor={editId}>Nombre de la facultad</Label>
                    <Input id={editId} autoFocus value={editing.name} aria-invalid={Boolean(editError)}
                      aria-describedby={editError ? `${editId}-error` : undefined}
                      onChange={(event) => { setEditing({ ...editing, name: event.target.value }); setEditError(null) }}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' && !event.nativeEvent.isComposing) { event.preventDefault(); void saveEdit() }
                      }} />
                    {editError && <div data-slot="faculty-edit-error" id={`${editId}-error`}><FormAlert>{editError}</FormAlert></div>}
                    <div data-slot="faculty-edit-actions" className="flex flex-wrap gap-2">
                      <Button type="button" size="sm" onClick={() => void saveEdit()} loading={updateFaculty.isPending}>Guardar</Button>
                      <Button data-form-dismiss type="button" variant="ghost" size="sm" onClick={finishEditing}>Cancelar</Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <span data-slot="faculty-name" className="min-w-0 flex-1 basis-24 [overflow-wrap:anywhere]">{row.name}</span>
                    {confirmingId === row.facultyId && row.facultyId ? (
                      <div data-slot="faculty-delete-confirmation" className="flex flex-wrap items-center gap-2">
                        <span data-slot="faculty-delete-hint" className="text-xs text-muted-foreground">¿Eliminar?</span>
                        <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmingId(null)}>No</Button>
                        <Button type="button" variant="destructive" size="sm" loading={deleteFaculty.isPending}
                          onClick={() => void removePersisted(row.facultyId!)}>Sí</Button>
                      </div>
                    ) : (
                      <div data-slot="faculty-row-actions" className="flex gap-1">
                        <Button type="button" variant="ghost" size="icon" disabled={Boolean(editing)}
                          onClick={() => { setEditing({ key: row.key, name: row.name }); setEditError(null); setConfirmingId(null) }}
                          aria-label={`Editar ${row.name}`}><Pencil aria-hidden="true" /></Button>
                        <Button type="button" variant="ghost" size="icon" disabled={Boolean(editing)}
                          className={row.facultyId ? 'text-destructive hover:text-destructive' : undefined}
                          onClick={() => {
                            if (row.facultyId) setConfirmingId(row.facultyId)
                            else { onDraftsChange(drafts.filter((_, index) => index !== row.draftIndex)); restoreFocus() }
                          }} aria-label={`${row.facultyId ? 'Eliminar' : 'Quitar'} ${row.name}`}>
                          {row.facultyId ? <Trash2 aria-hidden="true" /> : <X aria-hidden="true" />}
                        </Button>
                      </div>
                    )}
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </fieldset>
  )
}
