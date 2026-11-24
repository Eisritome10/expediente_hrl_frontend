import { useMemo, useRef, useState } from 'react'
import { Alert, Button, EmptyState, FilterBar, IconButton, Input, Stack, Tooltip, type Column } from '@hrl/core-ui'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { ListTableCard } from '@/components/shared/ListTableCard'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useDeleteAgreement, useAgreementsList } from '@/hooks/useAgreements'
import { useSlashFocus } from '@/hooks/useSlashFocus'
import { AgreementFormDialog } from '@/pages/agreements/AgreementFormDialog'
import { matchesAgreementSearch } from '@/pages/agreements/agreement-search'
import type { Agreement } from '@/types/entities'

const PAGE_SIZE = 6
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

  const columns: Column<Agreement>[] = [
    { key: 'name', label: 'Nombre del Convenio' },
    {
      key: 'actions',
      label: 'Acciones',
      align: 'right',
      render: (agreement) => (
        <Stack direction="row" justify="end" gap={2}>
          <Tooltip title="Editar" focusable={false}>
            <IconButton icon="sh-pencil" className="ex-catalog-edit" onClick={() => openEditDialog(agreement)} aria-label={`Editar ${agreement.name}`} />
          </Tooltip>
          <Tooltip title="Eliminar" focusable={false}>
            <IconButton icon="sh-trash" className="ex-catalog-delete"
              onClick={() => setDeletingAgreement(agreement)} aria-label={`Eliminar ${agreement.name}`} />
          </Tooltip>
        </Stack>
      ),
    },
  ]

  return (
    <Stack gap={5}>
      <FilterBar columns={2} actions={
        <Button onClick={openCreateDialog} icon="sh-plus">Nuevo convenio</Button>
      }>
        {/* hrl-nativo: puente de ref para conservar el atajo /; Input del kit no expone ref. */}
        <div ref={(element) => { searchRef.current = element?.querySelector('input') ?? null }}>
          <Input
            label="Buscar convenio"
            labelHidden
            searchIcon
            value={searchInput}
            onChange={(event) => handleSearchChange(event.target.value)}
            placeholder="Buscar por nombre de convenio..."
          />
        </div>
      </FilterBar>

      {isError ? (
        <Alert tone="error">No se pudo cargar la lista de convenios. Verifica tu conexión e intenta nuevamente.</Alert>
      ) : (
        <ListTableCard editOnRowClick
          title="Listado"
          columns={columns}
          rows={visibleAgreements}
          rowKey={(agreement) => agreement.id}
          loading={isPending}
          loadingRows={PAGE_SIZE}
          empty={
            <EmptyState title={isSearching ? 'No se encontraron convenios para esa búsqueda.' : 'Aún no hay convenios registrados.'}>
              {!isSearching && (
                <Button tone="ghost" onClick={openCreateDialog} icon="sh-plus">Registrar el primero</Button>
              )}
            </EmptyState>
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
    </Stack>
  )
}
