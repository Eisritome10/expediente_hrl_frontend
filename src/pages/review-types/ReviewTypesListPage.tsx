import { useMemo, useRef, useState } from 'react'
import { Alert, Button, EmptyState, FilterBar, IconButton, Input, Stack, Tooltip, type Column } from '@hrl/core-ui'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { ListTableCard } from '@/components/shared/ListTableCard'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useDeleteReviewType, useReviewTypesList } from '@/hooks/useReviewTypes'
import { useSlashFocus } from '@/hooks/useSlashFocus'
import { ReviewTypeFormDialog } from '@/pages/review-types/ReviewTypeFormDialog'
import { matchesReviewTypeSearch } from '@/pages/review-types/review-type-search'
import type { ReviewType } from '@/types/entities'

const PAGE_SIZE = 6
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

  const columns: Column<ReviewType>[] = [
    { key: 'name', label: 'Nombre del tipo de revisión' },
    { key: 'description', label: 'Descripción', render: (item) => item.description || '—' },
    {
      key: 'actions',
      label: 'Acciones',
      align: 'right',
      render: (reviewType) => (
        <Stack direction="row" justify="end" gap={2}>
          <Tooltip title="Editar" focusable={false}>
            <IconButton icon="sh-pencil" className="ex-catalog-edit" onClick={() => openEditDialog(reviewType)} aria-label={`Editar ${reviewType.name}`} />
          </Tooltip>
          <Tooltip title="Eliminar" focusable={false}>
            <IconButton icon="sh-trash" className="ex-catalog-delete"
              onClick={() => setDeletingReviewType(reviewType)} aria-label={`Eliminar ${reviewType.name}`} />
          </Tooltip>
        </Stack>
      ),
    },
  ]

  return (
    <Stack gap={5}>
      <FilterBar columns={2} actions={
        <Button onClick={openCreateDialog} icon="sh-plus">Nuevo tipo de revisión</Button>
      }>
        {/* hrl-nativo: puente de ref para conservar el atajo /; Input del kit no expone ref. */}
        <div ref={(element) => { searchRef.current = element?.querySelector('input') ?? null }}>
          <Input
            label="Buscar tipo de revisión"
            labelHidden
            searchIcon
            value={searchInput}
            onChange={(event) => handleSearchChange(event.target.value)}
            placeholder="Buscar por nombre de tipo de revisión..."
          />
        </div>
      </FilterBar>

      {isError ? (
        <Alert tone="error">No se pudo cargar la lista de tipos de revisión. Verifica tu conexión e intenta nuevamente.</Alert>
      ) : (
        <ListTableCard editOnRowClick
          title="Listado"
          columns={columns}
          rows={visibleReviewTypes}
          rowKey={(reviewType) => reviewType.id}
          loading={isPending}
          loadingRows={PAGE_SIZE}
          empty={
            <EmptyState title={isSearching ? 'No se encontraron tipos de revisión para esa búsqueda.' : 'Aún no hay tipos de revisión registrados.'}>
              {!isSearching && (
                <Button tone="ghost" onClick={openCreateDialog} icon="sh-plus">Registrar el primero</Button>
              )}
            </EmptyState>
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
    </Stack>
  )
}
