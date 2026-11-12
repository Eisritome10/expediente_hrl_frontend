import { useMemo, useRef, useState } from 'react'
import { useQuerySearch } from '@/hooks/useQuerySearch'
import { FunnelIcon, PencilSimpleIcon, PlusIcon, TrashIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { IconButton } from '@/components/ui/IconButton'
import { Select } from '@/components/ui/Input'
import { Pagination } from '@/components/ui/Pagination'
import { SearchInput } from '@/components/ui/SearchInput'
import { Table, TableBody, TableEmptyState, TableHead, TableRow, TableSkeletonRows, TableTd, TableTh } from '@/components/ui/Table'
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

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-text">Instituciones</h1>
          <p className="text-sm text-text-muted">Catálogo de instituciones aliadas registradas en el sistema.</p>
        </div>
        <Button onClick={openCreateDialog}>
          <PlusIcon size={16} />
          Nueva institución
        </Button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchInput
          ref={searchRef}
          value={searchInput}
          onChange={(event) => handleSearchChange(event.target.value)}
          onClear={() => handleSearchChange('')}
          placeholder="Buscar por nombre o abreviatura..."
          aria-label="Buscar institución"
          className="flex-1"
        />

        <div className="flex items-center gap-2">
          <FunnelIcon size={16} className="text-text-muted" />
          <Select
            value={selectedType}
            onChange={(e) => handleTypeChange(e.target.value as InstitutionType | '')}
            aria-label="Filtrar por tipo"
            className="w-48 text-sm"
          >
            <option value="">Todos los tipos</option>
            {INSTITUTION_TYPES.map((type) => (
              <option key={type} value={type}>
                {INSTITUTION_TYPE_LABELS[type]}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {isError ? (
        <div className="flex items-center gap-2 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          <WarningCircleIcon size={18} className="shrink-0" />
          No se pudo cargar la lista de instituciones. Verifica tu conexión e intenta nuevamente.
        </div>
      ) : (
        <>
          <Table>
            <TableHead>
              <TableTh>Nombre</TableTh>
              <TableTh>Abreviatura</TableTh>
              <TableTh>Tipo</TableTh>
              <TableTh className="text-right">Acciones</TableTh>
            </TableHead>
            <TableBody>
              {isPending ? (
                <TableSkeletonRows rows={PAGE_SIZE} columns={4} />
              ) : visibleInstitutions.length > 0 ? (
                visibleInstitutions.map((institution) => (
                  <TableRow key={institution.id}>
                    <TableTd>{institution.name}</TableTd>
                    <TableTd className="text-text-muted">{institution.abbreviation ?? '-'}</TableTd>
                    <TableTd>
                      <Badge tone={institution.type === 'UNIVERSITY' ? 'brand' : institution.type === 'HOSPITAL' ? 'info' : 'neutral'}>
                        {INSTITUTION_TYPE_LABELS[institution.type]}
                      </Badge>
                    </TableTd>
                    <TableTd>
                      <div className="flex justify-end gap-1.5">
                        <IconButton tooltip="Editar" onClick={() => openEditDialog(institution)} aria-label={`Editar ${institution.name}`}>
                          <PencilSimpleIcon size={16} />
                        </IconButton>
                        <IconButton tooltip="Eliminar"
                          tone="danger"
                          onClick={() => setDeletingInstitution(institution)}
                          aria-label={`Eliminar ${institution.name}`}
                        >
                          <TrashIcon size={16} />
                        </IconButton>
                      </div>
                    </TableTd>
                  </TableRow>
                ))
              ) : isSearching || selectedType ? (
                <TableEmptyState colSpan={4} message="No se encontraron instituciones con los filtros aplicados." />
              ) : (
                <TableEmptyState
                  colSpan={4}
                  message="Aún no hay instituciones registradas."
                  action={
                    <Button variant="secondary" onClick={openCreateDialog}>
                      <PlusIcon size={16} />
                      Registrar la primera
                    </Button>
                  }
                />
              )}
            </TableBody>
          </Table>

          {paginationMeta && paginationMeta.total > 0 && (
            <Pagination meta={paginationMeta} onPageChange={isSearching ? setSearchPage : setPage} />
          )}
        </>
      )}

      <InstitutionFormDialog open={formOpen} onClose={() => setFormOpen(false)} institution={editingInstitution} />

      <ConfirmDialog
        open={Boolean(deletingInstitution)}
        onClose={() => setDeletingInstitution(null)}
        onConfirm={confirmDelete}
        loading={deleteInstitution.isPending}
        title="Eliminar institución"
        description={
          deletingInstitution && (
            <>
              ¿Seguro que deseas eliminar <strong>{deletingInstitution.name}</strong>? Esta acción no se puede deshacer.
            </>
          )
        }
      />
    </div>
  )
}
