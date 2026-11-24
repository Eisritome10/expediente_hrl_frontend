import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Button, IconButton, Input, Skeleton, Stack } from '@hrl/core-ui'
import { FormAlert } from '@/components/shared/FormAlert'
import { FormInput } from '@/components/shared/form/FormInput'
import {
  useCreateInstitutionFaculty,
  useDeleteInstitutionFaculty,
  useInstitutionFaculties,
} from '@/hooks/useInstitutions'
import { getInstitutionErrorMessage } from '@/pages/institutions/institution-error-messages'

/**
 * Facultades de una universidad, cargadas a mano. Cada universidad tiene las suyas: se guardan como registros
 * independientes (la misma facultad puede existir en varias universidades).
 *
 * - Universidad nueva (`institutionId` nulo): los nombres son un borrador que el formulario guarda después de crearla.
 * - Universidad existente: cada alta o baja se guarda al instante.
 */
export function UniversityFacultiesEditor({
  institutionId,
  drafts,
  onDraftsChange,
}: {
  institutionId: string | null
  drafts: string[]
  onDraftsChange: (names: string[]) => void
}) {
  const facultyForm = useForm<{ facultyName: string }>({ defaultValues: { facultyName: '' } })
  const name = useWatch({ control: facultyForm.control, name: 'facultyName' })
  const setName = (value: string) => facultyForm.setValue('facultyName', value)
  const [search, setSearch] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [confirmingId, setConfirmingId] = useState<string | null>(null)

  const faculties = useInstitutionFaculties(institutionId)
  const createFaculty = useCreateInstitutionFaculty()
  const deleteFaculty = useDeleteInstitutionFaculty()

  const persisted = institutionId ? (faculties.data ?? []) : []
  const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
  const matches = (value: string) => normalize(value).includes(normalize(search))
  const existingNames = [...persisted.map((faculty) => faculty.name), ...drafts].map((value) => value.trim().toUpperCase())

  const add = async () => {
    const trimmed = name.trim()
    if (!trimmed) return
    if (existingNames.includes(trimmed.toUpperCase())) {
      setError('Esa facultad ya está en la lista de esta universidad.')
      return
    }
    setError(null)

    if (!institutionId) {
      onDraftsChange([...drafts, trimmed])
      setName('')
      return
    }

    try {
      await createFaculty.mutateAsync({ institutionId, payload: { name: trimmed } })
      setName('')
    } catch (e) {
      setError(getInstitutionErrorMessage(e))
    }
  }

  const removeDraft = (index: number) => onDraftsChange(drafts.filter((_, current) => current !== index))

  const removePersisted = async (facultyId: string) => {
    if (!institutionId) return
    try {
      await deleteFaculty.mutateAsync({ institutionId, facultyId })
    } catch {
      // El error ya se muestra con un aviso (onError del hook).
    } finally {
      setConfirmingId(null)
    }
  }

  return (
    // hrl-nativo: fieldset y legend agrupan semánticamente la lista editable de facultades.
    <fieldset className="ex-university-faculties">
      <legend className="ex-university-faculties-legend">Facultades de la universidad</legend>
      <Stack gap={3}>
        {/* hrl-nativo: texto explicativo sin primitivo tipográfico equivalente en el kit. */}
        <p className="ex-university-faculties-hint">
          Cada universidad tiene sus propias facultades. Escribe el nombre y agrégala; puedes dejar la lista vacía y
          completarla después.
        </p>

        <Stack direction="row" align="end" gap={2}>
          {/* hrl-nativo: captura Enter y limpia el error; Input del kit no propaga onKeyDown. */}
          <div className="ex-university-faculties-input" onChange={() => setError(null)} onKeyDown={(event) => {
            // Enter agrega la facultad sin enviar el formulario de la institución.
            if (event.key === 'Enter') {
              event.preventDefault()
              void add()
            }
          }}>
            <FormInput name="facultyName" control={facultyForm.control} label="Nombre de la facultad"
              placeholder="Ej. Medicina Humana" error={error ?? undefined} />
          </div>
          <Button type="button" tone="ghost" onClick={() => void add()} loading={createFaculty.isPending}
            loadingText="Agregar" icon="sh-plus">Agregar</Button>
        </Stack>
        {error && <FormAlert>{error}</FormAlert>}

        <Input label="Buscar facultad" searchIcon value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar facultad..." />
        {institutionId && faculties.isError && <FormAlert>No se pudieron cargar las facultades.</FormAlert>}
        {institutionId && faculties.isPending ? (
          <Stack gap={2}>
            <Skeleton height="var(--space-6)" />
            <Skeleton height="var(--space-6)" width="66%" />
          </Stack>
        ) : persisted.length === 0 && drafts.length === 0 ? (
          /* hrl-nativo: mensaje de lista vacía sin estructura adicional de sección. */
          <p className="ex-university-faculties-empty">Aún no hay facultades registradas para esta universidad.</p>
        ) : !persisted.some((faculty) => matches(faculty.name)) && !drafts.some(matches) ? (
          <p className="ex-university-faculties-empty">No se encontraron facultades para esa búsqueda.</p>
        ) : (
          <Stack as="ul" gap={2} className="ex-university-faculties-list">
            {drafts.map((draft, index) => matches(draft) && (
              <Stack as="li" key={`draft-${draft}-${index}`} direction="row" align="center" justify="between"
                gap={2} className="ex-university-faculties-item">
                {/* hrl-nativo: nombre de la facultad dentro del elemento de lista. */}
                <span className="ex-university-faculties-name">{draft}</span>
                <IconButton icon="sh-close" onClick={() => removeDraft(index)} aria-label={`Quitar ${draft}`} />
              </Stack>
            ))}
            {persisted.filter((faculty) => matches(faculty.name)).map((faculty) => (
              <Stack as="li" key={faculty.id} direction="row" wrap align="center" justify="between"
                gap={2} className="ex-university-faculties-item">
                {/* hrl-nativo: nombre de la facultad dentro del elemento de lista. */}
                <span className="ex-university-faculties-name">{faculty.name}</span>
                {confirmingId === faculty.id ? (
                  <Stack direction="row" align="center" gap={2}>
                    {/* hrl-nativo: confirmación contextual de la baja de una facultad. */}
                    <span className="ex-university-faculties-hint">¿Eliminar?</span>
                    <Button type="button" tone="ghost" size="sm" onClick={() => setConfirmingId(null)}>No</Button>
                    <Button type="button" tone="danger" size="sm" loading={deleteFaculty.isPending} loadingText="Sí"
                      onClick={() => void removePersisted(faculty.id)}>Sí</Button>
                  </Stack>
                ) : (
                  <IconButton icon="sh-trash" className="ex-catalog-delete"
                    onClick={() => setConfirmingId(faculty.id)} aria-label={`Eliminar ${faculty.name}`} />
                )}
              </Stack>
            ))}
          </Stack>
        )}
      </Stack>
    </fieldset>
  )
}
