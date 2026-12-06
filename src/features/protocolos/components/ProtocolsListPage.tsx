import { formatDateOnly } from '@/lib/date-format'
import { useCallback, useId, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import type { ColumnDef } from '@tanstack/react-table'
import { Download } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useDashboardReport } from '@/hooks/useDashboardStats'
import { useDownloadTask } from '@/hooks/useDownloadTask'
import { useListSearch } from '@/hooks/useListSearch'
import { useIsDesktop } from '@/hooks/useIsDesktop'
import { usePagedList } from '@/hooks/usePagedList'
import { listProtocols } from '@/api/protocols'
import { DataTable } from '@/components/shared/data-table'
import { ProtocolStatusBadge } from '@/features/protocolos/components/ProtocolStatusBadge'
import { ProtocolCommitteeBadge } from '@/features/protocolos/components/ProtocolCommitteeBadge'
import { useResetScrollOnChange } from '@/hooks/useResetScrollOnChange'
import { uniqueById } from '@/lib/infinite-list'
import { useSlashFocus } from '@/hooks/useSlashFocus'
import { useAuth } from '@/hooks/useAuth'
import { useInfiniteProtocolsList } from '@/features/protocolos/hooks/useProtocols'
import { useProtocolDrafts } from '@/features/protocolos/hooks/useProtocolDrafts'
import { ProtocolDraftsView } from '@/features/protocolos/components/ProtocolDraftsView'
import { ProtocolCard, ProtocolCardSkeleton } from '@/features/protocolos/components/ProtocolCard'
import { ListToolbar } from '@/components/shared/list/ListToolbar'
import { ListHeading } from '@/components/shared/list/ListHeading'
import { NewEntityButton } from '@/components/shared/list/NewEntityButton'
import { InfiniteList } from '@/components/shared/list/InfiniteList'
import { ProtocolListFiltersPanel } from '@/features/protocolos/components/ProtocolListFiltersPanel'
import { matchesCommittee } from '@/features/protocolos/components/protocol-filters'
import { activeFilterChips, removeProtocolFilter, DEFAULT_PROTOCOL_LIST_FILTERS, resolveReceptionRange } from '@/features/protocolos/components/protocol-list-filters'
import { matchesReportSearch } from '@/features/protocolos/components/protocol-search'
import { buildProtocolListQuery, canIncludeReviewed } from './protocol-list-query.ts'
import { downloadDashboardReport } from '@/utils/dashboardReport'
import type { Protocol, ProtocolStatus } from '@/types/entities'

const columns: ColumnDef<Protocol>[] = [
  {
    accessorKey: 'expedientNumber', meta: { label: 'N° Expediente', mono: true },
    cell: ({ row: { original: protocol } }) => (
      <Link data-slot="protocol-expedient-link" className="font-mono tabular-nums hover:underline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2" to={`/protocolos/${protocol.id}`}>
        {protocol.expedientNumber}
      </Link>
    ),
  },
  {
    accessorKey: 'title', meta: { label: 'Título' },
    cell: ({ row: { original: protocol } }) => <span data-slot="protocol-title" className="block max-w-80 truncate">{protocol.title}</span>,
  },
  { accessorKey: 'stage', meta: { label: 'Estado' }, cell: ({ row }) => <ProtocolStatusBadge stage={row.original.stage} /> },
  { accessorKey: 'currentCommittee', meta: { label: 'Comité' }, cell: ({ row }) => <ProtocolCommitteeBadge currentCommittee={row.original.currentCommittee} /> },
  {
    id: 'principalInvestigator', meta: { label: 'Investigador principal' },
    cell: ({ row: { original: protocol } }) => `${protocol.principalInvestigator.firstName} ${protocol.principalInvestigator.lastName}`,
  },
  { accessorKey: 'receptionDate', meta: { label: 'Fecha de recepción', mono: true }, cell: ({ row }) => formatDateOnly(row.original.receptionDate) },
]

function NewProtocolButton() {
  const navigate = useNavigate()
  return <NewEntityButton shortLabel="Nuevo" label="Nuevo protocolo" onClick={() => navigate('/protocolos/nuevo')} />
}

export function ProtocolsListPage() {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const canManageDrafts = [user?.role, ...(user?.roles ?? [])].some((role) => role === 'SUPERADMIN' || role === 'ADMIN')
  const drafts = useProtocolDrafts(canManageDrafts ? user?.id : undefined)
  const view = canManageDrafts && params.get('vista') === 'borradores' ? 'borradores' : 'registrados'
  return <>
    <Tabs value={view} onValueChange={(next) => {
      const query = new URLSearchParams(params)
      if (next === 'borradores') query.set('vista', next)
      else query.delete('vista')
      setParams(query)
      window.scrollTo({ top: 0 })
    }} className="gap-3">
      <div data-slot="protocol-list-actions" className="flex items-center justify-between gap-2">
        {canManageDrafts && <TabsList aria-label="Vista de protocolos">
          <TabsTrigger value="registrados">Registrados</TabsTrigger>
          <TabsTrigger value="borradores">Borradores (<span data-slot="protocol-draft-count" className="font-mono tabular-nums">{drafts.result.drafts.length + drafts.result.invalid.length}</span>)</TabsTrigger>
        </TabsList>}
        <NewProtocolButton />
      </div>
      <TabsContent value="registrados"><ProtocolsListContent /></TabsContent>
      {canManageDrafts && user && <TabsContent value="borradores" className="grid gap-5">
        <ProtocolDraftsView key={user.id} userId={user.id} {...drafts} />
      </TabsContent>}
    </Tabs>
  </>
}

function ProtocolsListContent() {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const roles = [user?.role, ...(user?.roles ?? [])]
  const showReviewedSwitch = canIncludeReviewed(roles)
  const includeReviewed = showReviewedSwitch && params.get('revisados') === '1'
  const reviewedSwitchId = useId()
  const isDesktop = useIsDesktop()
  const searchRef = useRef<HTMLInputElement>(null)
  useSlashFocus(searchRef)
  const navigate = useNavigate()
  const [searchInput, setSearchInput] = useState('')
  const [filters, setFilters] = useState(DEFAULT_PROTOCOL_LIST_FILTERS)
  const [downloadError, setDownloadError] = useState('')
  const reportHintId = useId()
  const { run } = useDownloadTask()
  const search = useListSearch(searchInput)
  const range = resolveReceptionRange(filters)
  const queryFilters = buildProtocolListQuery(filters, { search, range, includeReviewed, roles })
  const {
    data, isPending, isError, hasNextPage, isFetching, isFetchingNextPage,
    isFetchNextPageError, fetchNextPage,
  } = useInfiniteProtocolsList(queryFilters, !isDesktop)
  const paged = usePagedList({
    queryKey: ['protocols', 'list'],
    filtersKey: JSON.stringify(queryFilters),
    fetchPage: (pagination) => listProtocols({ ...queryFilters, ...pagination }),
    enabled: isDesktop,
  })
  const report = useDashboardReport(range.from, range.to, true, filters.period === 'all')
  const protocols = useMemo(() => uniqueById(data?.pages ?? []), [data])
  const total = isDesktop ? paged.meta?.total : data?.pages.at(-1)?.meta.total
  const hasCriteria = Boolean(search || activeFilterChips(filters).length)
  const loadMore = useCallback(() => {
    void fetchNextPage({ cancelRefetch: false })
  }, [fetchNextPage])
  useResetScrollOnChange(JSON.stringify(queryFilters))

  const empty = <div data-slot="protocol-list-empty" className="flex flex-col items-start gap-3 text-left">
    <p data-slot="protocol-list-empty-message" className="m-0">{hasCriteria
      ? 'No se encontraron protocolos con los filtros aplicados.'
      : 'Aún no hay protocolos registrados.'}</p>
    {!hasCriteria && <Button variant="ghost" onClick={() => navigate('/protocolos/nuevo')}>Registrar el primero</Button>}
  </div>

  async function handleDownload() {
    setDownloadError('')
    if (report.isFetching || report.isError || !report.data) return
    const protocols = report.data.protocols.filter((protocol) =>
      matchesCommittee(protocol, filters.committee) && (!filters.stage || protocol.stage === filters.stage) &&
      matchesReportSearch(protocol, searchInput),
    )
    const byStatus = { ...report.data.byStatus }
    for (const status of Object.keys(byStatus) as ProtocolStatus[]) byStatus[status] = 0
    for (const protocol of protocols) byStatus[protocol.status]++
    try {
      await run('Descargando reporte Excel…', () => downloadDashboardReport({ ...report.data!, protocols, total: protocols.length, byStatus }))
    } catch {
      setDownloadError('No se pudo generar el archivo Excel. Intenta nuevamente.')
    }
  }

  return (
    <div data-slot="protocol-list-content" className="flex min-w-0 flex-col gap-3">
      <ListToolbar searchRef={searchRef} search={searchInput} onSearchChange={setSearchInput}
        searchLabel="Buscar protocolo" placeholder="Buscar expediente, título o investigador..."
        filters={<ProtocolListFiltersPanel value={filters} activeCount={activeFilterChips(filters).length} onApply={setFilters} />}
        chips={activeFilterChips(filters)} onRemoveChip={(key) => setFilters(removeProtocolFilter(filters, key))} />
      {showReviewedSwitch && <label htmlFor={reviewedSwitchId} className="flex min-h-11 cursor-pointer items-center gap-2 self-start rounded-none text-sm">
        <Switch id={reviewedSwitchId} checked={includeReviewed} onCheckedChange={(checked) => {
          setParams((current) => {
            const query = new URLSearchParams(current)
            if (checked) query.set('revisados', '1')
            else query.delete('revisados')
            return query
          })
        }} />
        Incluir ya revisados por mí
      </label>}
      {(downloadError || report.isError) && <Alert variant="destructive"><AlertDescription>{downloadError || 'No se pudo cargar el periodo de protocolos.'}</AlertDescription></Alert>}
      <ListHeading total={total} action={
        <div data-slot="protocol-report-action" className="flex min-w-0 flex-col items-start gap-1">
          <Button variant="outline" size="sm" aria-label="Exportar Excel" title="Exporta los resultados filtrados actuales" aria-describedby={reportHintId} onClick={handleDownload}
            disabled={report.isFetching || report.isError || !report.data}>
            <Download aria-hidden="true" /><span className="sm:hidden">Excel</span><span className="hidden sm:inline">Exportar Excel</span>
          </Button>
          <p id={reportHintId} data-slot="protocol-report-hint" className="sr-only">Exporta los resultados filtrados actuales</p>
        </div>
      } />

      {isDesktop ? paged.isError ? (
        <Alert variant="destructive"><AlertDescription>No se pudo cargar la lista de protocolos. Verifica tu conexión e intenta nuevamente.</AlertDescription></Alert>
      ) : (
        <div className="[&_[data-slot=card-header]]:sr-only">
          <DataTable title="Protocolos" columns={columns} data={paged.items} getRowId={(protocol) => protocol.id}
            loading={paged.isPending} loadingRows={8} empty={empty}
            onRowClick={(protocol) => navigate(`/protocolos/${protocol.id}`)}
            pagination={paged.meta && { meta: paged.meta, onPageChange: paged.setPage }} />
        </div>
      ) : <InfiniteList list={{
        items: protocols, total, isPending, isError, hasData: Boolean(data), hasNextPage,
        isFetching, isFetchingNextPage, isFetchNextPageError, loadedPages: data?.pages.length ?? 0, loadMore,
      }} renderItem={(protocol) => <ProtocolCard protocol={protocol} />}
        renderSkeleton={() => <ProtocolCardSkeleton />} noun="protocolos" loadingLabel="Cargando protocolos…"
        errorMessage="No se pudo cargar la lista de protocolos. Verifica tu conexión e intenta nuevamente."
        nextErrorMessage="No se pudieron cargar más protocolos."
        empty={empty} />}
    </div>
  )
}
