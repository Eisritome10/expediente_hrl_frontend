import { useRef, useState, type ReactNode } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Button, Stack } from '@hrl/core-ui'
import { DataTable, DataTableRowActions } from '@/components/shared/data-table'
import { useIsDesktop } from '@/hooks/useIsDesktop'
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
import { useDeleteResearchLine, useInfiniteResearchLinesList, usePagedResearchLinesList } from '@/hooks/useResearchLines'
import { useSlashFocus } from '@/hooks/useSlashFocus'
import { ResearchLineFormDialog } from '@/pages/research-lines/ResearchLineFormDialog'
import { lineTypeLabels } from '@/pages/research-lines/research-line-types'
import type { LineType, ResearchLine } from '@/types/entities'

export function ResearchLinesListPage() {
  const isDesktop = useIsDesktop()
  const searchRef = useRef<HTMLInputElement>(null)
  useSlashFocus(searchRef)
  const [searchInput, setSearchInput] = useState('')
  const [selectedType, setSelectedType] = useState<LineType | ''>('')
  const [formOpen, setFormOpen] = useState(false)
  const [editingResearchLine, setEditingResearchLine] = useState<ResearchLine | null>(null)
  const [deletingResearchLine, setDeletingResearchLine] = useState<ResearchLine | null>(null)

  const search = useListSearch(searchInput)
  const filters = { search, type: selectedType || undefined }
  const hasCriteria = Boolean(search || selectedType)
  const deleteResearchLine = useDeleteResearchLine()

  const openCreateDialog = () => {
    setEditingResearchLine(null)
    setFormOpen(true)
  }

  const openEditDialog = (researchLine: ResearchLine) => {
    setEditingResearchLine(researchLine)
    setFormOpen(true)
  }

  const confirmDelete = async () => {
    if (!deletingResearchLine) return
    await deleteResearchLine.mutateAsync(deletingResearchLine.id)
    setDeletingResearchLine(null)
  }

  const empty = <EmptyState data-slot="research-line-list-empty"
    title={hasCriteria ? 'No se encontraron líneas de investigación con los filtros aplicados.' : 'Aún no hay líneas de investigación registradas.'}
    action={!hasCriteria && (
      <Button data-slot="button" type="button" tone="plain" icon="sh-plus" onClick={openCreateDialog}>Registrar la primera</Button>
    )} />

  const columns: ColumnDef<ResearchLine>[] = [
    { accessorKey: 'name', meta: { label: 'Nombre' } },
    {
      accessorKey: 'type', meta: { label: 'Tipo' },
      cell: ({ row: { original: researchLine } }) => (
        <StatusBadge tone={researchLine.type === 'HRL' ? 'neutral' : 'info'}>{lineTypeLabels[researchLine.type]}</StatusBadge>
      ),
    },
    {
      id: 'actions', meta: { label: 'Acciones', align: 'right' },
      cell: ({ row: { original: researchLine } }) => (
        <DataTableRowActions label={`Acciones de ${researchLine.name}`} actions={[
          { label: 'Editar', icon: 'sh-pencil', onSelect: () => openEditDialog(researchLine) },
          { label: 'Eliminar', icon: 'sh-trash', destructive: true, onSelect: () => setDeletingResearchLine(researchLine) },
        ]} />
      ),
    },
  ]

  const typeFilter = (
    <SingleSelectListFilter<LineType> value={selectedType} onApply={setSelectedType} iconOnly={!isDesktop}
      label="Tipo" allLabel="Todos los tipos" ariaLabel="Filtrar por tipo"
      description="Filtra por tipo." options={(Object.keys(lineTypeLabels) as LineType[]).map((type) => ({ value: type, label: lineTypeLabels[type] }))} />
  )
  const toolbarProps = {
    searchRef, search: searchInput, onSearchChange: setSearchInput,
    searchLabel: 'Buscar línea de investigación', placeholder: 'Buscar por nombre o tipo...',
    filters: typeFilter,
    chips: selectedType ? [{ key: 'type', label: lineTypeLabels[selectedType] }] : [],
    onRemoveChip: () => setSelectedType(''),
    onClearAll: () => { setSearchInput(''); setSelectedType('') },
    hasActiveFilters: hasCriteria,
  }

  return (
    <Stack gap={3} data-slot="research-line-list" className="ex-admin__page">
      <Stack direction="row" justify="end" className="ex-admin__new-row">
        <NewEntityButton shortLabel="Nueva" label="Nueva línea" onClick={openCreateDialog} />
      </Stack>
      {isDesktop ? (
        <>
          <ListToolbar {...toolbarProps} />
          <DesktopResearchLines filters={filters} columns={columns} onEdit={openEditDialog} empty={empty} />
        </>
      ) : (
        <MobileResearchLines filters={filters} onEdit={openEditDialog} onDelete={setDeletingResearchLine} empty={empty}
          toolbar={(total) => <ListToolbar {...toolbarProps} variant="panel" count={{ total, singular: 'línea', plural: 'líneas' }} />} />
      )}

      {formOpen && (
        <ResearchLineFormDialog open={formOpen} onClose={() => setFormOpen(false)} researchLine={editingResearchLine} />
      )}

      <ConfirmDialog
        open={Boolean(deletingResearchLine)}
        onClose={() => setDeletingResearchLine(null)}
        onConfirm={confirmDelete}
        loading={deleteResearchLine.isPending}
        title="Eliminar línea de investigación"
        description={
          deletingResearchLine && (
            <>
              ¿Seguro que deseas eliminar <strong>{deletingResearchLine.name}</strong>? Esta acción no se puede
              deshacer.
            </>
          )
        }
      />
    </Stack>
  )
}

type ResearchLinesFilters = { search?: string; type?: LineType }

function DesktopResearchLines({ filters, columns, onEdit, empty }: {
  filters: ResearchLinesFilters
  columns: ColumnDef<ResearchLine>[]
  onEdit?(item: ResearchLine): void
  empty: ReactNode
}) {
  const list = usePagedResearchLinesList(filters)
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
        error={list.isError ? 'No se pudo cargar la lista de líneas de investigación. Verifica tu conexión e intenta nuevamente.' : undefined}
        onRowClick={onEdit} empty={empty}
        pagination={list.meta && { meta: list.meta, onPageChange: list.setPage, onPerPageChange: list.setLimit }} />
    </div>
  </>
}

function MobileResearchLines({ filters, onEdit, onDelete, empty, toolbar }: {
  filters: ResearchLinesFilters
  onEdit(item: ResearchLine): void
  onDelete(item: ResearchLine): void
  empty: ReactNode
  toolbar(total: number | undefined): ReactNode
}) {
  const list = useInfiniteResearchLinesList(filters)
  useResetScrollOnChange(JSON.stringify(filters))
  return <>
    {toolbar(list.total)}
    <InfiniteList list={list}
      renderItem={(researchLine) => (
        <EntityCard kind="Nombre" title={researchLine.name} onOpen={() => onEdit(researchLine)}
          actionsLabel={`Acciones de ${researchLine.name}`} actions={[
            { label: 'Editar', icon: 'sh-pencil', onSelect: () => onEdit(researchLine) },
            { label: 'Eliminar', icon: 'sh-trash', destructive: true, onSelect: () => onDelete(researchLine) },
          ]} details={[
            { label: 'Tipo', wide: true, value: <StatusBadge tone={researchLine.type === 'HRL' ? 'neutral' : 'info'}>{lineTypeLabels[researchLine.type]}</StatusBadge> },
          ]} />
      )}
      renderSkeleton={() => <EntityCardSkeleton />}
      noun="líneas de investigación" loadingLabel="Cargando líneas de investigación…"
      errorMessage="No se pudo cargar la lista de líneas de investigación. Verifica tu conexión e intenta nuevamente."
      nextErrorMessage="No se pudieron cargar más líneas de investigación."
      empty={empty} />
  </>
}
