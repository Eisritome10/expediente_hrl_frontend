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
import { useDeleteAgreement, useInfiniteAgreementsList, usePagedAgreementsList } from '@/hooks/useAgreements'
import { useListSearch } from '@/hooks/useListSearch'
import { useResetScrollOnChange } from '@/hooks/useResetScrollOnChange'
import { useSlashFocus } from '@/hooks/useSlashFocus'
import { AgreementFormDialog } from '@/pages/agreements/AgreementFormDialog'
import type { Agreement } from '@/types/entities'

export function AgreementsListPage() {
  const isDesktop = useIsDesktop()
  const searchRef = useRef<HTMLInputElement>(null)
  useSlashFocus(searchRef)
  const [searchInput, setSearchInput] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editingAgreement, setEditingAgreement] = useState<Agreement | null>(null)
  const [deletingAgreement, setDeletingAgreement] = useState<Agreement | null>(null)

  const search = useListSearch(searchInput)
  const hasCriteria = Boolean(search)
  const deleteAgreement = useDeleteAgreement()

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

  const empty = <Stack gap={3} align="start" data-slot="agreement-list-empty" className="ex-admin__empty">
    <strong data-slot="agreement-list-empty-title" className="ex-admin__empty-title">{hasCriteria ? 'No se encontraron convenios para esa búsqueda.' : 'Aún no hay convenios registrados.'}</strong>
    {!hasCriteria && (
      <Button data-slot="button" type="button" tone="plain" icon="sh-plus" onClick={openCreateDialog}>Registrar el primero</Button>
    )}
  </Stack>

  const columns: ColumnDef<Agreement>[] = [
    { accessorKey: 'name', meta: { label: 'Nombre del Convenio' } },
    {
      id: 'actions', meta: { label: 'Acciones', align: 'right' },
      cell: ({ row: { original: agreement } }) => (
        <DataTableRowActions label={`Acciones de ${agreement.name}`} actions={[
          { label: 'Editar', icon: 'sh-pencil', onSelect: () => openEditDialog(agreement) },
          { label: 'Eliminar', icon: 'sh-trash', destructive: true, onSelect: () => setDeletingAgreement(agreement) },
        ]} />
      ),
    },
  ]

  return (
    <Stack gap={3} data-slot="agreement-list" className="ex-admin__page">
      <Stack direction="row" justify="end" className="ex-admin__new-row">
        <NewEntityButton shortLabel="Nuevo" label="Nuevo convenio" onClick={openCreateDialog} />
      </Stack>
      <ListToolbar searchRef={searchRef} search={searchInput} onSearchChange={setSearchInput}
        searchLabel="Buscar convenio" placeholder="Buscar por nombre de convenio..." />
      {isDesktop ? (
        <DesktopAgreements search={search} columns={columns} onEdit={openEditDialog} empty={empty} />
      ) : (
        <MobileAgreements search={search} onEdit={openEditDialog} onDelete={setDeletingAgreement} empty={empty} />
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

function DesktopAgreements({ search, columns, onEdit, empty }: {
  search?: string
  columns: ColumnDef<Agreement>[]
  onEdit(item: Agreement): void
  empty: ReactNode
}) {
  const list = usePagedAgreementsList({ search })
  return <>
    <ListHeading total={list.meta?.total} />
    {list.isError ? (
      <Alert tone="error">No se pudo cargar la lista de convenios. Verifica tu conexión e intenta nuevamente.</Alert>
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

function MobileAgreements({ search, onEdit, onDelete, empty }: {
  search?: string
  onEdit(item: Agreement): void
  onDelete(item: Agreement): void
  empty: ReactNode
}) {
  const list = useInfiniteAgreementsList({ search })
  useResetScrollOnChange(JSON.stringify({ search }))
  return <>
    <ListHeading total={list.total} />
    <InfiniteList list={list}
      renderItem={(agreement) => (
        <EntityCard kind="Nombre del Convenio" title={agreement.name} onOpen={() => onEdit(agreement)}
          actionsLabel={`Acciones de ${agreement.name}`} actions={[
            { label: 'Editar', icon: 'sh-pencil', onSelect: () => onEdit(agreement) },
            { label: 'Eliminar', icon: 'sh-trash', destructive: true, onSelect: () => onDelete(agreement) },
          ]} />
      )}
      renderSkeleton={() => <EntityCardSkeleton />}
      noun="convenios" loadingLabel="Cargando convenios…"
      errorMessage="No se pudo cargar la lista de convenios. Verifica tu conexión e intenta nuevamente."
      nextErrorMessage="No se pudieron cargar más convenios."
      empty={empty}
    />
  </>
}
