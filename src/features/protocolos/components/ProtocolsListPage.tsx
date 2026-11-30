import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Download, Plus } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useDashboardReport } from '@/hooks/useDashboardStats'
import { useDownloadTask } from '@/hooks/useDownloadTask'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useInfiniteScroll } from '@/hooks/useInfiniteScroll'
import { useSlashFocus } from '@/hooks/useSlashFocus'
import { useAuth } from '@/hooks/useAuth'
import { useInfiniteProtocolsList } from '@/features/protocolos/hooks/useProtocols'
import { useProtocolDrafts } from '@/features/protocolos/hooks/useProtocolDrafts'
import { ProtocolDraftsView } from '@/features/protocolos/components/ProtocolDraftsView'
import { ProtocolCard, ProtocolCardSkeleton } from '@/features/protocolos/components/ProtocolCard'
import { ProtocolListToolbar } from '@/features/protocolos/components/ProtocolListToolbar'
import { ScrollToTopButton } from '@/features/protocolos/components/ScrollToTopButton'
import { matchesCommittee } from '@/features/protocolos/components/protocol-filters'
import { activeFilterChips, DEFAULT_PROTOCOL_LIST_FILTERS, resolveReceptionRange } from '@/features/protocolos/components/protocol-list-filters'
import { matchesReportSearch } from '@/features/protocolos/components/protocol-search'
import { downloadDashboardReport } from '@/utils/dashboardReport'
import type { ProtocolStatus } from '@/types/entities'

function NewProtocolButton() {
  const navigate = useNavigate()
  return <Button size="sm" className="ml-auto shrink-0" aria-label="Nuevo protocolo" onClick={() => navigate('/protocolos/nuevo')}>
    <Plus aria-hidden="true" /><span className="sm:hidden">Nuevo</span><span className="hidden sm:inline">Nuevo protocolo</span>
  </Button>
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
  const searchRef = useRef<HTMLInputElement>(null)
  useSlashFocus(searchRef)
  const navigate = useNavigate()
  const [searchInput, setSearchInput] = useState('')
  const [filters, setFilters] = useState(DEFAULT_PROTOCOL_LIST_FILTERS)
  const [downloadError, setDownloadError] = useState('')
  const [sentinel, setSentinel] = useState<HTMLDivElement | null>(null)
  const reportHintId = useId()
  const { run } = useDownloadTask()
  const debounced = useDebouncedValue(searchInput, 300)
  const search = (searchInput.trim() ? debounced : '').trim()
  const range = resolveReceptionRange(filters)
  const queryFilters = {
    search: search || undefined,
    committee: filters.committee || undefined,
    stage: filters.stage || undefined,
    receptionDateFrom: range.from,
    receptionDateTo: range.to,
  }
  const {
    data, isPending, isError, hasNextPage, isFetching, isFetchingNextPage,
    isFetchNextPageError, fetchNextPage,
  } = useInfiniteProtocolsList(queryFilters)
  const report = useDashboardReport(range.from, range.to, true, filters.period === 'all')
  const protocols = useMemo(() => {
    const seen = new Set<string>()
    return (data?.pages.flatMap((page) => page.data) ?? []).filter((protocol) => {
      if (seen.has(protocol.id)) return false
      seen.add(protocol.id)
      return true
    })
  }, [data])
  const total = data?.pages.at(-1)?.meta.total
  const hasCriteria = Boolean(search || activeFilterChips(filters).length)
  const loadMore = useCallback(() => {
    void fetchNextPage({ cancelRefetch: false })
  }, [fetchNextPage])
  useInfiniteScroll(sentinel, {
    enabled: hasNextPage && !isFetching && !isFetchNextPageError,
    onIntersect: loadMore,
    resetKey: data?.pages.length ?? 0,
  })

  const serializedFilters = JSON.stringify(queryFilters)
  const previousFilters = useRef(serializedFilters)
  useEffect(() => {
    if (previousFilters.current !== serializedFilters) {
      previousFilters.current = serializedFilters
      window.scrollTo({ top: 0 })
    }
  }, [serializedFilters])
  useEffect(() => () => { window.scrollTo({ top: 0 }) }, [])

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
      <ProtocolListToolbar searchRef={searchRef} search={searchInput} onSearchChange={setSearchInput}
        filters={filters} onFiltersChange={setFilters} />
      {(downloadError || report.isError) && <Alert variant="destructive"><AlertDescription>{downloadError || 'No se pudo cargar el periodo de protocolos.'}</AlertDescription></Alert>}
      <div data-slot="protocol-list-heading" className="flex items-center justify-between gap-3">
        <h2 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Listado{total !== undefined ? ` (${total})` : ''}</h2>
        <div data-slot="protocol-report-action" className="flex min-w-0 flex-col items-start gap-1">
          <Button variant="outline" size="sm" aria-label="Exportar Excel" title="Exporta los resultados filtrados actuales" aria-describedby={reportHintId} onClick={handleDownload}
            disabled={report.isFetching || report.isError || !report.data}>
            <Download aria-hidden="true" /><span className="sm:hidden">Excel</span><span className="hidden sm:inline">Exportar Excel</span>
          </Button>
          <p id={reportHintId} data-slot="protocol-report-hint" className="sr-only">Exporta los resultados filtrados actuales</p>
        </div>
      </div>

      {isPending ? (
        <>
          {Array.from({ length: 5 }, (_, index) => <ProtocolCardSkeleton key={index} />)}
          <span className="sr-only" role="status">Cargando protocolos…</span>
        </>
      ) : isError && !data ? (
        <Alert variant="destructive"><AlertDescription>No se pudo cargar la lista de protocolos. Verifica tu conexión e intenta nuevamente.</AlertDescription></Alert>
      ) : protocols.length === 0 ? (
        <div data-slot="protocol-list-empty" className="flex flex-col items-start gap-3 text-left">
          <p data-slot="protocol-list-empty-message" className="m-0">{hasCriteria
            ? 'No se encontraron protocolos con los filtros aplicados.'
            : 'Aún no hay protocolos registrados.'}</p>
          {!hasCriteria && <Button variant="ghost" onClick={() => navigate('/protocolos/nuevo')}>Registrar el primero</Button>}
        </div>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
          {protocols.map((protocol) => <li key={protocol.id}><ProtocolCard protocol={protocol} /></li>)}
        </ul>
      )}
      {isFetchingNextPage && Array.from({ length: 3 }, (_, index) => <ProtocolCardSkeleton key={index} />)}
      {isFetchNextPageError && <Alert variant="destructive"><AlertDescription>
        No se pudieron cargar más protocolos.
        <Button variant="outline" size="sm" onClick={loadMore} disabled={isFetching}>Reintentar</Button>
      </AlertDescription></Alert>}
      <div ref={setSentinel} className="h-px" aria-hidden="true" />
      {protocols.length > 0 && <p role="status" className="m-0 text-xs text-muted-foreground">
        {hasNextPage ? `Mostrando ${protocols.length} de ${total} protocolos` : 'Fin de los resultados'}
      </p>}
      <ScrollToTopButton />
    </div>
  )
}
