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
import { useDeleteRequestableDocument, useInfiniteRequestableDocumentsList, usePagedRequestableDocumentsList } from '@/hooks/useRequestableDocuments'
import { useListSearch } from '@/hooks/useListSearch'
import { useResetScrollOnChange } from '@/hooks/useResetScrollOnChange'
import { useSlashFocus } from '@/hooks/useSlashFocus'
import { RequestableDocumentFormDialog } from '@/pages/requestable-documents/RequestableDocumentFormDialog'
import type { RequestableDocument } from '@/types/entities'

export function RequestableDocumentsListPage() {
  const isDesktop = useIsDesktop()
  const searchRef = useRef<HTMLInputElement>(null)
  useSlashFocus(searchRef)
  const [searchInput, setSearchInput] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editingRequestableDocument, setEditingRequestableDocument] = useState<RequestableDocument | null>(null)
  const [deletingRequestableDocument, setDeletingRequestableDocument] = useState<RequestableDocument | null>(null)

  const search = useListSearch(searchInput)
  const hasCriteria = Boolean(search)
  const deleteRequestableDocument = useDeleteRequestableDocument()

  const openCreateDialog = () => {
    setEditingRequestableDocument(null)
    setFormOpen(true)
  }

  const openEditDialog = (requestableDocument: RequestableDocument) => {
    setEditingRequestableDocument(requestableDocument)
    setFormOpen(true)
  }

  const confirmDelete = async () => {
    if (!deletingRequestableDocument) return
    await deleteRequestableDocument.mutateAsync(deletingRequestableDocument.id)
    setDeletingRequestableDocument(null)
  }

  const empty = <div data-slot="requestable-document-list-empty" className="flex flex-col items-start gap-3 text-left">
    <strong data-slot="requestable-document-list-empty-title" className="text-sm font-semibold">{hasCriteria ? 'No se encontraron documentos solicitables para esa búsqueda.' : 'Aún no hay documentos solicitables registrados.'}</strong>
    {!hasCriteria && (
      <Button variant="ghost" onClick={openCreateDialog}><Plus aria-hidden="true" />Registrar el primero</Button>
    )}
  </div>

  const columns: ColumnDef<RequestableDocument>[] = [
    { accessorKey: 'name', meta: { label: 'Nombre' } },
    {
      accessorKey: 'active', meta: { label: 'Estado' },
      cell: ({ row }) => row.original.active ? 'Activo' : 'Inactivo',
    },
    { accessorKey: 'order', meta: { label: 'Orden', mono: true } },
    {
      id: 'actions', meta: { label: 'Acciones', align: 'right' },
      cell: ({ row: { original: requestableDocument } }) => (
        <DataTableRowActions label={`Acciones de ${requestableDocument.name}`} actions={[
          { label: 'Editar', icon: Pencil, onSelect: () => openEditDialog(requestableDocument) },
          { label: 'Eliminar', icon: Trash2, destructive: true, onSelect: () => setDeletingRequestableDocument(requestableDocument) },
        ]} />
      ),
    },
  ]

  return (
    <div data-slot="requestable-document-list" className="flex min-w-0 flex-col gap-3 [&_button]:min-h-11 [&_input]:min-h-11 [&_[data-slot=entity-card]_h3]:line-clamp-none">
      <div className="flex justify-end">
        <NewEntityButton shortLabel="Nuevo" label="Nuevo documento solicitable" onClick={openCreateDialog} />
      </div>
      <ListToolbar searchRef={searchRef} search={searchInput} onSearchChange={setSearchInput}
        searchLabel="Buscar documento solicitable" placeholder="Buscar por nombre de documento solicitable..." />
      {isDesktop ? (
        <DesktopRequestableDocuments search={search} columns={columns} onEdit={openEditDialog} empty={empty} />
      ) : (
        <MobileRequestableDocuments search={search} onEdit={openEditDialog} onDelete={setDeletingRequestableDocument} empty={empty} />
      )}

      {formOpen && (
        <RequestableDocumentFormDialog open={formOpen} onClose={() => setFormOpen(false)} requestableDocument={editingRequestableDocument} />
      )}

      <ConfirmDialog
        open={Boolean(deletingRequestableDocument)}
        onClose={() => setDeletingRequestableDocument(null)}
        onConfirm={confirmDelete}
        loading={deleteRequestableDocument.isPending}
        title="Eliminar documento solicitable"
        description={
          deletingRequestableDocument && (
            <>
              ¿Seguro que deseas eliminar el documento solicitable <strong>{deletingRequestableDocument.name}</strong>? Esta acción no se puede
              deshacer.
            </>
          )
        }
      />
    </div>
  )
}

function DesktopRequestableDocuments({ search, columns, onEdit, empty }: {
  search?: string
  columns: ColumnDef<RequestableDocument>[]
  onEdit(item: RequestableDocument): void
  empty: ReactNode
}) {
  const list = usePagedRequestableDocumentsList({ search })
  return <>
    <ListHeading total={list.meta?.total} />
    {list.isError ? (
      <Alert variant="destructive"><AlertDescription>No se pudo cargar la lista de documentos solicitables. Verifica tu conexión e intenta nuevamente.</AlertDescription></Alert>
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

function MobileRequestableDocuments({ search, onEdit, onDelete, empty }: {
  search?: string
  onEdit(item: RequestableDocument): void
  onDelete(item: RequestableDocument): void
  empty: ReactNode
}) {
  const list = useInfiniteRequestableDocumentsList({ search })
  useResetScrollOnChange(JSON.stringify({ search }))
  return <>
    <ListHeading total={list.total} />
    <InfiniteList list={list}
      renderItem={(requestableDocument) => (
        <EntityCard kind="Nombre del documento solicitable" title={requestableDocument.name} onOpen={() => onEdit(requestableDocument)}
          actionsLabel={`Acciones de ${requestableDocument.name}`} actions={[
            { label: 'Editar', icon: Pencil, onSelect: () => onEdit(requestableDocument) },
            { label: 'Eliminar', icon: Trash2, destructive: true, onSelect: () => onDelete(requestableDocument) },
          ]} details={[
            { label: 'Estado', value: requestableDocument.active ? 'Activo' : 'Inactivo' },
            { label: 'Orden', value: String(requestableDocument.order) },
          ]} />
      )}
      renderSkeleton={() => <EntityCardSkeleton />}
      noun="documentos solicitables" loadingLabel="Cargando documentos solicitables…"
      errorMessage="No se pudo cargar la lista de documentos solicitables. Verifica tu conexión e intenta nuevamente."
      nextErrorMessage="No se pudieron cargar más documentos solicitables."
      empty={empty}
    />
  </>
}
