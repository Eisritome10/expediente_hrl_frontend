import { useState } from 'react'
import { Alert, Button, EmptyState, IconButton, Stack, type Column } from '@hrl/core-ui'
import { ListTableCard } from '@/components/shared/ListTableCard'
import { useDeleteObservationType, useObservationTypes } from '@/hooks/useObservationTypes'
import { ObservationTypeFormDialog } from '@/pages/observation-types/ObservationTypeFormDialog'
import { ConfirmationCancelledError } from '@/lib/operation-confirmation'
import type { ObservationType } from '@/types/entities'

export function ObservationTypesPage() {
  const types = useObservationTypes()
  const remove = useDeleteObservationType()
  const [editing, setEditing] = useState<ObservationType | null | undefined>(undefined)
  const [error, setError] = useState('')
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
  return <Stack gap={4}>
    <Stack align="end"><Button icon="sh-plus" onClick={() => setEditing(null)}>Nuevo tipo de observación</Button></Stack>
    {(types.isError || error) && <Alert tone="error">{error || 'No se pudieron cargar los tipos de observación.'}</Alert>}
    <ListTableCard title="Tipos de observación" columns={columns} rows={types.data ?? []} rowKey={(type) => type.id} loading={types.isPending} empty={<EmptyState title="No hay tipos de observación registrados." />} />
    {editing !== undefined && <ObservationTypeFormDialog type={editing} onClose={() => setEditing(undefined)} />}
  </Stack>
}
