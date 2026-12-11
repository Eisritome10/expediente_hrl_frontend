import { formatDateOnly } from '@/lib/date-format'
import type { ColumnDef } from '@tanstack/react-table'
import { Alert, Stack, Switch } from '@hrl/core-ui'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { useProtocolsList } from '@/features/protocolos/hooks/useProtocols'
import { ProtocolStatusBadge } from '@/features/protocolos/components/ProtocolStatusBadge'
import { ProtocolCommitteeBadge } from '@/features/protocolos/components/ProtocolCommitteeBadge'
import { ProtocolCard, ProtocolCardSkeleton } from '@/features/protocolos/components/ProtocolCard'
import { DEFAULT_PROTOCOL_LIST_FILTERS } from '@/features/protocolos/components/protocol-list-filters'
import { buildProtocolListQuery, canIncludeReviewed } from '@/features/protocolos/components/protocol-list-query'
import { DataTable, DataTableToolbar } from '@/components/shared/data-table'
import { InfiniteList } from '@/components/shared/list/InfiniteList'
import { ListFiltersPanel } from '@/components/shared/list/ListFiltersPanel'
import { ListToolbar } from '@/components/shared/list/ListToolbar'
import { listProtocols } from '@/api/protocols'
import { useRef, useState } from 'react'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useInfiniteList } from '@/hooks/useInfiniteList'
import { useIsDesktop } from '@/hooks/useIsDesktop'
import type { Protocol } from '@/types/entities'

const PAGE_SIZE = 8

export function CommitteePendingPage() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const searchRef = useRef<HTMLInputElement>(null)
  const roles = [user?.role, ...(user?.roles ?? [])]
  const showReviewedSwitch = canIncludeReviewed(roles)
  const includeReviewed = showReviewedSwitch && params.get('revisados') === '1'
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const searchTerm = useDebouncedValue(search, 300)
  const queryFilters = buildProtocolListQuery(DEFAULT_PROTOCOL_LIST_FILTERS, {
    search: searchTerm.trim() || undefined, range: {}, includeReviewed, roles,
  })
  const { data, isPending, isError } = useProtocolsList({ page, limit: PAGE_SIZE, ...queryFilters })
  const infinite = useInfiniteList<Protocol>({
    queryKey: ['protocols', 'list', 'infinite', queryFilters],
    fetchPage: (pagination) => listProtocols({ ...queryFilters, ...pagination }),
    enabled: !isDesktop,
  })
  const ethicsNote = (protocol: Protocol) => user?.role === 'CIEI' && protocol.status !== 'FINALIZED' && (!protocol.riskLevel || !protocol.reviewType)
    ? <span className="ex-dashboard__ethics">Falta evaluación ética</span>
    : undefined
  const columns: ColumnDef<Protocol>[] = [
    { accessorKey: 'expedientNumber', meta: { label: 'Expediente', mono: true }, cell: ({ row: { original: protocol } }) => <Link data-slot="protocol-expedient-link" className="ex-dashboard__link" to={`/comite/${protocol.id}`}>{protocol.expedientNumber}</Link> },
    { accessorKey: 'title', meta: { label: 'Título' }, cell: ({ row: { original: protocol } }) => <span data-slot="protocol-title" className="ex-dashboard__protocol-title">{protocol.title}</span> },
    { accessorKey: 'stage', meta: { label: 'Estado' }, cell: ({ row: { original: protocol } }) => <Stack align="start" gap={1}><ProtocolStatusBadge stage={protocol.stage} />{ethicsNote(protocol)}</Stack> },
    { accessorKey: 'currentCommittee', meta: { label: 'Comité' }, cell: ({ row: { original: protocol } }) => <ProtocolCommitteeBadge currentCommittee={protocol.currentCommittee} /> },
    { accessorKey: 'principalInvestigator', meta: { label: 'Investigador principal' }, cell: ({ row: { original: protocol } }) => `${protocol.principalInvestigator.firstName} ${protocol.principalInvestigator.lastName}` },
    { accessorKey: 'receptionDate', meta: { label: 'Recepción', mono: true }, cell: ({ row: { original: protocol } }) => formatDateOnly(protocol.receptionDate) },
  ]
  const empty = <Stack gap={2} data-slot="protocol-empty" className="ex-dashboard__empty">
    <strong data-slot="protocol-empty-title" className="ex-dashboard__empty-title">{searchTerm.trim() ? 'No se encontraron protocolos.' : 'No hay protocolos en esta área.'}</strong>
    <p data-slot="protocol-empty-body" className="ex-dashboard__empty-body">{searchTerm.trim() ? 'Prueba con otros términos de búsqueda.' : 'Los protocolos asignados al comité aparecerán aquí.'}</p>
  </Stack>
  const applyReviewed = (checked: boolean) => {
    setPage(1)
    setParams((current) => {
      const query = new URLSearchParams(current)
      if (checked) query.set('revisados', '1')
      else query.delete('revisados')
      return query
    })
  }
  const reviewedFilter = <ListFiltersPanel value={includeReviewed} clearedValue={false}
    activeCount={includeReviewed ? 1 : 0} onApply={applyReviewed}
    ariaLabel="Filtros de la bandeja del comité" description="Incluye los protocolos que ya revisaste.">
    {(draft, setDraft) => <Switch label="Incluir ya revisados por mí" description="" className="ex-dashboard__switch"
      checked={draft} onChange={setDraft} />}
  </ListFiltersPanel>
  return <Stack data-slot="committee-pending" className="ex-dashboard" gap={5}>
    {isDesktop && showReviewedSwitch && <Switch label="Incluir ya revisados por mí" description="" className="ex-dashboard__switch" checked={includeReviewed} onChange={applyReviewed} />}
    {isDesktop ? (
      <DataTableToolbar search={{
        value: search, onChange: (value) => { setSearch(value.slice(0, 150)); setPage(1) },
        label: 'Buscar protocolo', placeholder: 'Buscar por expediente, título o investigador principal',
      }} />
    ) : (
      <ListToolbar variant="panel" searchRef={searchRef} search={search}
        onSearchChange={(value) => { setSearch(value.slice(0, 150)); setPage(1) }}
        searchLabel="Buscar protocolo" placeholder="Buscar por expediente, título o investigador principal"
        count={{ total: infinite.total, singular: 'protocolo', plural: 'protocolos' }}
        filters={showReviewedSwitch ? reviewedFilter : undefined} />
    )}
    {isDesktop ? (isError ? <Alert tone="error">No se pudieron cargar los protocolos del comité.</Alert> :
      <DataTable title="Protocolos" columns={columns} data={data?.data ?? []} getRowId={(protocol) => protocol.id}
        loading={isPending} loadingRows={PAGE_SIZE}
        empty={empty}
        onRowClick={(protocol) => navigate(`/comite/${protocol.id}`)}
        pagination={data?.meta ? { meta: data.meta, onPageChange: setPage } : undefined} />) : (
      <div className="ex-protocolo-mobile-list">
        <InfiniteList list={infinite}
          renderItem={(protocol) => <ProtocolCard protocol={protocol} to={`/comite/${protocol.id}`} note={ethicsNote(protocol)} />}
          renderSkeleton={() => <ProtocolCardSkeleton />} noun="protocolos" loadingLabel="Cargando protocolos…"
          errorMessage="No se pudieron cargar los protocolos del comité."
          nextErrorMessage="No se pudieron cargar más protocolos."
          empty={empty} />
      </div>
    )}
  </Stack>
}
