import { useMemo, useRef, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { DataTable, DataTableRowActions, DataTableToolbar } from '@/components/shared/data-table'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useDeleteDestination, useDestinationsList } from '@/hooks/useDestinations'
import { useSlashFocus } from '@/hooks/useSlashFocus'
import { DestinationFormDialog } from '@/pages/destinations/DestinationFormDialog'
import { matchesDestinationSearch } from '@/pages/destinations/destination-search'
import type { Destination } from '@/types/entities'

const PAGE_SIZE = 8
const SEARCH_FETCH_LIMIT = 100

export function DestinationsListPage() {
  const searchRef = useRef<HTMLInputElement>(null)
  useSlashFocus(searchRef)
  const [page, setPage] = useState(1)
  const [searchPage, setSearchPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editingDestination, setEditingDestination] = useState<Destination | null>(null)
  const [deletingDestination, setDeletingDestination] = useState<Destination | null>(null)

  const searchTerm = useDebouncedValue(searchInput, 300)
  const isSearching = searchTerm.trim().length > 0

  const handleSearchChange = (value: string) => {
    setSearchInput(value)
    setSearchPage(1)
  }

  const { data, isPending, isError } = useDestinationsList(
    isSearching ? { page: 1, limit: SEARCH_FETCH_LIMIT } : { page, limit: PAGE_SIZE },
  )
  const deleteDestination = useDeleteDestination()

  const filteredDestinations = useMemo(
    () =>
      isSearching && data ? data.data.filter((destination) => matchesDestinationSearch(destination, searchTerm)) : null,
    [isSearching, data, searchTerm],
  )

  const visibleDestinations = isSearching
    ? (filteredDestinations ?? []).slice((searchPage - 1) * PAGE_SIZE, searchPage * PAGE_SIZE)
    : (data?.data ?? [])

  const paginationMeta = isSearching
    ? { page: searchPage, limit: PAGE_SIZE, total: filteredDestinations?.length ?? 0 }
    : data?.meta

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
    <div data-slot="destination-list" className="flex min-w-0 flex-col gap-5">
      <DataTableToolbar search={{
        inputRef: searchRef, value: searchInput, onChange: handleSearchChange,
        label: 'Buscar destino', placeholder: 'Buscar por descripción...',
      }} actions={
        <Button onClick={openCreateDialog}><Plus aria-hidden="true" />Nuevo destino</Button>
      } />

      {isError ? (
        <Alert variant="destructive"><AlertDescription>No se pudo cargar la lista de destinos. Verifica tu conexión e intenta nuevamente.</AlertDescription></Alert>
      ) : (
        <DataTable
          title="Listado"
          columns={columns}
          data={visibleDestinations}
          getRowId={(destination) => destination.id}
          loading={isPending}
          loadingRows={PAGE_SIZE}
          onRowClick={openEditDialog}
          empty={
            <div data-slot="destination-list-empty" className="flex flex-col items-start gap-3 text-left">
              <strong data-slot="destination-list-empty-title" className="text-sm font-semibold">{isSearching ? 'No se encontraron destinos para esa búsqueda.' : 'Aún no hay destinos registrados.'}</strong>
              {!isSearching && (
                <Button variant="ghost" onClick={openCreateDialog}><Plus aria-hidden="true" />Registrar el primero</Button>
              )}
            </div>
          }
          pagination={paginationMeta && { meta: paginationMeta, onPageChange: isSearching ? setSearchPage : setPage }}
        />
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
