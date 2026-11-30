import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import type { ColumnDef } from '@tanstack/react-table'
import { Download, Plus } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { ProtocolFilters } from './ProtocolFilters'
import { matchesCommittee } from './protocol-filters'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DataTable, DataTableToolbar } from '@/components/shared/data-table'
import { DateRangeFilter, type DateRangeValue } from '@/components/shared/DateRangeFilter'
import { useDashboardReport } from '@/hooks/useDashboardStats'
import { useDownloadTask } from '@/hooks/useDownloadTask'
import { downloadDashboardReport } from '@/utils/dashboardReport'
import { formatDisplayDate } from '@/lib/iso-date'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useProtocolsList } from '@/features/protocolos/hooks/useProtocols'
import { useSlashFocus } from '@/hooks/useSlashFocus'
import { useAuth } from '@/hooks/useAuth'
import { useProtocolDrafts } from '@/features/protocolos/hooks/useProtocolDrafts'
import { ProtocolDraftsView } from '@/features/protocolos/components/ProtocolDraftsView'
import { matchesProtocolSearch } from '@/features/protocolos/components/protocol-search'
import { ProtocolStatusBadge } from '@/features/protocolos/components/ProtocolStatusBadge'
import { ProtocolCommitteeBadge } from '@/features/protocolos/components/ProtocolCommitteeBadge'
import type { Committee, ProtocolStage, ProtocolStatus, Protocol } from '@/types/entities'

const PAGE_SIZE = 8
const SEARCH_FETCH_LIMIT = 100

function NewProtocolButton() {
  const navigate = useNavigate()
  return <Button onClick={() => navigate('/protocolos/nuevo')}><Plus aria-hidden="true" />Nuevo protocolo</Button>
}

export function ProtocolsListPage() {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const canManageDrafts = [user?.role, ...(user?.roles ?? [])].some((role) => role === 'SUPERADMIN' || role === 'ADMIN')
  const drafts = useProtocolDrafts(canManageDrafts ? user?.id : undefined)
  const view = canManageDrafts && params.get('vista') === 'borradores' ? 'borradores' : 'registrados'
  return <Tabs value={view} onValueChange={(next) => {
    const query = new URLSearchParams(params)
    if (next === 'borradores') query.set('vista', next)
    else query.delete('vista')
    setParams(query)
  }} className="gap-5">
    {canManageDrafts && <div data-slot="protocol-list-actions" className="flex flex-wrap items-center justify-between gap-3">
      <TabsList aria-label="Vista de protocolos">
        <TabsTrigger value="registrados">Registrados</TabsTrigger>
        <TabsTrigger value="borradores">Borradores (<span data-slot="protocol-draft-count" className="font-mono tabular-nums">{drafts.result.drafts.length + drafts.result.invalid.length}</span>)</TabsTrigger>
      </TabsList>
    </div>}
    <TabsContent value="registrados"><ProtocolsListContent /></TabsContent>
    {canManageDrafts && user && <TabsContent value="borradores" className="grid gap-5">
      <DataTableToolbar actions={<NewProtocolButton />} />
      <ProtocolDraftsView key={user.id} userId={user.id} {...drafts} />
    </TabsContent>}
  </Tabs>
}

function ProtocolsListContent() {
  const searchRef = useRef<HTMLInputElement>(null)
  useSlashFocus(searchRef)
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [searchPage, setSearchPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [range, setRange] = useState<DateRangeValue>({ from: '', to: '', all: true })
  const [validRange, setValidRange] = useState(true)
  const [downloadError, setDownloadError] = useState('')
  const { run } = useDownloadTask()
  const report = useDashboardReport(range.from || undefined, range.to || undefined, true, range.all)
  const [committee, setCommittee] = useState<Committee | ''>('')
  const [stage, setStage] = useState<ProtocolStage | ''>('')

  const searchTerm = useDebouncedValue(searchInput, 300)
  const isSearching = searchTerm.trim().length > 0

  const handleSearchChange = (value: string) => {
    setSearchInput(value)
    setSearchPage(1)
  }

  const handleFiltersChange = (nextCommittee: Committee | '', nextStage: ProtocolStage | '') => {
    setCommittee(nextCommittee)
    setStage(nextStage)
    setPage(1)
    setSearchPage(1)
  }

  const { data, isPending, isError } = useProtocolsList({
    page: isSearching ? 1 : page,
    limit: isSearching ? SEARCH_FETCH_LIMIT : PAGE_SIZE,
    committee: committee || undefined,
    stage: stage || undefined,
    receptionDateFrom: range.all ? undefined : report.data?.from,
    receptionDateTo: range.all ? undefined : report.data?.to,
  }, isSearching)

  const filteredProtocols = useMemo(
    () => (isSearching && data ? data.data.filter((protocol) => matchesProtocolSearch(protocol, searchTerm)) : null),
    [isSearching, data, searchTerm],
  )

  const visibleProtocols = isSearching
    ? (filteredProtocols ?? []).slice((searchPage - 1) * PAGE_SIZE, searchPage * PAGE_SIZE)
    : (data?.data ?? [])

  const paginationMeta = isSearching
    ? { page: searchPage, limit: PAGE_SIZE, total: filteredProtocols?.length ?? 0 }
    : data?.meta

  async function handleDownload() {
    setDownloadError('')
    if (!validRange || report.isFetching || report.isError || !report.data) return
    const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
    const term = normalize(searchInput)
    const protocols = report.data.protocols.filter((protocol) =>
      matchesCommittee(protocol, committee) && (!stage || protocol.stage === stage) &&
      (!term || [protocol.expedientNumber, protocol.title, protocol.principalInvestigator].some((value) => normalize(value).includes(term))),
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
    { accessorKey: 'receptionDate', meta: { label: 'Fecha de recepción', mono: true }, cell: ({ row }) => row.original.receptionDate.slice(0, 10) },
  ]

  return (
    <div data-slot="protocol-list-content" className="flex min-w-0 flex-col gap-5">
      <DateRangeFilter allowAll value={range} onChange={(next) => { setRange(next); setPage(1); setSearchPage(1) }}
        onValidityChange={setValidRange}
        action={<div data-slot="protocol-report-action" className="flex min-w-0 flex-col items-start gap-1">
          <Button variant="outline" onClick={handleDownload} disabled={!validRange || report.isFetching || report.isError || !report.data}><Download aria-hidden="true" />Descargar reporte Excel</Button>
          <span data-slot="protocol-report-hint" className="text-2xs text-muted-foreground font-mono tabular-nums">{report.data ? (range.all ? 'Todas las fechas · incluye comité, estado y búsqueda' : `Recepción: del ${formatDisplayDate(report.data.from)} al ${formatDisplayDate(report.data.to)} · incluye comité, estado y búsqueda`) : 'Cargando periodo…'}</span>
        </div>} />
      {(downloadError || report.isError) && <Alert variant="destructive"><AlertDescription>{downloadError || 'No se pudo cargar el periodo de protocolos.'}</AlertDescription></Alert>}
      <DataTableToolbar search={{
        inputRef: searchRef, value: searchInput, onChange: handleSearchChange,
        label: 'Buscar protocolo', placeholder: 'Buscar por N° de expediente, título o investigador principal...',
      }} actions={<NewProtocolButton />}>
        <ProtocolFilters committee={committee} stage={stage} onChange={handleFiltersChange} />
      </DataTableToolbar>

      {isError ? (
        <Alert variant="destructive"><AlertDescription>No se pudo cargar la lista de protocolos. Verifica tu conexión e intenta nuevamente.</AlertDescription></Alert>
      ) : (
        <DataTable title="Listado" columns={columns} data={visibleProtocols} getRowId={(protocol) => protocol.id}
          loading={isPending} loadingRows={PAGE_SIZE}
          onRowClick={(protocol) => navigate(`/protocolos/${protocol.id}`)}
          empty={
            <div data-slot="protocol-list-empty" className="flex flex-col items-start gap-3 text-left">
              <p data-slot="protocol-list-empty-message" className="m-0">{isSearching || committee || stage || !range.all
                ? 'No se encontraron protocolos con los filtros aplicados.'
                : 'Aún no hay protocolos registrados.'}</p>
              {!isSearching && !committee && !stage && range.all && (
                <Button variant="ghost" onClick={() => navigate('/protocolos/nuevo')}>Registrar el primero</Button>
              )}
            </div>
          }
          pagination={paginationMeta && { meta: paginationMeta, onPageChange: isSearching ? setSearchPage : setPage }} />
      )}
    </div>
  )
}
