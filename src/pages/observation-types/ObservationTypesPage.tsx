import { useRef, useState, type ReactNode } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { DataTable, DataTableRowActions } from '@/components/shared/data-table'
import { useIsDesktop } from '@/hooks/useIsDesktop'
import { Pencil, Trash2 } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { EntityCard, EntityCardSkeleton } from '@/components/shared/list/EntityCard'
import { InfiniteList } from '@/components/shared/list/InfiniteList'
import { ListHeading } from '@/components/shared/list/ListHeading'
import { ListToolbar } from '@/components/shared/list/ListToolbar'
import { NewEntityButton } from '@/components/shared/list/NewEntityButton'
import { SingleSelectListFilter } from '@/components/shared/list/SingleSelectListFilter'
import { COMMITTEE_COLOR_CLASSES } from '@/features/protocolos/components/committee-colors'
import { useClientBatches } from '@/hooks/useClientBatches'
import { useListSearch } from '@/hooks/useListSearch'
import { useResetScrollOnChange } from '@/hooks/useResetScrollOnChange'
import { useSlashFocus } from '@/hooks/useSlashFocus'
import { useDeleteObservationType, useObservationTypes } from '@/hooks/useObservationTypes'
import { ObservationTypeFormDialog } from '@/pages/observation-types/ObservationTypeFormDialog'
import { useAuth } from '@/hooks/useAuth'
import { canManageObservationType, allowedCommittees, normalizeCommittees } from './observation-type-access'
import { ApiError } from '@/types/common'
import { ConfirmationCancelledError } from '@/lib/operation-confirmation'
import type { Committee, ObservationType } from '@/types/entities'

const PAGE_SIZE = 8

export function ObservationTypesPage() {
  const isDesktop = useIsDesktop()
  const { user } = useAuth()
  const roles = user?.roles ?? (user?.role ? [user.role] : [])
  const permitted = allowedCommittees(roles)
  const canManage = (type: ObservationType) => canManageObservationType(roles, type)
  const editType = (type: ObservationType) => { if (canManage(type)) setEditing(type) }
  const searchRef = useRef<HTMLInputElement>(null)
  useSlashFocus(searchRef)
  const [searchInput, setSearchInput] = useState('')
  const [committee, setCommittee] = useState<Committee | ''>('')
  const search = useListSearch(searchInput)
  const types = useObservationTypes(undefined, search)
  const remove = useDeleteObservationType()
  const [editing, setEditing] = useState<ObservationType | null | undefined>(undefined)
  const [error, setError] = useState('')
  const filtered = (types.data ?? []).filter((type) =>
    (!committee || type.committees.includes(committee)) && type.committees.some((item) => permitted.includes(item)),
  )
  const resetKey = JSON.stringify({ search, committee })

  const deleteType = async (type: ObservationType) => {
    if (!canManage(type)) return
    setError('')
    try {
      await remove.mutateAsync(type.id)
    } catch (err) {
      if (!(err instanceof ConfirmationCancelledError)) setError(err instanceof ApiError ? err.message : 'No se pudo eliminar el tipo. Si está en uso, conserva las observaciones existentes.')
    }
  }

  const empty = <div data-slot="observation-type-list-empty" className="text-left">
  <strong data-slot="observation-type-list-empty-title" className="text-sm font-semibold">{searchInput || committee ? 'No se encontraron tipos de observación con los filtros aplicados.' : 'No hay tipos de observación registrados.'}</strong>
</div>

  const columns: ColumnDef<ObservationType>[] = [
    {
      accessorKey: 'name', meta: { label: 'Nombre' },
      cell: ({ row: { original: type } }) => canManage(type)
        ? <span data-slot="observation-type-name" data-editable-id={type.id}>{type.name}</span>
        : type.name,
    },
    { accessorKey: 'description', meta: { label: 'Descripción' } },
    { accessorKey: 'committees', meta: { label: 'Comités' }, cell: ({ row }) => <CommitteeBadges type={row.original} /> },
    {
      id: 'actions', meta: { label: 'Acciones', align: 'right' },
      cell: ({ row: { original: type } }) => !canManage(type) ? null : (
        <DataTableRowActions label={`Acciones de ${type.name}`} actions={[
          { label: 'Editar', icon: Pencil, onSelect: () => editType(type) },
          { label: 'Eliminar', icon: Trash2, destructive: true, onSelect: () => deleteType(type) },
        ]} />
      ),
    },
  ]

  return (
    <div data-slot="observation-type-list" className="flex min-w-0 flex-col gap-3 [&_[data-slot=entity-card]_h3]:line-clamp-none">
      <div className="flex justify-end">
        {permitted.length > 0 && <NewEntityButton shortLabel="Nuevo" label="Nuevo tipo de observación" onClick={() => setEditing(null)} />}
      </div>
      <ListToolbar searchRef={searchRef} search={searchInput} onSearchChange={setSearchInput}
        searchLabel="Buscar tipo de observación" placeholder="Buscar por nombre o descripción..."
        filters={<SingleSelectListFilter<Committee> value={committee} onApply={setCommittee}
          label="Comité" allLabel="Todos los comités" ariaLabel="Filtrar por comité"
          description="Filtra por comité. Los tipos compartidos se incluyen en ambos comités."
          options={[{ value: 'CIC', label: 'CIC' }, { value: 'CIEI', label: 'CIEI' }]} />}
        chips={committee ? [{ key: 'committee', label: committee }] : []}
        onRemoveChip={() => setCommittee('')} />
      {(error || (types.isError && (isDesktop || types.data !== undefined))) && <Alert variant="destructive"><AlertDescription>{error || 'No se pudieron cargar los tipos de observación.'}</AlertDescription></Alert>}
      <ListHeading total={types.data !== undefined ? filtered.length : undefined} />
      {isDesktop ? (
        <DesktopObservationTypes items={filtered} resetKey={resetKey} columns={columns}
          isPending={types.isPending} isError={types.isError} onEdit={editType} canManage={canManage} empty={empty} />
      ) : (
        <MobileObservationTypes items={filtered} resetKey={resetKey} isPending={types.isPending}
          isError={types.isError} hasData={types.data !== undefined} onEdit={editType} canManage={canManage} onDelete={deleteType} empty={empty} />
      )}
      {editing !== undefined && <ObservationTypeFormDialog type={editing} onClose={() => setEditing(undefined)} />}
    </div>
  )
}

function DesktopObservationTypes({ items, resetKey, columns, isPending, isError, onEdit, canManage, empty }: {
  items: ObservationType[]
  resetKey: string
  columns: ColumnDef<ObservationType>[]
  isPending: boolean
  isError: boolean
  canManage(type: ObservationType): boolean
  onEdit(type: ObservationType): void
  empty: ReactNode
}) {
  const [pagination, setPagination] = useState({ resetKey, page: 1 })
  const requestedPage = pagination.resetKey === resetKey ? pagination.page : 1
  const page = isPending || isError ? requestedPage : Math.min(requestedPage, Math.max(1, Math.ceil(items.length / PAGE_SIZE)))
  if (pagination.resetKey !== resetKey || pagination.page !== page) setPagination({ resetKey, page })
  const visible = items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  if (isError) return null
  return <div data-slot="observation-type-table"
    className="[&_[data-slot=card-header]]:hidden [&_tbody_tr:not(:has([data-editable-id]))]:cursor-default"
    onClickCapture={(event) => {
      const target = event.target
      if (target instanceof Element && !target.closest('button, a, input, select, textarea, [role="button"]')) {
        target.closest('tr')?.focus()
      }
    }}>
    <DataTable title="Listado" columns={columns} data={visible} getRowId={(type) => type.id}
      loading={isPending} loadingRows={PAGE_SIZE} empty={empty}
      onRowClick={(type) => { if (canManage(type)) onEdit(type) }}
      pagination={{ meta: { page, limit: PAGE_SIZE, total: items.length }, onPageChange: (next) => setPagination({ resetKey, page: next }) }} />
  </div>
}

function MobileObservationTypes({ items, resetKey, isPending, isError, hasData, onEdit, onDelete, canManage, empty }: {
  items: ObservationType[]
  resetKey: string
  isPending: boolean
  isError: boolean
  hasData: boolean
  canManage(type: ObservationType): boolean
  onEdit(type: ObservationType): void
  onDelete(type: ObservationType): void
  empty: ReactNode
}) {
  const list = useClientBatches(items, resetKey, { isPending, isError, hasData })
  useResetScrollOnChange(resetKey)
  return <>
    <InfiniteList list={list}
      renderItem={(type) => (
        <EntityCard kind="Nombre" title={type.name} onOpen={canManage(type) ? () => onEdit(type) : undefined}
          actionsLabel={`Acciones de ${type.name}`} actions={canManage(type) ? [
            { label: 'Editar', icon: Pencil, onSelect: () => onEdit(type) },
            { label: 'Eliminar', icon: Trash2, destructive: true, onSelect: () => onDelete(type) },
          ] : []} details={[
            { label: 'Descripción', value: type.description, wide: true },
            { label: 'Comités', value: <CommitteeBadges type={type} /> },
          ]} />
      )}
      renderSkeleton={() => <EntityCardSkeleton />}
      noun="tipos de observación" loadingLabel="Cargando tipos de observación…"
      errorMessage="No se pudieron cargar los tipos de observación."
      nextErrorMessage="No se pudieron cargar más tipos de observación."
      empty={empty} />
  </>
}

function CommitteeBadges({ type }: { type: ObservationType }) {
  return <span className="flex flex-wrap gap-1">{normalizeCommittees(type.committees).map((committee) =>
    <Badge key={committee} className={COMMITTEE_COLOR_CLASSES[committee]}>{committee}</Badge>)}</span>
}
