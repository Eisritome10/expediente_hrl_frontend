import { Stack } from '@hrl/core-ui'
import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { ColumnDef } from '@tanstack/react-table'
import { MyProtocolFiltersPanel } from './MyProtocolFiltersPanel'
import { DataTable, DataTableRowActions } from '@/components/shared/data-table'
import { EmptyState } from '@/components/shared/EmptyState'
import { InfiniteList } from '@/components/shared/list/InfiniteList'
import { ListToolbar } from '@/components/shared/list/ListToolbar'
import { listMyProtocols } from '@/api/protocols'
import { useClientBatches } from '@/hooks/useClientBatches'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useInfiniteList } from '@/hooks/useInfiniteList'
import { useIsDesktop } from '@/hooks/useIsDesktop'
import { useResetScrollOnChange } from '@/hooks/useResetScrollOnChange'
import { useMyProtocolsList } from '@/features/protocolos/hooks/useProtocols'
import { useSlashFocus } from '@/hooks/useSlashFocus'
import { PROTOCOL_STAGE_CONFIG, RESEARCHER_STAGE_HINT } from '@/features/protocolos/components/protocol-status'
import { ProtocolCommitteeBadge } from '@/features/protocolos/components/ProtocolCommitteeBadge'
import { ProtocolStatusBadge } from '@/features/protocolos/components/ProtocolStatusBadge'
import { MyProtocolCard, MyProtocolCardSkeleton } from '@/features/protocolos/components/MyProtocolCard'
import { ApiError } from '@/types/common'
import { formatDateOnly } from '@/lib/date-format'
import type { Committee, ProtocolStage, ProtocolSummary } from '@/types/entities'

const FETCH_ALL_LIMIT = 100

function normalize(value: string) {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

function matchesSearch(protocol: ProtocolSummary, term: string) {
  const query = normalize(term)
  if (!query) return true
  const principal = `${protocol.principalInvestigator.firstName} ${protocol.principalInvestigator.lastName}`
  return (
    normalize(protocol.expedientNumber).includes(query) ||
    normalize(protocol.title).includes(query) ||
    normalize(principal).includes(query)
  )
}

export function MyProtocolsPage() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const searchRef = useRef<HTMLInputElement>(null)
  useSlashFocus(searchRef)
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(8)
  const [searchInput, setSearchInput] = useState('')
  const [committee, setCommittee] = useState<Committee | ''>('')
  const [stage, setStage] = useState<ProtocolStage | ''>('')

  const searchTerm = useDebouncedValue(searchInput, 300)
  const isSearching = searchTerm.trim().length > 0
  const isFiltering = isSearching || Boolean(committee || stage)
  const filters = useMemo(
    () => ({ committee: committee || undefined, stage: stage || undefined }),
    [committee, stage],
  )

  // Los filtros y la paginación van al servidor; solo la búsqueda se realiza en cliente (hasta 100).
  const { data, isPending, isError, error } = useMyProtocolsList({
    page: isSearching ? 1 : page,
    limit: isSearching ? FETCH_ALL_LIMIT : limit,
    ...filters,
  })

  // En móvil/tablet la lista se recorre con scroll infinito; el escritorio conserva la tabla paginada.
  const infinite = useInfiniteList<ProtocolSummary>({
    queryKey: ['protocols', 'mine', 'infinite', committee, stage],
    fetchPage: (pagination) => listMyProtocols({ ...pagination, ...filters }),
    enabled: !isDesktop && !isSearching,
  })

  const filtered = useMemo(
    () => (isSearching && data ? data.data.filter((protocol) => matchesSearch(protocol, searchTerm)) : []),
    [isSearching, data, searchTerm],
  )
  const resetKey = JSON.stringify({ searchTerm, committee, stage })
  const searchList = useClientBatches(filtered, resetKey, {
    isPending: isSearching && isPending, isError, hasData: Boolean(data),
  })
  useResetScrollOnChange(resetKey)

  const visible = isSearching ? filtered.slice((page - 1) * limit, page * limit) : (data?.data ?? [])
  const meta = isSearching ? { page, limit, total: filtered.length } : data?.meta

  const resetPage = () => setPage(1)
  const isNotLinked = error instanceof ApiError && error.body?.code === 'RESEARCHER_ACCOUNT_NOT_LINKED'

  const activeFilterCount = (committee ? 1 : 0) + (stage ? 1 : 0)
  const chips = [
    ...(committee ? [{ key: 'committee' as const, label: committee }] : []),
    ...(stage ? [{ key: 'stage' as const, label: PROTOCOL_STAGE_CONFIG[stage].label }] : []),
  ]
  const onRemoveChip = (key: 'committee' | 'stage') => {
    if (key === 'committee') setCommittee('')
    else setStage('')
    resetPage()
  }

  const columns: ColumnDef<ProtocolSummary>[] = [
    {
      accessorKey: 'expedientNumber',
      enableHiding: false,
      meta: { label: 'Expediente', width: '1%', className: 'ex-protocolo-col--compact' },
      cell: ({ row: { original: protocol } }) => (
        <Link data-slot="protocol-expedient-link" className="ex-protocolo-link" to={`/mis-protocolos/${protocol.id}`}>
          {protocol.expedientNumber}
        </Link>
      ),
    },
    {
      accessorKey: 'title',
      enableHiding: false,
      meta: { label: 'Título', className: 'ex-protocolo-col--title' },
      cell: ({ row: { original: protocol }, table }) => {
        const committeeHidden = table.getColumn('currentCommittee')?.getIsVisible() === false
        return (
          <div className="ex-protocolo-title-wrap">
            <span data-slot="protocol-title" className="ex-protocolo-title-truncated">{protocol.title}</span>
            {committeeHidden && (
              <span className="ex-protocolo-title-meta">{protocol.currentCommittee}</span>
            )}
          </div>
        )
      },
    },
    {
      accessorKey: 'stage',
      meta: { label: 'Estado', width: '1%', className: 'ex-protocolo-col--compact' },
      cell: ({ row: { original: protocol } }) => (
        <span title={RESEARCHER_STAGE_HINT[protocol.stage]}>
          <ProtocolStatusBadge stage={protocol.stage} />
        </span>
      ),
    },
    {
      accessorKey: 'currentCommittee',
      meta: { label: 'Comité', width: '1%', className: 'ex-protocolo-col--compact' },
      cell: ({ row: { original: protocol } }) => (
        <ProtocolCommitteeBadge currentCommittee={protocol.currentCommittee} />
      ),
    },
    {
      id: 'principalInvestigator',
      meta: { label: 'Investigador' },
      cell: ({ row: { original: protocol } }) => (
        <span className="ex-protocolo-investigator">
          {`${protocol.principalInvestigator.firstName} ${protocol.principalInvestigator.lastName}`}
        </span>
      ),
    },
    {
      accessorKey: 'receptionDate',
      meta: { label: 'Recepción', width: '1%', className: 'ex-protocolo-col--compact' },
      cell: ({ row: { original: protocol } }) => formatDateOnly(protocol.receptionDate),
    },
    {
      id: 'actions',
      meta: { label: 'Acciones', align: 'right', width: '1%', className: 'ex-protocolo-col--compact' },
      cell: ({ row: { original: protocol } }) => (
        <DataTableRowActions
          label={`Acciones de ${protocol.expedientNumber}`}
          actions={[
            { label: 'Ver detalle', icon: 'sh-eye', onSelect: () => navigate(`/mis-protocolos/${protocol.id}`) },
            ...(protocol.stage === 'OBSERVED'
              ? [{ label: 'Subsanar', icon: 'sh-pencil' as const, onSelect: () => navigate(`/mis-protocolos/${protocol.id}/subsanar`) }]
              : []),
          ]}
        />
      ),
    },
  ]

  const empty = isFiltering ? (
    <EmptyState data-slot="protocol-empty" title="Ningún protocolo coincide"
      description="Prueba con otro término de búsqueda o quita los filtros de comité y estado." />
  ) : (
    <EmptyState data-slot="protocol-empty" title="Aún no participas en ningún protocolo"
      description="Cuando la oficina de investigación te registre como parte de un protocolo, aparecerá en esta lista con su estado." />
  )

  const filterControl = (iconOnly: boolean) => (
    <MyProtocolFiltersPanel
      value={{ committee, stage }}
      activeCount={activeFilterCount}
      iconOnly={iconOnly}
      onApply={(next) => { setCommittee(next.committee); setStage(next.stage); resetPage() }}
    />
  )

  const desktopToolbar = (
    <ListToolbar
      searchRef={searchRef}
      search={searchInput}
      onSearchChange={(value) => { setSearchInput(value); resetPage() }}
      searchLabel="Buscar protocolo"
      placeholder="Expediente, título o investigador"
      filters={filterControl(false)}
      chips={chips}
      onRemoveChip={onRemoveChip}
    />
  )

  return (
    <Stack gap={4} data-slot="my-protocols" className="ex-protocolo-content">
      {isNotLinked ? (
        <EmptyState data-slot="protocol-empty" title="Tu cuenta aún no está vinculada a un investigador"
          description="Comunícate con la oficina de investigación para que vinculen tu cuenta a tu registro de investigador (persona)." />
      ) : (
        <>
          {!isDesktop && (
            <ListToolbar variant="panel" searchRef={searchRef} search={searchInput}
              onSearchChange={(value) => { setSearchInput(value); resetPage() }}
              searchLabel="Buscar protocolo" placeholder="Expediente, título o investigador"
              count={{ total: isSearching ? searchList.total : infinite.total, singular: 'protocolo', plural: 'protocolos' }}
              filters={filterControl(true)}
              onClearAll={() => { setSearchInput(''); setCommittee(''); setStage(''); resetPage() }}
              hasActiveFilters={Boolean(searchInput || committee || stage)}
              chips={chips}
              onRemoveChip={onRemoveChip} />
          )}

          {isDesktop ? (
            <div className="ex-protocolo-table">
              <DataTable
                title="Listado"
                hideHeaderTitle
                columns={columns}
                data={visible}
                getRowId={(protocol) => protocol.id}
                loading={isPending}
                error={isError ? 'No se pudo cargar tu lista de protocolos. Verifica tu conexión e intenta nuevamente.' : undefined}
                onRowClick={(protocol) => navigate(`/mis-protocolos/${protocol.id}`)}
                empty={empty}
                enableColumnVisibility
                toolbar={desktopToolbar}
                pagination={meta ? {
                  meta,
                  onPageChange: setPage,
                  onPerPageChange: (nextLimit) => { setLimit(nextLimit); setPage(1) },
                  pageSizes: [8, 15, 25, 50],
                } : undefined}
              />
            </div>
          ) : (
            <div className="ex-protocolo-mobile-list">
              <InfiniteList list={isSearching ? searchList : infinite}
                renderItem={(protocol) => <MyProtocolCard protocol={protocol} />}
                renderSkeleton={() => <MyProtocolCardSkeleton />} noun="protocolos"
                loadingLabel="Cargando protocolos…"
                errorMessage="No se pudo cargar tu lista de protocolos. Verifica tu conexión e intenta nuevamente."
                nextErrorMessage="No se pudieron cargar más protocolos."
                empty={empty} />
            </div>
          )}
        </>
      )}
    </Stack>
  )
}
