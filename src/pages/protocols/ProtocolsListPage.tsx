import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Alert, Button, EmptyState, FilterBar, Icon, Input, SegmentedControl, Stack, type Column } from '@hrl/core-ui'
import { DateRangeFilter, type DateRangeValue } from '@/components/shared/DateRangeFilter'
import { useDashboardReport } from '@/hooks/useDashboardStats'
import { useDownloadTask } from '@/hooks/useDownloadTask'
import { downloadDashboardReport } from '@/utils/dashboardReport'
import { formatDisplayDate } from '@/lib/iso-date'
import { ListTableCard } from '@/components/shared/ListTableCard'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useProtocolsList } from '@/hooks/useProtocols'
import { useSlashFocus } from '@/hooks/useSlashFocus'
import { useAuth } from '@/hooks/useAuth'
import { useProtocolDrafts } from '@/hooks/useProtocolDrafts'
import { ProtocolDraftsView } from './ProtocolDraftsView'
import { matchesProtocolSearch } from '@/pages/protocols/protocol-search'
import { ProtocolStatusBadge } from '@/pages/protocols/ProtocolStatusBadge'
import { ProtocolCommitteeBadge } from '@/pages/protocols/ProtocolCommitteeBadge'
import type { ProtocolStatus, Protocol } from '@/types/entities'

const PAGE_SIZE = 6
const SEARCH_FETCH_LIMIT = 100

export function ProtocolsListPage() {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const canManageDrafts = [user?.role, ...(user?.roles ?? [])].some((role) => role === 'SUPERADMIN' || role === 'ADMIN')
  const drafts = useProtocolDrafts(canManageDrafts ? user?.id : undefined)
  const view = canManageDrafts && params.get('vista') === 'borradores' ? 'borradores' : 'registrados'
  return <Stack gap={5}>
    <Stack direction="row" align="center" justify="between" gap={3} wrap>
      {canManageDrafts && <SegmentedControl label="Vista de protocolos" value={view}
        options={[
          { value: 'registrados', label: 'Registrados' },
          { value: 'borradores', label: `Borradores (${drafts.result.drafts.length + drafts.result.invalid.length})` },
        ]}
        onChange={(next) => {
          const query = new URLSearchParams(params)
          if (next === 'borradores') query.set('vista', next)
          else query.delete('vista')
          setParams(query)
        }} />}
      <Button onClick={() => navigate('/protocolos/nuevo')} icon="sh-doc">Nuevo protocolo</Button>
    </Stack>
    {view === 'borradores' && user
      ? <ProtocolDraftsView key={user.id} userId={user.id} {...drafts} />
      : <ProtocolsListContent />}
  </Stack>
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
  const [selectedStatus, setSelectedStatus] = useState<ProtocolStatus | ''>('')

  const searchTerm = useDebouncedValue(searchInput, 300)
  const isSearching = searchTerm.trim().length > 0

  const handleSearchChange = (value: string) => {
    setSearchInput(value)
    setSearchPage(1)
  }

  const handleStatusChange = (status: ProtocolStatus | '') => {
    setSelectedStatus(status)
    setPage(1)
    setSearchPage(1)
  }

  const { data, isPending, isError } = useProtocolsList({
    page: isSearching ? 1 : page,
    limit: isSearching ? SEARCH_FETCH_LIMIT : PAGE_SIZE,
    status: selectedStatus || undefined,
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
      (!selectedStatus || protocol.status === selectedStatus) &&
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

  const columns: Column<Protocol>[] = [
    {
      key: 'expedientNumber', label: 'N° Expediente',
      render: (protocol) => (
        <Link className="ex-protocol-list-link" to={`/protocolos/${protocol.id}`}>
          {protocol.expedientNumber}
        </Link>
      ),
    },
    {
      key: 'title', label: 'Título',
      // hrl-nativo: texto de dominio con truncado dentro de la celda del kit.
      render: (protocol) => <span className="ex-protocol-list-title">{protocol.title}</span>,
    },
    { key: 'status', label: 'Estado', render: (protocol) => <ProtocolStatusBadge status={protocol.status} /> },
    { key: 'currentCommittee', label: 'Comité', render: (protocol) => <ProtocolCommitteeBadge currentCommittee={protocol.currentCommittee} /> },
    {
      key: 'principalInvestigator', label: 'Investigador principal',
      render: (protocol) => `${protocol.principalInvestigator.firstName} ${protocol.principalInvestigator.lastName}`,
    },
    { key: 'receptionDate', label: 'Fecha de recepción', render: (protocol) => protocol.receptionDate.slice(0, 10) },
  ]

  return (
    <Stack gap={5}>
      <DateRangeFilter allowAll value={range} onChange={(next) => { setRange(next); setPage(1); setSearchPage(1) }}
        onValidityChange={setValidRange}
        action={<Stack gap={1}>
          <Button icon="sh-export" onClick={handleDownload} disabled={!validRange || report.isFetching || report.isError || !report.data}>Descargar reporte Excel</Button>
          <span className="ex-dashboard-range-export-hint">{report.data ? (range.all ? 'Todas las fechas · incluye estado y búsqueda' : `Recepción: del ${formatDisplayDate(report.data.from)} al ${formatDisplayDate(report.data.to)} · incluye estado y búsqueda`) : 'Cargando periodo…'}</span>
        </Stack>} />
      {(downloadError || report.isError) && <Alert tone="error">{downloadError || 'No se pudo cargar el periodo de protocolos.'}</Alert>}
      <div className="ex-protocol-filters"><FilterBar columns={3}>
        {/* hrl-nativo: puente de ref para conservar el atajo /; Input del kit no expone ref. */}
        <div ref={(element) => { searchRef.current = element?.querySelector('input') ?? null }}>
          <Input label="Buscar protocolo" labelHidden searchIcon value={searchInput}
            onChange={(event) => handleSearchChange(event.target.value)}
            placeholder="Buscar por N° de expediente, título o investigador principal..." />
        </div>
        <Stack direction="row" align="center" gap={2}>
          {/* GAP-ICON: FunnelIcon -> sh-search */}
          <Icon name="sh-search" size={16} />
          <Input label="Filtrar por estado" labelHidden kind="select" value={selectedStatus}
            onChange={(event) => handleStatusChange(event.target.value as ProtocolStatus | '')}
            options={[
              { value: '', label: 'Todos los estados' },
              { value: 'CREATED', label: 'Creado' },
              { value: 'CIC_OBSERVED', label: 'Observado CIC' },
              { value: 'CIC_CORRECTED', label: 'Corregido CIC' },
              { value: 'CIEI_OBSERVED', label: 'Observado CIEI' },
              { value: 'CIEI_CORRECTED', label: 'Corregido CIEI' },
              { value: 'FINALIZED', label: 'Finalizado' },
            ]} />
        </Stack>
      </FilterBar></div>

      {isError ? (
        <Alert tone="error">No se pudo cargar la lista de protocolos. Verifica tu conexión e intenta nuevamente.</Alert>
      ) : (
        <ListTableCard title="Listado" columns={columns} rows={visibleProtocols} rowKey={(protocol) => protocol.id}
          loading={isPending} loadingRows={PAGE_SIZE}
          rowClass={() => 'ex-protocol-list-row'}
          bodyClassName="ex-protocol-list-table"
          onBodyClick={(event) => {
            // DataTable no expone onRowClick; el enlace conserva navegación por teclado.
            if (!(event.target instanceof Element) || event.target.closest('a, button')) return
            const link = event.target.closest('tbody tr')?.querySelector<HTMLAnchorElement>('a')
            if (link) link.click()
          }}
          empty={
            <EmptyState title={isSearching || selectedStatus
              ? 'No se encontraron protocolos con los filtros aplicados.'
              : 'Aún no hay protocolos registrados.'}>
              {!isSearching && !selectedStatus && (
                // GAP-ICON: FilePlusIcon -> sh-doc
                <Button tone="ghost" onClick={() => navigate('/protocolos/nuevo')} icon="sh-doc">
                  Registrar el primero
                </Button>
              )}
            </EmptyState>
          }
          pagination={paginationMeta && { meta: paginationMeta, onPageChange: isSearching ? setSearchPage : setPage }} />
      )}
    </Stack>
  )
}
