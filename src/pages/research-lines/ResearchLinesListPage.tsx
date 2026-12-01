import { useRef, useState, type ReactNode } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { DataTable, DataTableRowActions } from '@/components/shared/data-table'
import { useIsDesktop } from '@/hooks/useIsDesktop'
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

  const empty = <div data-slot="research-line-list-empty" className="flex flex-col items-start gap-3 text-left">
    <strong data-slot="research-line-list-empty-title" className="text-sm font-semibold">{hasCriteria ? 'No se encontraron líneas de investigación con los filtros aplicados.' : 'Aún no hay líneas de investigación registradas.'}</strong>
    {!hasCriteria && (
      <Button variant="ghost" onClick={openCreateDialog}><Plus aria-hidden="true" />Registrar la primera</Button>
    )}
  </div>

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
          { label: 'Editar', icon: Pencil, onSelect: () => openEditDialog(researchLine) },
          { label: 'Eliminar', icon: Trash2, destructive: true, onSelect: () => setDeletingResearchLine(researchLine) },
        ]} />
      ),
    },
  ]

  return (
    <div data-slot="research-line-list" className="flex min-w-0 flex-col gap-3 [&_[data-slot=entity-card]_h3]:line-clamp-none">
      <div className="flex justify-end">
        <NewEntityButton shortLabel="Nueva" label="Nueva línea" onClick={openCreateDialog} />
      </div>
      <ListToolbar searchRef={searchRef} search={searchInput} onSearchChange={setSearchInput}
        searchLabel="Buscar línea de investigación" placeholder="Buscar por nombre o tipo..."
        filters={<SingleSelectListFilter<LineType> value={selectedType} onApply={setSelectedType}
          label="Tipo" allLabel="Todos los tipos" ariaLabel="Filtrar por tipo"
          description="Filtra por tipo." options={(Object.keys(lineTypeLabels) as LineType[]).map((type) => ({ value: type, label: lineTypeLabels[type] }))} />}
        chips={selectedType ? [{ key: 'type', label: lineTypeLabels[selectedType] }] : []}
        onRemoveChip={() => setSelectedType('')} />
      {isDesktop ? (
        <DesktopResearchLines filters={filters} columns={columns} onEdit={openEditDialog} empty={empty} />
      ) : (
        <MobileResearchLines filters={filters} onEdit={openEditDialog} onDelete={setDeletingResearchLine} empty={empty} />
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
    </div>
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
    {list.isError ? (
      <Alert variant="destructive"><AlertDescription>No se pudo cargar la lista de líneas de investigación. Verifica tu conexión e intenta nuevamente.</AlertDescription></Alert>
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

function MobileResearchLines({ filters, onEdit, onDelete, empty }: {
  filters: ResearchLinesFilters
  onEdit(item: ResearchLine): void
  onDelete(item: ResearchLine): void
  empty: ReactNode
}) {
  const list = useInfiniteResearchLinesList(filters)
  useResetScrollOnChange(JSON.stringify(filters))
  return <>
    <ListHeading total={list.total} />
    <InfiniteList list={list}
      renderItem={(researchLine) => (
        <EntityCard kind="Nombre" title={researchLine.name} onOpen={() => onEdit(researchLine)}
          actionsLabel={`Acciones de ${researchLine.name}`} actions={[
            { label: 'Editar', icon: Pencil, onSelect: () => onEdit(researchLine) },
            { label: 'Eliminar', icon: Trash2, destructive: true, onSelect: () => onDelete(researchLine) },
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
