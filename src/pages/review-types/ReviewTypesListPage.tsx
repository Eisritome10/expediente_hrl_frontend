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
import { useDeleteReviewType, useInfiniteReviewTypesList, usePagedReviewTypesList } from '@/hooks/useReviewTypes'
import { useListSearch } from '@/hooks/useListSearch'
import { useResetScrollOnChange } from '@/hooks/useResetScrollOnChange'
import { useSlashFocus } from '@/hooks/useSlashFocus'
import { ReviewTypeFormDialog } from '@/pages/review-types/ReviewTypeFormDialog'
import type { ReviewType } from '@/types/entities'

export function ReviewTypesListPage() {
  const isDesktop = useIsDesktop()
  const searchRef = useRef<HTMLInputElement>(null)
  useSlashFocus(searchRef)
  const [searchInput, setSearchInput] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editingReviewType, setEditingReviewType] = useState<ReviewType | null>(null)
  const [deletingReviewType, setDeletingReviewType] = useState<ReviewType | null>(null)

  const search = useListSearch(searchInput)
  const hasCriteria = Boolean(search)
  const deleteReviewType = useDeleteReviewType()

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

  const empty = <div data-slot="review-type-list-empty" className="flex flex-col items-start gap-3 text-left">
    <strong data-slot="review-type-list-empty-title" className="text-sm font-semibold">{hasCriteria ? 'No se encontraron tipos de revisión para esa búsqueda.' : 'Aún no hay tipos de revisión registrados.'}</strong>
    {!hasCriteria && (
      <Button variant="ghost" onClick={openCreateDialog}><Plus aria-hidden="true" />Registrar el primero</Button>
    )}
  </div>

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
    <div data-slot="review-type-list" className="flex min-w-0 flex-col gap-3 [&_[data-slot=entity-card]_h3]:line-clamp-none">
      <div className="flex justify-end">
        <NewEntityButton shortLabel="Nuevo" label="Nuevo tipo de revisión" onClick={openCreateDialog} />
      </div>
      <ListToolbar searchRef={searchRef} search={searchInput} onSearchChange={setSearchInput}
        searchLabel="Buscar tipo de revisión" placeholder="Buscar por nombre de tipo de revisión..." />
      {isDesktop ? (
        <DesktopReviewTypes search={search} columns={columns} onEdit={openEditDialog} empty={empty} />
      ) : (
        <MobileReviewTypes search={search} onEdit={openEditDialog} onDelete={setDeletingReviewType} empty={empty} />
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

function DesktopReviewTypes({ search, columns, onEdit, empty }: {
  search?: string
  columns: ColumnDef<ReviewType>[]
  onEdit(item: ReviewType): void
  empty: ReactNode
}) {
  const list = usePagedReviewTypesList({ search })
  return <>
    <ListHeading total={list.meta?.total} />
    {list.isError ? (
      <Alert variant="destructive"><AlertDescription>No se pudo cargar la lista de tipos de revisión. Verifica tu conexión e intenta nuevamente.</AlertDescription></Alert>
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

function MobileReviewTypes({ search, onEdit, onDelete, empty }: {
  search?: string
  onEdit(item: ReviewType): void
  onDelete(item: ReviewType): void
  empty: ReactNode
}) {
  const list = useInfiniteReviewTypesList({ search })
  useResetScrollOnChange(JSON.stringify({ search }))
  return <>
    <ListHeading total={list.total} />
    <InfiniteList list={list}
      renderItem={(reviewType) => (
        <EntityCard kind="Nombre del tipo de revisión" title={reviewType.name} onOpen={() => onEdit(reviewType)}
          actionsLabel={`Acciones de ${reviewType.name}`} actions={[
            { label: 'Editar', icon: Pencil, onSelect: () => onEdit(reviewType) },
            { label: 'Eliminar', icon: Trash2, destructive: true, onSelect: () => onDelete(reviewType) },
          ]} details={[
            { label: 'Descripción', value: reviewType.description || '—', wide: true },
          ]} />
      )}
      renderSkeleton={() => <EntityCardSkeleton />}
      noun="tipos de revisión" loadingLabel="Cargando tipos de revisión…"
      errorMessage="No se pudo cargar la lista de tipos de revisión. Verifica tu conexión e intenta nuevamente."
      nextErrorMessage="No se pudieron cargar más tipos de revisión."
      empty={empty}
    />
  </>
}
