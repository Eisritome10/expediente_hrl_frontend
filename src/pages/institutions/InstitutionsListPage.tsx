import { useMemo, useRef, useState } from 'react'
import { useQuerySearch } from '@/hooks/useQuerySearch'
import { Alert, Badge, Button, EmptyState, FilterBar, Icon, IconButton, Input, PageActions, Stack, Tooltip, type Column } from '@hrl/core-ui'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { ListTableCard } from '@/components/shared/ListTableCard'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useDeleteInstitution, useInstitutionsList } from '@/hooks/useInstitutions'
import { useSlashFocus } from '@/hooks/useSlashFocus'
import { INSTITUTION_TYPE_LABELS, INSTITUTION_TYPES } from '@/pages/institutions/institution-types'
import { InstitutionFormDialog } from '@/pages/institutions/InstitutionFormDialog'
import { matchesInstitutionSearch } from '@/pages/institutions/institution-search'
import type { Institution, InstitutionType } from '@/types/entities'

const PAGE_SIZE = 6
const SEARCH_FETCH_LIMIT = 100

export function InstitutionsListPage() {
  const searchRef = useRef<HTMLInputElement>(null)
  useSlashFocus(searchRef)
  const [page, setPage] = useState(1)
  const [searchPage, setSearchPage] = useState(1)
  const [searchInput, setSearchInput] = useQuerySearch()
  const [selectedType, setSelectedType] = useState<InstitutionType | ''>('')
  const [formOpen, setFormOpen] = useState(false)
  const [editingInstitution, setEditingInstitution] = useState<Institution | null>(null)
  const [deletingInstitution, setDeletingInstitution] = useState<Institution | null>(null)

  const searchTerm = useDebouncedValue(searchInput, 300)
  const isSearching = searchTerm.trim().length > 0

  const handleSearchChange = (value: string) => {
    setSearchInput(value)
    setSearchPage(1)
  }

  const handleTypeChange = (type: InstitutionType | '') => {
    setSelectedType(type)
    setPage(1)
    setSearchPage(1)
  }

  const { data, isPending, isError } = useInstitutionsList(
    isSearching
      ? { page: 1, limit: SEARCH_FETCH_LIMIT, type: selectedType || undefined }
      : { page, limit: PAGE_SIZE, type: selectedType || undefined },
  )
  const deleteInstitution = useDeleteInstitution()

  const filteredInstitutions = useMemo(
    () => (isSearching && data ? data.data.filter((institution) => matchesInstitutionSearch(institution, searchTerm)) : null),
    [isSearching, data, searchTerm],
  )

  const visibleInstitutions = isSearching
    ? (filteredInstitutions ?? []).slice((searchPage - 1) * PAGE_SIZE, searchPage * PAGE_SIZE)
    : (data?.data ?? [])

  const paginationMeta = isSearching
    ? { page: searchPage, limit: PAGE_SIZE, total: filteredInstitutions?.length ?? 0 }
    : data?.meta

  const openCreateDialog = () => {
    setEditingInstitution(null)
    setFormOpen(true)
  }

  const openEditDialog = (institution: Institution) => {
    setEditingInstitution(institution)
    setFormOpen(true)
  }

  const confirmDelete = async () => {
    if (!deletingInstitution) return
    await deleteInstitution.mutateAsync(deletingInstitution.id)
    setDeletingInstitution(null)
  }

  const columns: Column<Institution>[] = [
    { key: 'name', label: 'Nombre' },
    { key: 'abbreviation', label: 'Abreviatura', render: (institution) => institution.abbreviation ?? '-' },
    {
      key: 'type', label: 'Tipo',
      render: (institution) => (
        <Badge label={INSTITUTION_TYPE_LABELS[institution.type]}
          tone={institution.type === 'UNIVERSITY' ? 'ok' : institution.type === 'HOSPITAL' ? 'info' : 'none'} />
      ),
    },
    {
      key: 'actions', label: 'Acciones', align: 'right',
      render: (institution) => (
        <Stack direction="row" justify="end" gap={2}>
          <Tooltip title="Editar" focusable={false}>
            <IconButton icon="sh-pencil" onClick={() => openEditDialog(institution)} aria-label={`Editar ${institution.name}`} />
          </Tooltip>
          <Tooltip title="Eliminar" focusable={false}>
            <IconButton icon="sh-trash" className="ex-catalog-delete"
              onClick={() => setDeletingInstitution(institution)} aria-label={`Eliminar ${institution.name}`} />
          </Tooltip>
        </Stack>
      ),
    },
  ]

  return (
    <Stack gap={5}>
      <PageActions>
        <Button onClick={openCreateDialog} icon="sh-plus">Nueva institución</Button>
      </PageActions>

      <FilterBar columns={2}>
        {/* hrl-nativo: puente de ref para conservar el atajo /; Input del kit no expone ref. */}
        <div ref={(element) => { searchRef.current = element?.querySelector('input') ?? null }}>
          <Input label="Buscar institución" labelHidden searchIcon value={searchInput}
            onChange={(event) => handleSearchChange(event.target.value)} placeholder="Buscar por nombre o abreviatura..." />
        </div>
        <Stack direction="row" align="center" gap={2}>
          {/* // GAP-ICON: FunnelIcon -> sh-search */}
          <Icon name="sh-search" size={16} className="ex-institution-filter-icon" />
          <Stack className="ex-institution-type-filter">
            <Input kind="select" label="Filtrar por tipo" labelHidden value={selectedType}
              onChange={(event) => handleTypeChange(event.target.value as InstitutionType | '')}
              options={[{ value: '', label: 'Todos los tipos' }, ...INSTITUTION_TYPES.map((type) => ({
                value: type, label: INSTITUTION_TYPE_LABELS[type],
              }))]} />
          </Stack>
        </Stack>
      </FilterBar>

      {isError ? (
        <Alert tone="error">No se pudo cargar la lista de instituciones. Verifica tu conexión e intenta nuevamente.</Alert>
      ) : (
        <ListTableCard title="Listado" columns={columns} rows={visibleInstitutions} rowKey={(institution) => institution.id}
          loading={isPending} loadingRows={PAGE_SIZE}
          empty={
            <EmptyState title={isSearching || selectedType
              ? 'No se encontraron instituciones con los filtros aplicados.'
              : 'Aún no hay instituciones registradas.'}>
              {!isSearching && !selectedType && (
                <Button tone="ghost" onClick={openCreateDialog} icon="sh-plus">Registrar la primera</Button>
              )}
            </EmptyState>
          }
          pagination={paginationMeta && { meta: paginationMeta, onPageChange: isSearching ? setSearchPage : setPage }} />
      )}

      {formOpen && <InstitutionFormDialog open={formOpen} onClose={() => setFormOpen(false)} institution={editingInstitution} />}

      <ConfirmDialog open={Boolean(deletingInstitution)} onClose={() => setDeletingInstitution(null)}
        onConfirm={confirmDelete} loading={deleteInstitution.isPending} title="Eliminar institución"
        description={deletingInstitution && (
          <>
            ¿Seguro que deseas eliminar <strong>{deletingInstitution.name}</strong>? Esta acción no se puede deshacer.
          </>
        )} />
    </Stack>
  )
}
