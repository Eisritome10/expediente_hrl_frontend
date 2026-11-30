import { useMemo, useRef, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { DataTable, DataTableRowActions, DataTableToolbar } from '@/components/shared/data-table'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useDeleteModality, useModalitiesList } from '@/hooks/useModalities'
import { useSlashFocus } from '@/hooks/useSlashFocus'
import { ModalityFormDialog } from '@/pages/modalities/ModalityFormDialog'
import { matchesModalitySearch } from '@/pages/modalities/modality-search'
import type { Modality } from '@/types/entities'

const PAGE_SIZE = 8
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

  const columns: ColumnDef<Modality>[] = [
    { accessorKey: 'name', meta: { label: 'Nombre' } },
    {
      accessorKey: 'fee', meta: { label: 'Costo', mono: true, className: 'text-xs text-muted-foreground' },
      cell: ({ row }) => row.original.fee.toFixed(2),
    },
    {
      id: 'actions', meta: { label: 'Acciones', align: 'right' },
      cell: ({ row: { original: modality } }) => (
        <DataTableRowActions label={`Acciones de ${modality.name}`} actions={[
          { label: 'Editar', icon: Pencil, onSelect: () => openEditDialog(modality) },
          { label: 'Eliminar', icon: Trash2, destructive: true, onSelect: () => setDeletingModality(modality) },
        ]} />
      ),
    },
  ]

  return (
    <div data-slot="modality-list" className="flex min-w-0 flex-col gap-5">
      <DataTableToolbar search={{
        inputRef: searchRef, value: searchInput, onChange: handleSearchChange,
        label: 'Buscar modalidad', placeholder: 'Buscar por nombre...',
      }} actions={
        <Button onClick={openCreateDialog}><Plus aria-hidden="true" />Nueva modalidad</Button>
      } />

      {isError ? (
        <Alert variant="destructive"><AlertDescription>No se pudo cargar la lista de modalidades. Verifica tu conexión e intenta nuevamente.</AlertDescription></Alert>
      ) : (
        <DataTable
          title="Listado"
          columns={columns}
          data={visibleModalities}
          getRowId={(modality) => modality.id}
          loading={isPending}
          loadingRows={PAGE_SIZE}
          onRowClick={openEditDialog}
          empty={
            <div data-slot="modality-list-empty" className="flex flex-col items-start gap-3 text-left">
              <strong data-slot="modality-list-empty-title" className="text-sm font-semibold">{isSearching ? 'No se encontraron modalidades para esa búsqueda.' : 'Aún no hay modalidades registradas.'}</strong>
              {!isSearching && (
                <Button variant="ghost" onClick={openCreateDialog}><Plus aria-hidden="true" />Registrar la primera</Button>
              )}
            </div>
          }
          pagination={paginationMeta && { meta: paginationMeta, onPageChange: isSearching ? setSearchPage : setPage }}
        />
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
              ¿Seguro que deseas eliminar <strong>{deletingModality.name}</strong>? Esta acción no se puede deshacer.
            </>
          )
        }
      />
    </div>
  )
}
