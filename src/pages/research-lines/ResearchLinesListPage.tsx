import { useMemo, useRef, useState } from 'react'
import { Alert, Badge, Icon, Button, EmptyState, FilterBar, IconButton, Input, Stack, Tooltip, type Column } from '@hrl/core-ui'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { ListTableCard } from '@/components/shared/ListTableCard'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useDeleteResearchLine, useResearchLinesList } from '@/hooks/useResearchLines'
import { useSlashFocus } from '@/hooks/useSlashFocus'
import { ResearchLineFormDialog } from '@/pages/research-lines/ResearchLineFormDialog'
import { lineTypeLabels, matchesResearchLineSearch } from '@/pages/research-lines/research-line-search'
import type { LineType, ResearchLine } from '@/types/entities'

const PAGE_SIZE = 6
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

  const columns: Column<ResearchLine>[] = [
    { key: 'name', label: 'Nombre' },
    {
      key: 'type', label: 'Tipo',
      render: (researchLine) => (
        <Badge tone={researchLine.type === 'HRL' ? 'none' : 'info'} label={lineTypeLabels[researchLine.type]} />
      ),
    },
    {
      key: 'actions', label: 'Acciones', align: 'right',
      render: (researchLine) => (
        <Stack direction="row" justify="end" gap={2}>
          <Tooltip title="Editar" focusable={false}>
            <IconButton icon="sh-pencil" className="ex-catalog-edit" onClick={() => openEditDialog(researchLine)} aria-label={`Editar ${researchLine.name}`} />
          </Tooltip>
          <Tooltip title="Eliminar" focusable={false}>
            <IconButton icon="sh-trash" className="ex-catalog-delete"
              onClick={() => setDeletingResearchLine(researchLine)} aria-label={`Eliminar ${researchLine.name}`} />
          </Tooltip>
        </Stack>
      ),
    },
  ]

  return (
    <Stack gap={5} className="ex-research-lines-list">
      <FilterBar actions={
        <Button onClick={openCreateDialog} icon="sh-plus">Nueva línea</Button>
      }>
        {/* hrl-nativo: puente de ref para conservar el atajo /; Input del kit no expone ref. */}
        <div ref={(element) => { searchRef.current = element?.querySelector('input') ?? null }}>
          <Input label="Buscar línea de investigación" labelHidden searchIcon value={searchInput}
            onChange={(event) => handleSearchChange(event.target.value)} placeholder="Buscar por nombre o tipo..." />
        </div>
        <Stack direction="row" align="center" gap={2}>
          {/* GAP-ICON: FunnelIcon -> sh-search */}
          <Icon name="sh-search" size={16} />
          <Input kind="select" label="Filtrar por tipo" labelHidden value={selectedType}
            onChange={(event) => handleTypeChange(event.target.value as LineType | '')}
            options={[
              { value: '', label: 'Todos los tipos' },
              ...(Object.keys(lineTypeLabels) as LineType[]).map((type) => ({ value: type, label: lineTypeLabels[type] })),
            ]} />
        </Stack>
      </FilterBar>

      {isError ? (
        <Alert tone="error">No se pudo cargar la lista de líneas de investigación. Verifica tu conexión e intenta nuevamente.</Alert>
      ) : (
        <ListTableCard editOnRowClick title="Listado" columns={columns} rows={visibleResearchLines} rowKey={(researchLine) => researchLine.id}
          loading={isPending} loadingRows={PAGE_SIZE}
          empty={
            <EmptyState title={isSearching || selectedType ? 'No se encontraron líneas de investigación con los filtros aplicados.' : 'Aún no hay líneas de investigación registradas.'}>
              {!(isSearching || selectedType) && (
                <Button tone="ghost" onClick={openCreateDialog} icon="sh-plus">Registrar la primera</Button>
              )}
            </EmptyState>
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
              {/* hrl-nativo: enfasis semantico del registro que se eliminara. */}
              ¿Seguro que deseas eliminar <strong>{deletingResearchLine.name}</strong>? Esta acción no se puede
              deshacer.
            </>
          )
        }
      />
    </Stack>
  )
}
