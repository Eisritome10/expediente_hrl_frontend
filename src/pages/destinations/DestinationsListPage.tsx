import { useMemo, useRef, useState } from 'react'
import { Alert, Button, EmptyState, FilterBar, IconButton, Input, Stack, Tooltip, type Column } from '@hrl/core-ui'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { ListTableCard } from '@/components/shared/ListTableCard'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useDeleteDestination, useDestinationsList } from '@/hooks/useDestinations'
import { useSlashFocus } from '@/hooks/useSlashFocus'
import { DestinationFormDialog } from '@/pages/destinations/DestinationFormDialog'
import { matchesDestinationSearch } from '@/pages/destinations/destination-search'
import type { Destination } from '@/types/entities'

const PAGE_SIZE = 6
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

  const columns: Column<Destination>[] = [
    { key: 'description', label: 'Descripción' },
    { key: 'departmentHead', label: 'Jefe de departamento', render: (destination) => destination.departmentHead || '—' },
    {
      key: 'actions',
      label: 'Acciones',
      align: 'right',
      render: (destination) => (
        <Stack direction="row" justify="end" gap={2}>
          <Tooltip title="Editar" focusable={false}>
            <IconButton icon="sh-pencil" className="ex-catalog-edit" onClick={() => openEditDialog(destination)} aria-label={`Editar ${destination.description}`} />
          </Tooltip>
          <Tooltip title="Eliminar" focusable={false}>
            <IconButton icon="sh-trash" className="ex-catalog-delete"
              onClick={() => setDeletingDestination(destination)} aria-label={`Eliminar ${destination.description}`} />
          </Tooltip>
        </Stack>
      ),
    },
  ]

  return (
    <Stack gap={5} className="ex-compact-catalog-list">
      <FilterBar columns={2} actions={
        <Button onClick={openCreateDialog} icon="sh-plus">Nuevo destino</Button>
      }>
        {/* hrl-nativo: puente de ref para conservar el atajo /; Input del kit no expone ref. */}
        <div ref={(element) => { searchRef.current = element?.querySelector('input') ?? null }}>
          <Input
            label="Buscar destino"
            labelHidden
            searchIcon
            value={searchInput}
            onChange={(event) => handleSearchChange(event.target.value)}
            placeholder="Buscar por descripción..."
          />
        </div>
      </FilterBar>

      {isError ? (
        <Alert tone="error">No se pudo cargar la lista de destinos. Verifica tu conexión e intenta nuevamente.</Alert>
      ) : (
        <ListTableCard editOnRowClick
          title="Listado"
          columns={columns}
          rows={visibleDestinations}
          rowKey={(destination) => destination.id}
          loading={isPending}
          loadingRows={PAGE_SIZE}
          empty={
            <EmptyState title={isSearching ? 'No se encontraron destinos para esa búsqueda.' : 'Aún no hay destinos registrados.'}>
              {!isSearching && (
                <Button tone="ghost" onClick={openCreateDialog} icon="sh-plus">Registrar el primero</Button>
              )}
            </EmptyState>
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
    </Stack>
  )
}
