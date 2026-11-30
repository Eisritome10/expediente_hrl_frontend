import { useMemo, useRef, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { StatusBadge } from '@/components/shared/status-badge'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { DataTable, DataTableRowActions, DataTableToolbar } from '@/components/shared/data-table'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useDeleteResearchLine, useResearchLinesList } from '@/hooks/useResearchLines'
import { useSlashFocus } from '@/hooks/useSlashFocus'
import { ResearchLineFormDialog } from '@/pages/research-lines/ResearchLineFormDialog'
import { lineTypeLabels, matchesResearchLineSearch } from '@/pages/research-lines/research-line-search'
import type { LineType, ResearchLine } from '@/types/entities'

const PAGE_SIZE = 8
const SEARCH_FETCH_LIMIT = 100

export function ResearchLinesListPage() {
  const searchRef = useRef<HTMLInputElement>(null)
  useSlashFocus(searchRef)
  const [page, setPage] = useState(1)
  const [searchPage, setSearchPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [selectedType, setSelectedType] = useState<LineType | ''>('')
  const [formOpen, setFormOpen] = useState(false)
  const [editingResearchLine, setEditingResearchLine] = useState<ResearchLine | null>(null)
  const [deletingResearchLine, setDeletingResearchLine] = useState<ResearchLine | null>(null)

  const searchTerm = useDebouncedValue(searchInput, 300)
  const isSearching = searchTerm.trim().length > 0

  const handleSearchChange = (value: string) => {
    setSearchInput(value)
    setSearchPage(1)
  }

  const handleTypeChange = (type: LineType | '') => {
    setSelectedType(type)
    setPage(1)
    setSearchPage(1)
  }

  const { data, isPending, isError } = useResearchLinesList(
    isSearching
      ? { page: 1, limit: SEARCH_FETCH_LIMIT, type: selectedType || undefined }
      : { page, limit: PAGE_SIZE, type: selectedType || undefined },
  )
  const deleteResearchLine = useDeleteResearchLine()

  const filteredResearchLines = useMemo(
    () =>
      isSearching && data
        ? data.data.filter((researchLine) => matchesResearchLineSearch(researchLine, searchTerm))
        : null,
    [isSearching, data, searchTerm],
  )

  const visibleResearchLines = isSearching
    ? (filteredResearchLines ?? []).slice((searchPage - 1) * PAGE_SIZE, searchPage * PAGE_SIZE)
    : (data?.data ?? [])

  const paginationMeta = isSearching
    ? { page: searchPage, limit: PAGE_SIZE, total: filteredResearchLines?.length ?? 0 }
    : data?.meta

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
    <div data-slot="research-line-list" className="flex min-w-0 flex-col gap-5">
      <DataTableToolbar search={{
        inputRef: searchRef, value: searchInput, onChange: handleSearchChange,
        label: 'Buscar línea de investigación', placeholder: 'Buscar por nombre o tipo...',
      }} actions={
        <Button onClick={openCreateDialog}><Plus aria-hidden="true" />Nueva línea</Button>
      }>
        <Select value={selectedType || 'all'} onValueChange={(value) => handleTypeChange(value === 'all' ? '' : value as LineType)}>
          <SelectTrigger aria-label="Filtrar por tipo" className="w-full sm:w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los tipos</SelectItem>
            {(Object.keys(lineTypeLabels) as LineType[]).map((type) => (
              <SelectItem key={type} value={type}>{lineTypeLabels[type]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </DataTableToolbar>

      {isError ? (
        <Alert variant="destructive"><AlertDescription>No se pudo cargar la lista de líneas de investigación. Verifica tu conexión e intenta nuevamente.</AlertDescription></Alert>
      ) : (
        <DataTable onRowClick={openEditDialog} title="Listado" columns={columns} data={visibleResearchLines} getRowId={(researchLine) => researchLine.id}
          loading={isPending} loadingRows={PAGE_SIZE}
          empty={
            <div data-slot="research-line-list-empty" className="flex flex-col items-start gap-3 text-left">
              <strong data-slot="research-line-list-empty-title" className="text-sm font-semibold">{isSearching || selectedType ? 'No se encontraron líneas de investigación con los filtros aplicados.' : 'Aún no hay líneas de investigación registradas.'}</strong>
              {!(isSearching || selectedType) && (
                <Button variant="ghost" onClick={openCreateDialog}><Plus aria-hidden="true" />Registrar la primera</Button>
              )}
            </div>
          }
          pagination={paginationMeta && { meta: paginationMeta, onPageChange: isSearching ? setSearchPage : setPage }} />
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
