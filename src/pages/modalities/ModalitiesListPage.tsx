import { useMemo, useRef, useState } from 'react'
import { Alert, Button, EmptyState, FilterBar, IconButton, Input, Stack, Tooltip, type Column } from '@hrl/core-ui'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { ListTableCard } from '@/components/shared/ListTableCard'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useDeleteModality, useModalitiesList } from '@/hooks/useModalities'
import { useSlashFocus } from '@/hooks/useSlashFocus'
import { ModalityFormDialog } from '@/pages/modalities/ModalityFormDialog'
import { matchesModalitySearch } from '@/pages/modalities/modality-search'
import type { Modality } from '@/types/entities'

const PAGE_SIZE = 6
const SEARCH_FETCH_LIMIT = 100

export function ModalitiesListPage() {
  const searchRef = useRef<HTMLInputElement>(null)
  useSlashFocus(searchRef)
  const [page, setPage] = useState(1)
  const [searchPage, setSearchPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editingModality, setEditingModality] = useState<Modality | null>(null)
  const [deletingModality, setDeletingModality] = useState<Modality | null>(null)

  const searchTerm = useDebouncedValue(searchInput, 300)
  const isSearching = searchTerm.trim().length > 0

  const handleSearchChange = (value: string) => {
    setSearchInput(value)
    setSearchPage(1)
  }

  const { data, isPending, isError } = useModalitiesList(
    isSearching ? { page: 1, limit: SEARCH_FETCH_LIMIT } : { page, limit: PAGE_SIZE },
  )
  const deleteModality = useDeleteModality()

  const filteredModalities = useMemo(
    () => (isSearching && data ? data.data.filter((modality) => matchesModalitySearch(modality, searchTerm)) : null),
    [isSearching, data, searchTerm],
  )

  const visibleModalities = isSearching
    ? (filteredModalities ?? []).slice((searchPage - 1) * PAGE_SIZE, searchPage * PAGE_SIZE)
    : (data?.data ?? [])

  const paginationMeta = isSearching
    ? { page: searchPage, limit: PAGE_SIZE, total: filteredModalities?.length ?? 0 }
    : data?.meta

  const openCreateDialog = () => {
    setEditingModality(null)
    setFormOpen(true)
  }

  const openEditDialog = (modality: Modality) => {
    setEditingModality(modality)
    setFormOpen(true)
  }

  const confirmDelete = async () => {
    if (!deletingModality) return
    await deleteModality.mutateAsync(deletingModality.id)
    setDeletingModality(null)
  }

  const columns: Column<Modality>[] = [
    { key: 'name', label: 'Nombre' },
    {
      key: 'fee', label: 'Costo',
      render: (modality) => (
        // hrl-nativo: importe con formato monoespaciado; el kit no tiene primitivo de texto.
        <span className="ex-catalog-fee">{modality.fee.toFixed(2)}</span>
      ),
    },
    {
      key: 'actions', label: 'Acciones', align: 'right',
      render: (modality) => (
        <Stack direction="row" justify="end" gap={2}>
          <Tooltip title="Editar" focusable={false}>
            <IconButton icon="sh-pencil" className="ex-catalog-edit" onClick={() => openEditDialog(modality)} aria-label={`Editar ${modality.name}`} />
          </Tooltip>
          <Tooltip title="Eliminar" focusable={false}>
            <IconButton icon="sh-trash" className="ex-catalog-delete"
              onClick={() => setDeletingModality(modality)} aria-label={`Eliminar ${modality.name}`} />
          </Tooltip>
        </Stack>
      ),
    },
  ]

  return (
    <Stack gap={5}>
      <FilterBar columns={2} actions={
        <Button onClick={openCreateDialog} icon="sh-plus">Nueva modalidad</Button>
      }>
        {/* hrl-nativo: puente de ref para conservar el atajo /; Input del kit no expone ref. */}
        <div ref={(element) => { searchRef.current = element?.querySelector('input') ?? null }}>
          <Input label="Buscar modalidad" labelHidden searchIcon value={searchInput}
            onChange={(event) => handleSearchChange(event.target.value)} placeholder="Buscar por nombre..." />
        </div>
      </FilterBar>

      {isError ? (
        <Alert tone="error">No se pudo cargar la lista de modalidades. Verifica tu conexión e intenta nuevamente.</Alert>
      ) : (
        <ListTableCard editOnRowClick title="Listado" columns={columns} rows={visibleModalities} rowKey={(modality) => modality.id}
          loading={isPending} loadingRows={PAGE_SIZE}
          empty={
            <EmptyState title={isSearching ? 'No se encontraron modalidades para esa búsqueda.' : 'Aún no hay modalidades registradas.'}>
              {!(isSearching) && (
                <Button tone="ghost" onClick={openCreateDialog} icon="sh-plus">Registrar la primera</Button>
              )}
            </EmptyState>
          }
          pagination={paginationMeta && { meta: paginationMeta, onPageChange: isSearching ? setSearchPage : setPage }} />
      )}

      {formOpen && (
        <ModalityFormDialog open={formOpen} onClose={() => setFormOpen(false)} modality={editingModality} />
      )}

      <ConfirmDialog
        open={Boolean(deletingModality)}
        onClose={() => setDeletingModality(null)}
        onConfirm={confirmDelete}
        loading={deleteModality.isPending}
        title="Eliminar modalidad"
        description={
          deletingModality && (
            <>
              {/* hrl-nativo: enfasis semantico del registro que se eliminara. */}
              ¿Seguro que deseas eliminar <strong>{deletingModality.name}</strong>? Esta acción no se puede deshacer.
            </>
          )
        }
      />
    </Stack>
  )
}
