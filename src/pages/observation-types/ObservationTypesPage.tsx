import { useMemo, useState } from 'react'
import { Alert, Button, EmptyState, FilterBar, IconButton, Input, Stack, type Column } from '@hrl/core-ui'
import { ListTableCard } from '@/components/shared/ListTableCard'
import { useDeleteObservationType, useObservationTypes } from '@/hooks/useObservationTypes'
import { ObservationTypeFormDialog } from '@/pages/observation-types/ObservationTypeFormDialog'
import { ConfirmationCancelledError } from '@/lib/operation-confirmation'
import type { Committee, ObservationType } from '@/types/entities'

export function ObservationTypesPage() {
  const types = useObservationTypes()
  const remove = useDeleteObservationType()
  const [editing, setEditing] = useState<ObservationType | null | undefined>(undefined)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [committee, setCommittee] = useState<Committee | ''>('')
  const [page, setPage] = useState(1)
  const pageSize = 6
  const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
  const filtered = useMemo(() => {
    const term = normalize(search)
    return (types.data ?? []).filter((type) =>
      (!committee || type.committee === committee || type.committee === null) &&
      (!term || [type.name, type.description ?? ''].some((value) => normalize(value).includes(term))),
    )
  }, [types.data, search, committee])
  const currentPage = Math.min(page, Math.max(1, Math.ceil(filtered.length / pageSize)))
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const columns: Column<ObservationType>[] = [
    { key: 'name', label: 'Nombre' },
    { key: 'description', label: 'Descripción' },
    { key: 'committee', label: 'Comité', render: (type) => type.committee ?? 'Todos' },
    { key: 'actions', label: 'Acciones', align: 'right', render: (type) => !type.committee ? null : <Stack direction="row" justify="end" gap={2}>
      <IconButton icon="sh-pencil" className="ex-catalog-edit" aria-label={`Editar ${type.name}`} onClick={() => setEditing(type)} />
      <IconButton icon="sh-trash" className="ex-catalog-delete" aria-label={`Eliminar ${type.name}`} onClick={async () => {
        setError('')
        try { await remove.mutateAsync(type.id) } catch (err) { if (!(err instanceof ConfirmationCancelledError)) setError('No se pudo eliminar el tipo. Si está en uso, conserva las observaciones existentes.') }
      }} />
    </Stack> },
  ]
  return <Stack gap={4} className="ex-compact-catalog-list">
    <FilterBar columns={3} actions={<Button icon="sh-plus" onClick={() => setEditing(null)}>Nuevo tipo de observación</Button>}>
      <Input label="Buscar tipo de observación" labelHidden searchIcon value={search}
        onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder="Buscar por nombre o descripción..." />
      <Input kind="select" label="Filtrar por comité" labelHidden value={committee}
        onChange={(event) => { setCommittee(event.target.value as Committee | ''); setPage(1) }}
        options={[{ value: '', label: 'Todos los comités' }, { value: 'CIC', label: 'CIC' }, { value: 'CIEI', label: 'CIEI' }]} />
    </FilterBar>
    {(types.isError || error) && <Alert tone="error">{error || 'No se pudieron cargar los tipos de observación.'}</Alert>}
    <ListTableCard editOnRowClick title="Tipos de observación" columns={columns} rows={visible} rowKey={(type) => type.id} loading={types.isPending}
      empty={<EmptyState title={search || committee ? 'No se encontraron tipos de observación con los filtros aplicados.' : 'No hay tipos de observación registrados.'} />}
      pagination={{ meta: { page: currentPage, limit: pageSize, total: filtered.length }, onPageChange: setPage }} />
    {editing !== undefined && <ObservationTypeFormDialog type={editing} onClose={() => setEditing(undefined)} />}
  </Stack>
}
