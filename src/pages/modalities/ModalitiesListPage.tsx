import { useRef, useState, type ReactNode } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Alert, Button, Stack } from '@hrl/core-ui'
import { DataTable, DataTableRowActions } from '@/components/shared/data-table'
import { useIsDesktop } from '@/hooks/useIsDesktop'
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

  const empty = <Stack gap={3} align="start" data-slot="modality-list-empty" className="ex-admin__empty">
    <strong data-slot="modality-list-empty-title" className="ex-admin__empty-title">{hasCriteria ? 'No se encontraron modalidades para esa búsqueda.' : 'Aún no hay modalidades registradas.'}</strong>
    {!hasCriteria && (
      <Button data-slot="button" type="button" tone="plain" icon="sh-plus" onClick={openCreateDialog}>Registrar la primera</Button>
    )}
  </Stack>

  const columns: ColumnDef<Modality>[] = [
    { accessorKey: 'name', meta: { label: 'Nombre' } },
    {
      accessorKey: 'fee', meta: { label: 'Costo', mono: true, className: 'ex-admin__muted' },
      cell: ({ row }) => row.original.fee.toFixed(2),
    },
    {
      id: 'actions', meta: { label: 'Acciones', align: 'right' },
      cell: ({ row: { original: modality } }) => (
        <DataTableRowActions label={`Acciones de ${modality.name}`} actions={[
          { label: 'Editar', icon: 'sh-pencil', onSelect: () => openEditDialog(modality) },
          { label: 'Eliminar', icon: 'sh-trash', destructive: true, onSelect: () => setDeletingModality(modality) },
        ]} />
      ),
    },
  ]

  return (
    <Stack gap={3} data-slot="modality-list" className="ex-admin__page">
      <Stack direction="row" justify="end" className="ex-admin__new-row">
        <NewEntityButton shortLabel="Nueva" label="Nueva modalidad" onClick={openCreateDialog} />
      </Stack>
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
    </Stack>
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
      <Alert tone="error">No se pudo cargar la lista de modalidades. Verifica tu conexión e intenta nuevamente.</Alert>
    ) : (
      <div className="ex-admin__table" onClickCapture={(event) => {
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
            { label: 'Editar', icon: 'sh-pencil', onSelect: () => onEdit(modality) },
            { label: 'Eliminar', icon: 'sh-trash', destructive: true, onSelect: () => onDelete(modality) },
          ]} details={[
            { label: 'Costo', value: <span className="ex-admin__muted ex-admin__mono">{modality.fee.toFixed(2)}</span> },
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
