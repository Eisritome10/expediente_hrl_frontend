import { useMemo, useRef, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { DataTable, DataTableRowActions, DataTableToolbar } from '@/components/shared/data-table'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useDeleteAgreement, useAgreementsList } from '@/hooks/useAgreements'
import { useSlashFocus } from '@/hooks/useSlashFocus'
import { AgreementFormDialog } from '@/pages/agreements/AgreementFormDialog'
import { matchesAgreementSearch } from '@/pages/agreements/agreement-search'
import type { Agreement } from '@/types/entities'

const PAGE_SIZE = 8
const SEARCH_FETCH_LIMIT = 100

export function AgreementsListPage() {
  const searchRef = useRef<HTMLInputElement>(null)
  useSlashFocus(searchRef)
  const [page, setPage] = useState(1)
  const [searchPage, setSearchPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editingAgreement, setEditingAgreement] = useState<Agreement | null>(null)
  const [deletingAgreement, setDeletingAgreement] = useState<Agreement | null>(null)

  const searchTerm = useDebouncedValue(searchInput, 300)
  const isSearching = searchTerm.trim().length > 0

  const handleSearchChange = (value: string) => {
    setSearchInput(value)
    setSearchPage(1)
  }

  const { data, isPending, isError } = useAgreementsList(
    isSearching ? { page: 1, limit: SEARCH_FETCH_LIMIT } : { page, limit: PAGE_SIZE },
  )
  const deleteAgreement = useDeleteAgreement()

  const filteredAgreements = useMemo(
    () =>
      isSearching && data ? data.data.filter((agreement) => matchesAgreementSearch(agreement, searchTerm)) : null,
    [isSearching, data, searchTerm],
  )

  const visibleAgreements = isSearching
    ? (filteredAgreements ?? []).slice((searchPage - 1) * PAGE_SIZE, searchPage * PAGE_SIZE)
    : (data?.data ?? [])

  const paginationMeta = isSearching
    ? { page: searchPage, limit: PAGE_SIZE, total: filteredAgreements?.length ?? 0 }
    : data?.meta

  const openCreateDialog = () => {
    setEditingAgreement(null)
    setFormOpen(true)
  }

  const openEditDialog = (agreement: Agreement) => {
    setEditingAgreement(agreement)
    setFormOpen(true)
  }

  const confirmDelete = async () => {
    if (!deletingAgreement) return
    await deleteAgreement.mutateAsync(deletingAgreement.id)
    setDeletingAgreement(null)
  }

  const columns: ColumnDef<Agreement>[] = [
    { accessorKey: 'name', meta: { label: 'Nombre del Convenio' } },
    {
      id: 'actions', meta: { label: 'Acciones', align: 'right' },
      cell: ({ row: { original: agreement } }) => (
        <DataTableRowActions label={`Acciones de ${agreement.name}`} actions={[
          { label: 'Editar', icon: Pencil, onSelect: () => openEditDialog(agreement) },
          { label: 'Eliminar', icon: Trash2, destructive: true, onSelect: () => setDeletingAgreement(agreement) },
        ]} />
      ),
    },
  ]

  return (
    <div data-slot="agreement-list" className="flex min-w-0 flex-col gap-5">
      <DataTableToolbar search={{
        inputRef: searchRef, value: searchInput, onChange: handleSearchChange,
        label: 'Buscar convenio', placeholder: 'Buscar por nombre de convenio...',
      }} actions={
        <Button onClick={openCreateDialog}><Plus aria-hidden="true" />Nuevo convenio</Button>
      } />

      {isError ? (
        <Alert variant="destructive"><AlertDescription>No se pudo cargar la lista de convenios. Verifica tu conexión e intenta nuevamente.</AlertDescription></Alert>
      ) : (
        <DataTable
          title="Listado"
          columns={columns}
          data={visibleAgreements}
          getRowId={(agreement) => agreement.id}
          loading={isPending}
          loadingRows={PAGE_SIZE}
          onRowClick={openEditDialog}
          empty={
            <div data-slot="agreement-list-empty" className="flex flex-col items-start gap-3 text-left">
              <strong data-slot="agreement-list-empty-title" className="text-sm font-semibold">{isSearching ? 'No se encontraron convenios para esa búsqueda.' : 'Aún no hay convenios registrados.'}</strong>
              {!isSearching && (
                <Button variant="ghost" onClick={openCreateDialog}><Plus aria-hidden="true" />Registrar el primero</Button>
              )}
            </div>
          }
          pagination={paginationMeta && { meta: paginationMeta, onPageChange: isSearching ? setSearchPage : setPage }}
        />
      )}

      {formOpen && (
        <AgreementFormDialog open={formOpen} onClose={() => setFormOpen(false)} agreement={editingAgreement} />
      )}

      <ConfirmDialog
        open={Boolean(deletingAgreement)}
        onClose={() => setDeletingAgreement(null)}
        onConfirm={confirmDelete}
        loading={deleteAgreement.isPending}
        title="Eliminar convenio"
        description={
          deletingAgreement && (
            <>
              ¿Seguro que deseas eliminar el convenio <strong>{deletingAgreement.name}</strong>? Esta acción no se puede
              deshacer.
            </>
          )
        }
      />
    </div>
  )
}
