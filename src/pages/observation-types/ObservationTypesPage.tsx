import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { COMMITTEE_COLOR_CLASSES } from '@/features/protocolos/components/committee-colors'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DataTable, DataTableRowActions, DataTableToolbar } from '@/components/shared/data-table'
import { useDeleteObservationType, useObservationTypes } from '@/hooks/useObservationTypes'
import { ObservationTypeFormDialog } from '@/pages/observation-types/ObservationTypeFormDialog'
import { ConfirmationCancelledError } from '@/lib/operation-confirmation'
import type { Committee, ObservationType } from '@/types/entities'

export function ObservationTypesPage() {
  const types = useObservationTypes()
  const remove = useDeleteObservationType()
  const [editing, setEditing] = useState<ObservationType | null | undefined>(undefined)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [committee, setCommittee] = useState<Committee | ''>('')
  const [page, setPage] = useState(1)
  const pageSize = 8
  const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
  const filtered = useMemo(() => {
    const term = normalize(search)
    return (types.data ?? []).filter((type) =>
      (!committee || type.committee === committee || type.committee === null) &&
      (!term || [type.name, type.description ?? ''].some((value) => normalize(value).includes(term))),
    )
  }, [types.data, search, committee])
  const currentPage = Math.min(page, Math.max(1, Math.ceil(filtered.length / pageSize)))
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const columns: ColumnDef<ObservationType>[] = [
    {
      accessorKey: 'name', meta: { label: 'Nombre' },
      cell: ({ row: { original: type } }) => type.committee
        ? <span data-slot="observation-type-name" data-editable-id={type.id}>{type.name}</span>
        : type.name,
    },
    { accessorKey: 'description', meta: { label: 'Descripción' } },
    { accessorKey: 'committee', meta: { label: 'Comité' }, cell: ({ row }) => row.original.committee ? <Badge className={COMMITTEE_COLOR_CLASSES[row.original.committee]}>{row.original.committee}</Badge> : 'Todos' },
    {
      id: 'actions', meta: { label: 'Acciones', align: 'right' },
      cell: ({ row: { original: type } }) => !type.committee ? null : (
        <DataTableRowActions label={`Acciones de ${type.name}`} actions={[
          { label: 'Editar', icon: Pencil, onSelect: () => setEditing(type) },
          { label: 'Eliminar', icon: Trash2, destructive: true, onSelect: async () => {
            setError('')
            try { await remove.mutateAsync(type.id) } catch (err) { if (!(err instanceof ConfirmationCancelledError)) setError('No se pudo eliminar el tipo. Si está en uso, conserva las observaciones existentes.') }
          } },
        ]} />
      ),
    },
  ]
  return (
    <div data-slot="observation-type-list" className="flex min-w-0 flex-col gap-4">
      <DataTableToolbar search={{
        value: search, onChange: (value) => { setSearch(value); setPage(1) },
        label: 'Buscar tipo de observación', placeholder: 'Buscar por nombre o descripción...',
      }} actions={
        <Button onClick={() => setEditing(null)}><Plus aria-hidden="true" />Nuevo tipo de observación</Button>
      }>
        <Select value={committee || 'all'} onValueChange={(value) => { setCommittee(value === 'all' ? '' : value as Committee); setPage(1) }}>
          <SelectTrigger aria-label="Filtrar por comité" className="w-full sm:w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los comités</SelectItem>
            <SelectItem value="CIC">CIC</SelectItem>
            <SelectItem value="CIEI">CIEI</SelectItem>
          </SelectContent>
        </Select>
      </DataTableToolbar>
      {(types.isError || error) && <Alert variant="destructive"><AlertDescription>{error || 'No se pudieron cargar los tipos de observación.'}</AlertDescription></Alert>}
      <div data-slot="observation-type-table"
        className="[&_tbody_tr:has([data-editable-id])]:cursor-pointer [&_[data-slot=data-table-card]:has([data-editable-id])]:cursor-pointer"
        onClick={(event) => {
          if (!(event.target instanceof Element) || !event.currentTarget.contains(event.target)) return
          if (event.target.closest('button, a, input, select, textarea, [role="button"]')) return
          const row = event.target.closest('tbody tr, [data-slot="data-table-card"]')
          const id = row?.querySelector('[data-editable-id]')?.getAttribute('data-editable-id')
          const type = visible.find((type) => type.id === id)
          if (type) setEditing(type)
        }}>
        <DataTable title="Tipos de observación" columns={columns} data={visible} getRowId={(type) => type.id} loading={types.isPending}
          empty={
            <div data-slot="observation-type-list-empty" className="text-left">
              <strong data-slot="observation-type-list-empty-title" className="text-sm font-semibold">{search || committee ? 'No se encontraron tipos de observación con los filtros aplicados.' : 'No hay tipos de observación registrados.'}</strong>
            </div>
          }
          pagination={{ meta: { page: currentPage, limit: pageSize, total: filtered.length }, onPageChange: setPage }} />
      </div>
      {editing !== undefined && <ObservationTypeFormDialog type={editing} onClose={() => setEditing(undefined)} />}
    </div>
  )
}
