import { useMemo, useRef, useState, type SyntheticEvent } from 'react'
import { useQuerySearch } from '@/hooks/useQuerySearch'
import type { ColumnDef } from '@tanstack/react-table'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { StatusBadge } from '@/components/shared/status-badge'
import { DataTable, DataTableRowActions, DataTableToolbar } from '@/components/shared/data-table'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useDeleteInstitution, useInstitutionsList } from '@/hooks/useInstitutions'
import { useSlashFocus } from '@/hooks/useSlashFocus'
import { INSTITUTION_TYPE_LABELS, INSTITUTION_TYPES } from '@/pages/institutions/institution-types'
import { InstitutionFormDialog } from '@/pages/institutions/InstitutionFormDialog'
import { matchesInstitutionSearch } from '@/pages/institutions/institution-search'
import type { Institution, InstitutionType } from '@/types/entities'

const PAGE_SIZE = 8
const SEARCH_FETCH_LIMIT = 100

export function InstitutionsListPage({ routedFormOpen = false }: { routedFormOpen?: boolean }) {
  const rowTriggerRef = useRef<HTMLElement | null>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  useSlashFocus(searchRef)
  const [page, setPage] = useState(1)
  const [searchPage, setSearchPage] = useState(1)
  const [searchInput, setSearchInput] = useQuerySearch()
  const [formOpen, setFormOpen] = useState(false)
  const [editingInstitution, setEditingInstitution] = useState<Institution | null>(null)
  const [selectedType, setSelectedType] = useState<InstitutionType | ''>('')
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
    isSearching,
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
    if (routedFormOpen) return
    setEditingInstitution(null)
    setFormOpen(true)
  }

  const openEditDialog = (institution: Institution) => {
    if (routedFormOpen) return
    setEditingInstitution(institution)
    setFormOpen(true)
  }

  const rememberRowTrigger = (event: SyntheticEvent<HTMLDivElement>) => {
    if (!(event.target instanceof Element)) return
    const row = event.target.closest<HTMLElement>('[data-slot="table-row"], [data-slot="data-table-card"]')
    if (row && event.currentTarget.contains(row)) rowTriggerRef.current = row
  }

  const openRowDialog = (institution: Institution) => {
    if (routedFormOpen) return
    // El clic no enfoca la fila; FormDialog necesita capturar el origen para restaurarlo.
    rowTriggerRef.current?.focus()
    openEditDialog(institution)
  }

  const confirmDelete = async () => {
    if (!deletingInstitution) return
    await deleteInstitution.mutateAsync(deletingInstitution.id)
    setDeletingInstitution(null)
  }

  const columns: ColumnDef<Institution>[] = [
    { accessorKey: 'name', meta: { label: 'Nombre' } },
    {
      accessorKey: 'abbreviation', meta: { label: 'Abreviatura' },
      cell: ({ row: { original: institution } }) => institution.abbreviation ?? '-',
    },
    {
      accessorKey: 'type', meta: { label: 'Tipo' },
      cell: ({ row: { original: institution } }) => (
        <StatusBadge tone={institution.type === 'UNIVERSITY' ? 'success' : institution.type === 'HOSPITAL' ? 'info' : 'neutral'}>
          {INSTITUTION_TYPE_LABELS[institution.type]}
        </StatusBadge>
      ),
    },
    {
      id: 'actions', meta: { label: 'Acciones', align: 'right' },
      cell: ({ row: { original: institution } }) => (
        <DataTableRowActions label={`Acciones de ${institution.name}`} actions={[
          { label: 'Editar', icon: Pencil, onSelect: () => openEditDialog(institution) },
          { label: 'Eliminar', icon: Trash2, destructive: true, onSelect: () => setDeletingInstitution(institution) },
        ]} />
      ),
    },
  ]

  return (
    <div data-slot="institution-list" onClickCapture={rememberRowTrigger} onKeyDownCapture={rememberRowTrigger} className="mx-auto flex w-full min-w-0 max-w-6xl flex-col gap-4">
      <DataTableToolbar search={{
        inputRef: searchRef, value: searchInput, onChange: handleSearchChange,
        label: 'Buscar institución', placeholder: 'Buscar por nombre o abreviatura...',
      }} actions={
        <Button onClick={openCreateDialog}><Plus aria-hidden="true" />Nueva institución</Button>
      }>
        <Select value={selectedType || 'all'} onValueChange={(value) => handleTypeChange(value === 'all' ? '' : value as InstitutionType)}>
          <SelectTrigger aria-label="Filtrar por tipo" className="w-full sm:w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los tipos</SelectItem>
            {INSTITUTION_TYPES.map((type) => (
              <SelectItem key={type} value={type}>{INSTITUTION_TYPE_LABELS[type]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </DataTableToolbar>

      {isError ? (
        <Alert variant="destructive"><AlertDescription>No se pudo cargar la lista de instituciones. Verifica tu conexión e intenta nuevamente.</AlertDescription></Alert>
      ) : (
        <DataTable onRowClick={openRowDialog} title="Listado" columns={columns} data={visibleInstitutions} getRowId={(institution) => institution.id}
          loading={isPending} loadingRows={PAGE_SIZE}
          empty={
            <div data-slot="institution-list-empty" className="flex flex-col items-start gap-3 text-left">
              <strong data-slot="institution-list-empty-title" className="text-sm font-semibold">{isSearching || selectedType
                ? 'No se encontraron instituciones con los filtros aplicados.'
                : 'Aún no hay instituciones registradas.'}</strong>
              {!isSearching && !selectedType && (
                <Button variant="ghost" onClick={openCreateDialog}><Plus aria-hidden="true" />Registrar la primera</Button>
              )}
            </div>
          }
          pagination={paginationMeta && { meta: paginationMeta, onPageChange: isSearching ? setSearchPage : setPage }} />
      )}

      {!routedFormOpen && formOpen && (
        <InstitutionFormDialog open institution={editingInstitution} onClose={() => setFormOpen(false)} />
      )}

      <ConfirmDialog open={Boolean(deletingInstitution)} onClose={() => setDeletingInstitution(null)}
        onConfirm={confirmDelete} loading={deleteInstitution.isPending} title="Eliminar institución"
        description={deletingInstitution && (
          <>
            ¿Seguro que deseas eliminar <strong>{deletingInstitution.name}</strong>? Esta acción no se puede deshacer.
          </>
        )} />
    </div>
  )
}
