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
import { useDeleteModality, useInfiniteModalitiesList, usePagedModalitiesList } from '@/hooks/useModalities'
import { useListSearch } from '@/hooks/useListSearch'
import { useResetScrollOnChange } from '@/hooks/useResetScrollOnChange'
import { useSlashFocus } from '@/hooks/useSlashFocus'
import { ModalityFormDialog } from '@/pages/modalities/ModalityFormDialog'
import type { Modality } from '@/types/entities'

export function ModalitiesListPage() {
  const isDesktop = useIsDesktop()
  const searchRef = useRef<HTMLInputElement>(null)
  useSlashFocus(searchRef)
  const [searchInput, setSearchInput] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editingModality, setEditingModality] = useState<Modality | null>(null)
  const [deletingModality, setDeletingModality] = useState<Modality | null>(null)

  const search = useListSearch(searchInput)
  const hasCriteria = Boolean(search)
  const deleteModality = useDeleteModality()

  const openCreateDialog = () => {
    setEditingModality(null)
    setFormOpen(true)
  }

  const openEditDialog = (modality: Modality) => {
    setEditingModality(modality)
    setFormOpen(true)
  }

  const confirmDelete = async () => {
    if (!deletingModality) return
    await deleteModality.mutateAsync(deletingModality.id)
    setDeletingModality(null)
  }

  const empty = <div data-slot="modality-list-empty" className="flex flex-col items-start gap-3 text-left">
    <strong data-slot="modality-list-empty-title" className="text-sm font-semibold">{hasCriteria ? 'No se encontraron modalidades para esa búsqueda.' : 'Aún no hay modalidades registradas.'}</strong>
    {!hasCriteria && (
      <Button variant="ghost" onClick={openCreateDialog}><Plus aria-hidden="true" />Registrar la primera</Button>
    )}
  </div>

  const columns: ColumnDef<Modality>[] = [
    { accessorKey: 'name', meta: { label: 'Nombre' } },
    {
      accessorKey: 'fee', meta: { label: 'Costo', mono: true, className: 'text-xs text-muted-foreground' },
      cell: ({ row }) => row.original.fee.toFixed(2),
    },
    {
      id: 'actions', meta: { label: 'Acciones', align: 'right' },
      cell: ({ row: { original: modality } }) => (
        <DataTableRowActions label={`Acciones de ${modality.name}`} actions={[
          { label: 'Editar', icon: Pencil, onSelect: () => openEditDialog(modality) },
          { label: 'Eliminar', icon: Trash2, destructive: true, onSelect: () => setDeletingModality(modality) },
        ]} />
      ),
    },
  ]

  return (
    <div data-slot="modality-list" className="flex min-w-0 flex-col gap-3 [&_[data-slot=entity-card]_h3]:line-clamp-none">
      <div className="flex justify-end">
        <NewEntityButton shortLabel="Nueva" label="Nueva modalidad" onClick={openCreateDialog} />
      </div>
      <ListToolbar searchRef={searchRef} search={searchInput} onSearchChange={setSearchInput}
        searchLabel="Buscar modalidad" placeholder="Buscar por nombre..." />
      {isDesktop ? (
        <DesktopModalities search={search} columns={columns} onEdit={openEditDialog} empty={empty} />
      ) : (
        <MobileModalities search={search} onEdit={openEditDialog} onDelete={setDeletingModality} empty={empty} />
      )}

      {formOpen && (
        <ModalityFormDialog open={formOpen} onClose={() => setFormOpen(false)} modality={editingModality} />
      )}

      <ConfirmDialog
        open={Boolean(deletingModality)}
        onClose={() => setDeletingModality(null)}
        onConfirm={confirmDelete}
        loading={deleteModality.isPending}
        title="Eliminar modalidad"
        description={
          deletingModality && (
            <>
              ¿Seguro que deseas eliminar <strong>{deletingModality.name}</strong>? Esta acción no se puede deshacer.
            </>
          )
        }
      />
    </div>
  )
}

function DesktopModalities({ search, columns, onEdit, empty }: {
  search?: string
  columns: ColumnDef<Modality>[]
  onEdit(item: Modality): void
  empty: ReactNode
}) {
  const list = usePagedModalitiesList({ search })
  return <>
    <ListHeading total={list.meta?.total} />
    {list.isError ? (
      <Alert variant="destructive"><AlertDescription>No se pudo cargar la lista de modalidades. Verifica tu conexión e intenta nuevamente.</AlertDescription></Alert>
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

function MobileModalities({ search, onEdit, onDelete, empty }: {
  search?: string
  onEdit(item: Modality): void
  onDelete(item: Modality): void
  empty: ReactNode
}) {
  const list = useInfiniteModalitiesList({ search })
  useResetScrollOnChange(JSON.stringify({ search }))
  return <>
    <ListHeading total={list.total} />
    <InfiniteList list={list}
      renderItem={(modality) => (
        <EntityCard kind="Nombre" title={modality.name} onOpen={() => onEdit(modality)}
          actionsLabel={`Acciones de ${modality.name}`} actions={[
            { label: 'Editar', icon: Pencil, onSelect: () => onEdit(modality) },
            { label: 'Eliminar', icon: Trash2, destructive: true, onSelect: () => onDelete(modality) },
          ]} details={[
            { label: 'Costo', value: <span className="font-mono tabular-nums text-xs text-muted-foreground">{modality.fee.toFixed(2)}</span> },
          ]} />
      )}
      renderSkeleton={() => <EntityCardSkeleton />}
      noun="modalidades" loadingLabel="Cargando modalidades…"
      errorMessage="No se pudo cargar la lista de modalidades. Verifica tu conexión e intenta nuevamente."
      nextErrorMessage="No se pudieron cargar más modalidades."
      empty={empty}
    />
  </>
}
