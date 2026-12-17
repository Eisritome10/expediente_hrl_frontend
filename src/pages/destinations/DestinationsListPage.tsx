import { useRef, useState, type ReactNode } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Button, Stack } from '@hrl/core-ui'
import { DataTable, DataTableRowActions } from '@/components/shared/data-table'
import { useIsDesktop } from '@/hooks/useIsDesktop'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EmptyState } from '@/components/shared/EmptyState'
import { EntityCard, EntityCardSkeleton } from '@/components/shared/list/EntityCard'
import { InfiniteList } from '@/components/shared/list/InfiniteList'
import { ListHeading } from '@/components/shared/list/ListHeading'
import { ListToolbar } from '@/components/shared/list/ListToolbar'
import { NewEntityButton } from '@/components/shared/list/NewEntityButton'
import { StatusBadge } from '@/components/shared/status-badge'
import { useDeleteDestination, useInfiniteDestinationsList, usePagedDestinationsList } from '@/hooks/useDestinations'
import { useListSearch } from '@/hooks/useListSearch'
import { useResetScrollOnChange } from '@/hooks/useResetScrollOnChange'
import { useSlashFocus } from '@/hooks/useSlashFocus'
import { DestinationFormDialog } from '@/pages/destinations/DestinationFormDialog'
import { DESTINATION_TYPE_LABELS } from '@/pages/destinations/destination-types'
import type { Destination } from '@/types/entities'

export function DestinationsListPage() {
  const isDesktop = useIsDesktop()
  const searchRef = useRef<HTMLInputElement>(null)
  useSlashFocus(searchRef)
  const [searchInput, setSearchInput] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editingDestination, setEditingDestination] = useState<Destination | null>(null)
  const [deletingDestination, setDeletingDestination] = useState<Destination | null>(null)

  const search = useListSearch(searchInput)
  const hasCriteria = Boolean(search)
  const deleteDestination = useDeleteDestination()

  const openCreateDialog = () => {
    setEditingDestination(null)
    setFormOpen(true)
  }

  const openEditDialog = (destination: Destination) => {
    setEditingDestination(destination)
    setFormOpen(true)
  }

  const confirmDelete = async () => {
    if (!deletingDestination) return
    await deleteDestination.mutateAsync(deletingDestination.id)
    setDeletingDestination(null)
  }

  const empty = <EmptyState data-slot="destination-list-empty"
    title={hasCriteria ? 'No se encontraron destinos para esa búsqueda.' : 'Aún no hay destinos registrados.'}
    action={!hasCriteria && (
      <Button data-slot="button" type="button" tone="plain" icon="sh-plus" onClick={openCreateDialog}>Registrar el primero</Button>
    )} />

  const columns: ColumnDef<Destination>[] = [
    { accessorKey: 'description', meta: { label: 'Descripción' } },
    {
      accessorKey: 'departmentHead', meta: { label: 'Jefe de departamento' },
      cell: ({ row }) => row.original.departmentHead || '—',
    },
    {
      accessorKey: 'type', meta: { label: 'Tipo' },
      cell: ({ row }) => (row.original.type ? DESTINATION_TYPE_LABELS[row.original.type] : '—'),
    },
    {
      id: 'actions', meta: { label: 'Acciones', align: 'right' },
      cell: ({ row: { original: destination } }) => (
        <DataTableRowActions label={`Acciones de ${destination.description}`} actions={[
          { label: 'Editar', icon: 'sh-pencil', onSelect: () => openEditDialog(destination) },
          { label: 'Eliminar', icon: 'sh-trash', destructive: true, onSelect: () => setDeletingDestination(destination) },
        ]} />
      ),
    },
  ]

  return (
    <Stack gap={3} data-slot="destination-list" className="ex-admin__page">
      <Stack direction="row" justify="end" className="ex-admin__new-row">
        <NewEntityButton shortLabel="Nuevo" label="Nuevo destino" onClick={openCreateDialog} />
      </Stack>
      <ListToolbar searchRef={searchRef} search={searchInput} onSearchChange={setSearchInput}
        searchLabel="Buscar destino" placeholder="Buscar por descripción..." />
      {isDesktop ? (
        <DesktopDestinations search={search} columns={columns} onEdit={openEditDialog} empty={empty} />
      ) : (
        <MobileDestinations search={search} onEdit={openEditDialog} onDelete={setDeletingDestination} empty={empty} />
      )}

      {formOpen && (
        <DestinationFormDialog open={formOpen} onClose={() => setFormOpen(false)} destination={editingDestination} />
      )}

      <ConfirmDialog
        open={Boolean(deletingDestination)}
        onClose={() => setDeletingDestination(null)}
        onConfirm={confirmDelete}
        loading={deleteDestination.isPending}
        title="Eliminar destino"
        description={
          deletingDestination && (
            <>
              ¿Seguro que deseas eliminar <strong>{deletingDestination.description}</strong>? Esta acción no se puede
              deshacer.
            </>
          )
        }
      />
    </Stack>
  )
}

function DesktopDestinations({ search, columns, onEdit, empty }: {
  search?: string
  columns: ColumnDef<Destination>[]
  onEdit(item: Destination): void
  empty: ReactNode
}) {
  const list = usePagedDestinationsList({ search })
  return <>
    <ListHeading total={list.meta?.total} />
    <div className="ex-admin__table" onClickCapture={(event) => {
      // Focus the clicked row so the dialog can restore focus when it closes.
      const target = event.target
      if (target instanceof Element && !target.closest('button, a, input, select, textarea, [role="button"]')) {
        target.closest('tr')?.focus()
      }
    }}>
      <DataTable title="Listado" columns={columns} data={list.items}
        getRowId={(item) => item.id} loading={list.isPending}
        error={list.isError ? 'No se pudo cargar la lista de destinos. Verifica tu conexión e intenta nuevamente.' : undefined}
        onRowClick={onEdit} empty={empty}
        pagination={list.meta && { meta: list.meta, onPageChange: list.setPage, onPerPageChange: list.setLimit }} />
    </div>
  </>
}

function MobileDestinations({ search, onEdit, onDelete, empty }: {
  search?: string
  onEdit(item: Destination): void
  onDelete(item: Destination): void
  empty: ReactNode
}) {
  const list = useInfiniteDestinationsList({ search })
  useResetScrollOnChange(JSON.stringify({ search }))
  return <>
    <ListHeading total={list.total} />
    <div className="ex-destinations__mobile">
      <InfiniteList list={list}
        renderItem={(destination) => (
          <EntityCard kind="Descripción" title={destination.description} onOpen={() => onEdit(destination)}
            actionsLabel={`Acciones de ${destination.description}`} actions={[
              { label: 'Editar', icon: 'sh-pencil', onSelect: () => onEdit(destination) },
              { label: 'Eliminar', icon: 'sh-trash', destructive: true, onSelect: () => onDelete(destination) },
            ]}
            badge={destination.type && (
              <StatusBadge tone="neutral"><span className="hrl-oculto-visual">Tipo: </span>{DESTINATION_TYPE_LABELS[destination.type]}</StatusBadge>
            )}>
            <Stack as="dl" direction="row" align="baseline" wrap gap={1} className="ex-destinations__meta">
              <div className="ex-destinations__meta-item">
                <dt className="ex-destinations__meta-label">Jefe de departamento</dt>
                <dd className="ex-destinations__meta-value">{destination.departmentHead || '—'}</dd>
              </div>
            </Stack>
          </EntityCard>
        )}
        renderSkeleton={() => <EntityCardSkeleton />}
        noun="destinos" loadingLabel="Cargando destinos…"
        errorMessage="No se pudo cargar la lista de destinos. Verifica tu conexión e intenta nuevamente."
        nextErrorMessage="No se pudieron cargar más destinos."
        empty={empty}
      />
    </div>
  </>
}
