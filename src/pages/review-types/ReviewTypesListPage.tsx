import { useMemo, useRef, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { DataTable, DataTableRowActions, DataTableToolbar } from '@/components/shared/data-table'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useDeleteReviewType, useReviewTypesList } from '@/hooks/useReviewTypes'
import { useSlashFocus } from '@/hooks/useSlashFocus'
import { ReviewTypeFormDialog } from '@/pages/review-types/ReviewTypeFormDialog'
import { matchesReviewTypeSearch } from '@/pages/review-types/review-type-search'
import type { ReviewType } from '@/types/entities'

const PAGE_SIZE = 8
const SEARCH_FETCH_LIMIT = 100

export function ReviewTypesListPage() {
  const searchRef = useRef<HTMLInputElement>(null)
  useSlashFocus(searchRef)
  const [page, setPage] = useState(1)
  const [searchPage, setSearchPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editingReviewType, setEditingReviewType] = useState<ReviewType | null>(null)
  const [deletingReviewType, setDeletingReviewType] = useState<ReviewType | null>(null)

  const searchTerm = useDebouncedValue(searchInput, 300)
  const isSearching = searchTerm.trim().length > 0

  const handleSearchChange = (value: string) => {
    setSearchInput(value)
    setSearchPage(1)
  }

  const { data, isPending, isError } = useReviewTypesList(
    isSearching ? { page: 1, limit: SEARCH_FETCH_LIMIT } : { page, limit: PAGE_SIZE },
  )
  const deleteReviewType = useDeleteReviewType()

  const filteredReviewTypes = useMemo(
    () =>
      isSearching && data ? data.data.filter((reviewType) => matchesReviewTypeSearch(reviewType, searchTerm)) : null,
    [isSearching, data, searchTerm],
  )

  const visibleReviewTypes = isSearching
    ? (filteredReviewTypes ?? []).slice((searchPage - 1) * PAGE_SIZE, searchPage * PAGE_SIZE)
    : (data?.data ?? [])

  const paginationMeta = isSearching
    ? { page: searchPage, limit: PAGE_SIZE, total: filteredReviewTypes?.length ?? 0 }
    : data?.meta

  const openCreateDialog = () => {
    setEditingReviewType(null)
    setFormOpen(true)
  }

  const openEditDialog = (reviewType: ReviewType) => {
    setEditingReviewType(reviewType)
    setFormOpen(true)
  }

  const confirmDelete = async () => {
    if (!deletingReviewType) return
    await deleteReviewType.mutateAsync(deletingReviewType.id)
    setDeletingReviewType(null)
  }

  const columns: ColumnDef<ReviewType>[] = [
    { accessorKey: 'name', meta: { label: 'Nombre del tipo de revisión' } },
    {
      accessorKey: 'description', meta: { label: 'Descripción' },
      cell: ({ row }) => row.original.description || '—',
    },
    {
      id: 'actions', meta: { label: 'Acciones', align: 'right' },
      cell: ({ row: { original: reviewType } }) => (
        <DataTableRowActions label={`Acciones de ${reviewType.name}`} actions={[
          { label: 'Editar', icon: Pencil, onSelect: () => openEditDialog(reviewType) },
          { label: 'Eliminar', icon: Trash2, destructive: true, onSelect: () => setDeletingReviewType(reviewType) },
        ]} />
      ),
    },
  ]

  return (
    <div data-slot="review-type-list" className="flex min-w-0 flex-col gap-5">
      <DataTableToolbar search={{
        inputRef: searchRef, value: searchInput, onChange: handleSearchChange,
        label: 'Buscar tipo de revisión', placeholder: 'Buscar por nombre de tipo de revisión...',
      }} actions={
        <Button onClick={openCreateDialog}><Plus aria-hidden="true" />Nuevo tipo de revisión</Button>
      } />

      {isError ? (
        <Alert variant="destructive"><AlertDescription>No se pudo cargar la lista de tipos de revisión. Verifica tu conexión e intenta nuevamente.</AlertDescription></Alert>
      ) : (
        <DataTable
          title="Listado"
          columns={columns}
          data={visibleReviewTypes}
          getRowId={(reviewType) => reviewType.id}
          loading={isPending}
          loadingRows={PAGE_SIZE}
          onRowClick={openEditDialog}
          empty={
            <div data-slot="review-type-list-empty" className="flex flex-col items-start gap-3 text-left">
              <strong data-slot="review-type-list-empty-title" className="text-sm font-semibold">{isSearching ? 'No se encontraron tipos de revisión para esa búsqueda.' : 'Aún no hay tipos de revisión registrados.'}</strong>
              {!isSearching && (
                <Button variant="ghost" onClick={openCreateDialog}><Plus aria-hidden="true" />Registrar el primero</Button>
              )}
            </div>
          }
          pagination={paginationMeta && { meta: paginationMeta, onPageChange: isSearching ? setSearchPage : setPage }}
        />
      )}

      {formOpen && (
        <ReviewTypeFormDialog open={formOpen} onClose={() => setFormOpen(false)} reviewType={editingReviewType} />
      )}

      <ConfirmDialog
        open={Boolean(deletingReviewType)}
        onClose={() => setDeletingReviewType(null)}
        onConfirm={confirmDelete}
        loading={deleteReviewType.isPending}
        title="Eliminar tipo de revisión"
        description={
          deletingReviewType && (
            <>
              ¿Seguro que deseas eliminar el tipo de revisión <strong>{deletingReviewType.name}</strong>? Esta acción no se puede
              deshacer.
            </>
          )
        }
      />
    </div>
  )
}
