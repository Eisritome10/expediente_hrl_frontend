import { useRef, useState, type ReactNode } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { DataTable, DataTableRowActions } from '@/components/shared/data-table'
import { useIsDesktop } from '@/hooks/useIsDesktop'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EntityCard, EntityCardSkeleton } from '@/components/shared/list/EntityCard'
import { InfiniteList } from '@/components/shared/list/InfiniteList'
import { ListHeading } from '@/components/shared/list/ListHeading'
import { ListToolbar } from '@/components/shared/list/ListToolbar'
import { NewEntityButton } from '@/components/shared/list/NewEntityButton'
import { useDeleteDestination, useInfiniteDestinationsList, usePagedDestinationsList } from '@/hooks/useDestinations'
import { useListSearch } from '@/hooks/useListSearch'
import { useResetScrollOnChange } from '@/hooks/useResetScrollOnChange'
import { useSlashFocus } from '@/hooks/useSlashFocus'
import { DestinationFormDialog } from '@/pages/destinations/DestinationFormDialog'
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

  const empty = <div data-slot="destination-list-empty" className="flex flex-col items-start gap-3 text-left">
    <strong data-slot="destination-list-empty-title" className="text-sm font-semibold">{hasCriteria ? 'No se encontraron destinos para esa búsqueda.' : 'Aún no hay destinos registrados.'}</strong>
    {!hasCriteria && (
      <Button variant="ghost" onClick={openCreateDialog}><Plus aria-hidden="true" />Registrar el primero</Button>
    )}
  </div>

  const columns: ColumnDef<Destination>[] = [
    { accessorKey: 'description', meta: { label: 'Descripción' } },
    {
      accessorKey: 'departmentHead', meta: { label: 'Jefe de departamento' },
      cell: ({ row }) => row.original.departmentHead || '—',
    },
    {
      id: 'actions', meta: { label: 'Acciones', align: 'right' },
      cell: ({ row: { original: destination } }) => (
        <DataTableRowActions label={`Acciones de ${destination.description}`} actions={[
          { label: 'Editar', icon: Pencil, onSelect: () => openEditDialog(destination) },
          { label: 'Eliminar', icon: Trash2, destructive: true, onSelect: () => setDeletingDestination(destination) },
        ]} />
      ),
    },
  ]

  return (
    <div data-slot="destination-list" className="flex min-w-0 flex-col gap-3 [&_[data-slot=entity-card]_h3]:line-clamp-none">
      <div className="flex justify-end">
        <NewEntityButton shortLabel="Nuevo" label="Nuevo destino" onClick={openCreateDialog} />
      </div>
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
    </div>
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
    {list.isError ? (
      <Alert variant="destructive"><AlertDescription>No se pudo cargar la lista de destinos. Verifica tu conexión e intenta nuevamente.</AlertDescription></Alert>
    ) : (
      <div className="[&_[data-slot=card-header]]:hidden" onClickCapture={(event) => {
        // Focus the clicked row so the dialog can restore focus when it closes.
        const target = event.target
        if (target instanceof Element && !target.closest('button, a, input, select, textarea, [role="button"]')) {
          target.closest('tr')?.focus()
        }
      }}>
        <DataTable title="Listado" columns={columns} data={list.items}
          getRowId={(item) => item.id} loading={list.isPending} loadingRows={8}
          onRowClick={onEdit} empty={empty}
          pagination={list.meta && { meta: list.meta, onPageChange: list.setPage }} />
      </div>
    )}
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
    <InfiniteList list={list}
      renderItem={(destination) => (
        <EntityCard kind="Descripción" title={destination.description} onOpen={() => onEdit(destination)}
          actionsLabel={`Acciones de ${destination.description}`} actions={[
            { label: 'Editar', icon: Pencil, onSelect: () => onEdit(destination) },
            { label: 'Eliminar', icon: Trash2, destructive: true, onSelect: () => onDelete(destination) },
          ]} details={[
            { label: 'Jefe de departamento', value: destination.departmentHead || '—', wide: true },
          ]} />
      )}
      renderSkeleton={() => <EntityCardSkeleton />}
      noun="destinos" loadingLabel="Cargando destinos…"
      errorMessage="No se pudo cargar la lista de destinos. Verifica tu conexión e intenta nuevamente."
      nextErrorMessage="No se pudieron cargar más destinos."
      empty={empty}
    />
  </>
}
