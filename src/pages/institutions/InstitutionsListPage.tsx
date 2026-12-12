import { useRef, useState, type ReactNode } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Button, Stack } from '@hrl/core-ui'
import { DataTable, DataTableRowActions } from '@/components/shared/data-table'
import { useIsDesktop } from '@/hooks/useIsDesktop'
import { useQuerySearch } from '@/hooks/useQuerySearch'
import { StatusBadge } from '@/components/shared/status-badge'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EmptyState } from '@/components/shared/EmptyState'
import { EntityCard, EntityCardSkeleton } from '@/components/shared/list/EntityCard'
import { InfiniteList } from '@/components/shared/list/InfiniteList'
import { ListHeading } from '@/components/shared/list/ListHeading'
import { ListToolbar } from '@/components/shared/list/ListToolbar'
import { NewEntityButton } from '@/components/shared/list/NewEntityButton'
import { SingleSelectListFilter } from '@/components/shared/list/SingleSelectListFilter'
import { useListSearch } from '@/hooks/useListSearch'
import { useResetScrollOnChange } from '@/hooks/useResetScrollOnChange'
import { useDeleteInstitution, useInfiniteInstitutionsList, usePagedInstitutionsList } from '@/hooks/useInstitutions'
import { useSlashFocus } from '@/hooks/useSlashFocus'
import { INSTITUTION_TYPE_LABELS, INSTITUTION_TYPES } from '@/pages/institutions/institution-types'
import { InstitutionFormDialog } from '@/pages/institutions/InstitutionFormDialog'
import type { Institution, InstitutionType } from '@/types/entities'

export function InstitutionsListPage({ routedFormOpen = false }: { routedFormOpen?: boolean }) {
  const isDesktop = useIsDesktop()
  const searchRef = useRef<HTMLInputElement>(null)
  useSlashFocus(searchRef)
  const [searchInput, setSearchInput] = useQuerySearch()
  const [formOpen, setFormOpen] = useState(false)
  const [editingInstitution, setEditingInstitution] = useState<Institution | null>(null)
  const [selectedType, setSelectedType] = useState<InstitutionType | ''>('')
  const [deletingInstitution, setDeletingInstitution] = useState<Institution | null>(null)

  const search = useListSearch(searchInput)
  const filters = { search, type: selectedType || undefined }
  const hasCriteria = Boolean(search || selectedType)
  const deleteInstitution = useDeleteInstitution()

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

  const confirmDelete = async () => {
    if (!deletingInstitution) return
    await deleteInstitution.mutateAsync(deletingInstitution.id)
    setDeletingInstitution(null)
  }

  const empty = <EmptyState data-slot="institution-list-empty"
    title={hasCriteria
      ? 'No se encontraron instituciones con los filtros aplicados.'
      : 'Aún no hay instituciones registradas.'}
    action={!hasCriteria && (
      <Button data-slot="button" type="button" tone="plain" icon="sh-plus" onClick={openCreateDialog}>Registrar la primera</Button>
    )} />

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
          { label: 'Editar', icon: 'sh-pencil', onSelect: () => openEditDialog(institution) },
          { label: 'Eliminar', icon: 'sh-trash', destructive: true, onSelect: () => setDeletingInstitution(institution) },
        ]} />
      ),
    },
  ]

  const typeFilter = (
    <SingleSelectListFilter<InstitutionType> value={selectedType} onApply={setSelectedType} iconOnly={!isDesktop}
      label="Tipo" allLabel="Todos los tipos" ariaLabel="Filtrar por tipo"
      description="Filtra por tipo." options={INSTITUTION_TYPES.map((type) => ({ value: type, label: INSTITUTION_TYPE_LABELS[type] }))} />
  )
  const toolbarProps = {
    searchRef, search: searchInput, onSearchChange: setSearchInput,
    searchLabel: 'Buscar institución', placeholder: 'Buscar por nombre o abreviatura...',
    filters: typeFilter,
    chips: selectedType ? [{ key: 'type', label: INSTITUTION_TYPE_LABELS[selectedType] }] : [],
    onRemoveChip: () => setSelectedType(''),
    onClearAll: () => { setSearchInput(''); setSelectedType('') },
    hasActiveFilters: hasCriteria,
  }

  return (
    <Stack gap={3} data-slot="institution-list" className="ex-admin__page">
      <Stack direction="row" justify="end" className="ex-admin__new-row">
        <NewEntityButton shortLabel="Nueva" label="Nueva institución" onClick={openCreateDialog} />
      </Stack>
      {isDesktop ? (
        <>
          <ListToolbar {...toolbarProps} />
          <DesktopInstitutions filters={filters} columns={columns} onEdit={openEditDialog} empty={empty} />
        </>
      ) : (
        <MobileInstitutions filters={filters} onEdit={openEditDialog} onDelete={setDeletingInstitution} empty={empty}
          toolbar={(total) => <ListToolbar {...toolbarProps} variant="panel" count={{ total, singular: 'institución', plural: 'instituciones' }} />} />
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
    </Stack>
  )
}

type InstitutionsFilters = { search?: string; type?: InstitutionType }

function DesktopInstitutions({ filters, columns, onEdit, empty }: {
  filters: InstitutionsFilters
  columns: ColumnDef<Institution>[]
  onEdit?(item: Institution): void
  empty: ReactNode
}) {
  const list = usePagedInstitutionsList(filters)
  return <>
    <ListHeading total={list.meta?.total} />
    <div className="ex-admin__table" onClickCapture={(event) => {
      const target = event.target
      if (target instanceof Element && !target.closest('button, a, input, select, textarea, [role="button"]')) {
        target.closest('tr')?.focus()
      }
    }}>
      <DataTable title="Listado" columns={columns} data={list.items}
        getRowId={(item) => item.id} loading={list.isPending}
        error={list.isError ? 'No se pudo cargar la lista de instituciones. Verifica tu conexión e intenta nuevamente.' : undefined}
        onRowClick={onEdit} empty={empty}
        pagination={list.meta && { meta: list.meta, onPageChange: list.setPage, onPerPageChange: list.setLimit }} />
    </div>
  </>
}

function MobileInstitutions({ filters, onEdit, onDelete, empty, toolbar }: {
  filters: InstitutionsFilters
  onEdit(item: Institution): void
  onDelete(item: Institution): void
  empty: ReactNode
  toolbar(total: number | undefined): ReactNode
}) {
  const list = useInfiniteInstitutionsList(filters)
  useResetScrollOnChange(JSON.stringify(filters))
  return <>
    {toolbar(list.total)}
    <InfiniteList list={list}
      renderItem={(institution) => (
        <EntityCard kind="Nombre" title={institution.name} onOpen={() => onEdit(institution)}
          actionsLabel={`Acciones de ${institution.name}`} actions={[
            { label: 'Editar', icon: 'sh-pencil', onSelect: () => onEdit(institution) },
            { label: 'Eliminar', icon: 'sh-trash', destructive: true, onSelect: () => onDelete(institution) },
          ]} details={[
            { label: 'Abreviatura', value: institution.abbreviation ?? '-', wide: true },
            { label: 'Tipo', wide: true, value: <StatusBadge tone={institution.type === 'UNIVERSITY' ? 'success' : institution.type === 'HOSPITAL' ? 'info' : 'neutral'}>{INSTITUTION_TYPE_LABELS[institution.type]}</StatusBadge> },
          ]} />
      )}
      renderSkeleton={() => <EntityCardSkeleton />}
      noun="instituciones" loadingLabel="Cargando instituciones…"
      errorMessage="No se pudo cargar la lista de instituciones. Verifica tu conexión e intenta nuevamente."
      nextErrorMessage="No se pudieron cargar más instituciones."
      empty={empty} />
  </>
}
