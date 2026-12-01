import { useRef, useState, type ReactNode } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { DataTable, DataTableRowActions } from '@/components/shared/data-table'
import { useIsDesktop } from '@/hooks/useIsDesktop'
import { useQuerySearch } from '@/hooks/useQuerySearch'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { StatusBadge } from '@/components/shared/status-badge'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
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

  const empty = <div data-slot="institution-list-empty" className="flex flex-col items-start gap-3 text-left">
    <strong data-slot="institution-list-empty-title" className="text-sm font-semibold">{hasCriteria
      ? 'No se encontraron instituciones con los filtros aplicados.'
      : 'Aún no hay instituciones registradas.'}</strong>
    {!hasCriteria && (
      <Button variant="ghost" onClick={openCreateDialog}><Plus aria-hidden="true" />Registrar la primera</Button>
    )}
  </div>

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
    <div data-slot="institution-list" className="flex min-w-0 flex-col gap-3 [&_[data-slot=entity-card]_h3]:line-clamp-none">
      <div className="flex justify-end">
        <NewEntityButton shortLabel="Nueva" label="Nueva institución" onClick={openCreateDialog} />
      </div>
      <ListToolbar searchRef={searchRef} search={searchInput} onSearchChange={setSearchInput}
        searchLabel="Buscar institución" placeholder="Buscar por nombre o abreviatura..."
        filters={<SingleSelectListFilter<InstitutionType> value={selectedType} onApply={setSelectedType}
          label="Tipo" allLabel="Todos los tipos" ariaLabel="Filtrar por tipo"
          description="Filtra por tipo." options={INSTITUTION_TYPES.map((type) => ({ value: type, label: INSTITUTION_TYPE_LABELS[type] }))} />}
        chips={selectedType ? [{ key: 'type', label: INSTITUTION_TYPE_LABELS[selectedType] }] : []}
        onRemoveChip={() => setSelectedType('')} />
      {isDesktop ? (
        <DesktopInstitutions filters={filters} columns={columns} onEdit={openEditDialog} empty={empty} />
      ) : (
        <MobileInstitutions filters={filters} onEdit={openEditDialog} onDelete={setDeletingInstitution} empty={empty} />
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
    {list.isError ? (
      <Alert variant="destructive"><AlertDescription>No se pudo cargar la lista de instituciones. Verifica tu conexión e intenta nuevamente.</AlertDescription></Alert>
    ) : (
      <div className="[&_[data-slot=card-header]]:hidden" onClickCapture={(event) => {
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

function MobileInstitutions({ filters, onEdit, onDelete, empty }: {
  filters: InstitutionsFilters
  onEdit(item: Institution): void
  onDelete(item: Institution): void
  empty: ReactNode
}) {
  const list = useInfiniteInstitutionsList(filters)
  useResetScrollOnChange(JSON.stringify(filters))
  return <>
    <ListHeading total={list.total} />
    <InfiniteList list={list}
      renderItem={(institution) => (
        <EntityCard kind="Nombre" title={institution.name} onOpen={() => onEdit(institution)}
          actionsLabel={`Acciones de ${institution.name}`} actions={[
            { label: 'Editar', icon: Pencil, onSelect: () => onEdit(institution) },
            { label: 'Eliminar', icon: Trash2, destructive: true, onSelect: () => onDelete(institution) },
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
