import { Alert, Button, Icon, Switch, Tabs, Stack, Grid } from '@hrl/core-ui'
import { formatDateOnly } from '@/lib/date-format'
import { useCallback, useId, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import type { ColumnDef } from '@tanstack/react-table'
import { useDashboardReport } from '@/hooks/useDashboardStats'
import { useDownloadTask } from '@/hooks/useDownloadTask'
import { useListSearch } from '@/hooks/useListSearch'
import { useIsDesktop } from '@/hooks/useIsDesktop'
import { usePagedList } from '@/hooks/usePagedList'
import { listProtocols } from '@/api/protocols'
import { DataTable, DataTableRowActions } from '@/components/shared/data-table'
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
import { NewEntityButton } from '@/components/shared/list/NewEntityButton'
import { InfiniteList } from '@/components/shared/list/InfiniteList'
import { ProtocolListFiltersPanel } from '@/features/protocolos/components/ProtocolListFiltersPanel'
import { matchesCommittee } from '@/features/protocolos/components/protocol-filters'
import { activeFilterChips, removeProtocolFilter, DEFAULT_PROTOCOL_LIST_FILTERS, resolveReceptionRange } from '@/features/protocolos/components/protocol-list-filters'
import { matchesReportSearch } from '@/features/protocolos/components/protocol-search'
import { buildProtocolListQuery, canIncludeReviewed } from './protocol-list-query.ts'
import { downloadDashboardReport } from '@/utils/dashboardReport'
import type { Protocol, ProtocolStatus } from '@/types/entities'

function createProtocolColumns(options: {
  onView(protocol: Protocol): void
  onEdit?: (protocol: Protocol) => void
}): ColumnDef<Protocol>[] {
  return [
    {
      accessorKey: 'expedientNumber',
      enableHiding: false,
      meta: { label: 'Expediente', width: '1%', className: 'ex-protocolo-col--compact' },
      cell: ({ row: { original: protocol } }) => (
        <Link data-slot="protocol-expedient-link" className="ex-protocolo-link" to={`/protocolos/${protocol.id}`}>
          {protocol.expedientNumber}
        </Link>
      ),
    },
    {
      accessorKey: 'title',
      enableHiding: false,
      meta: { label: 'Título', className: 'ex-protocolo-col--title' },
      cell: ({ row: { original: protocol }, table }) => {
        const modalityHidden = table.getColumn('modality')?.getIsVisible() === false
        const institutionHidden = table.getColumn('institution')?.getIsVisible() === false
        const metaParts = [
          modalityHidden ? protocol.modality?.name : null,
          institutionHidden ? (protocol.institution?.name ?? 'Institucional (HRL)') : null,
        ].filter(Boolean)
        return (
          <div className="ex-protocolo-title-wrap">
            <span data-slot="protocol-title" className="ex-protocolo-title-truncated">{protocol.title}</span>
            {metaParts.length > 0 && (
              <span className="ex-protocolo-title-meta">{metaParts.join(' · ')}</span>
            )}
          </div>
        )
      },
    },
    {
      accessorKey: 'stage',
      meta: { label: 'Estado', width: '1%', className: 'ex-protocolo-col--compact' },
      cell: ({ row }) => <ProtocolStatusBadge stage={row.original.stage} />,
    },
    {
      accessorKey: 'currentCommittee',
      meta: { label: 'Comité', width: '1%', className: 'ex-protocolo-col--compact' },
      cell: ({ row }) => <ProtocolCommitteeBadge currentCommittee={row.original.currentCommittee} />,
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
      id: 'institution',
      meta: { label: 'Institución' },
      cell: ({ row: { original: protocol } }) => (
        <span className="ex-protocolo-cell-clamp">
          {protocol.institution?.name ?? 'Institucional (HRL)'}
        </span>
      ),
    },
    {
      id: 'modality',
      meta: { label: 'Modalidad', className: 'ex-protocolo-col--compact' },
      cell: ({ row: { original: protocol } }) => protocol.modality?.name ?? '—',
    },
    {
      id: 'researchLine',
      meta: { label: 'Línea HRL' },
      cell: ({ row: { original: protocol } }) => (
        <span className="ex-protocolo-cell-clamp">
          {protocol.hrlResearchLine?.name ?? '—'}
        </span>
      ),
    },
    {
      accessorKey: 'receptionDate',
      meta: { label: 'Recepción', width: '1%', className: 'ex-protocolo-col--compact' },
      cell: ({ row }) => formatDateOnly(row.original.receptionDate),
    },
    {
      id: 'actions',
      meta: { label: 'Acciones', align: 'right', width: '1%', className: 'ex-protocolo-col--compact' },
      cell: ({ row: { original: protocol } }) => (
        <DataTableRowActions
          label={`Acciones de ${protocol.expedientNumber}`}
          actions={[
            { label: 'Ver detalle', icon: 'sh-eye', onSelect: () => options.onView(protocol) },
            ...(options.onEdit ? [{ label: 'Editar protocolo', icon: 'sh-pencil' as const, onSelect: () => options.onEdit?.(protocol) }] : []),
          ]}
        />
      ),
    },
  ]
}

function NewProtocolButton() {
  const navigate = useNavigate()
  return <NewEntityButton shortLabel="Nuevo" label="Nuevo protocolo" onClick={() => navigate('/protocolos/nuevo')} />
}

export function ProtocolsListPage() {
  const { user } = useAuth()
  const tabsId = useId()
  const [params, setParams] = useSearchParams()
  const isDesktop = useIsDesktop()
  const canManageDrafts = [user?.role, ...(user?.roles ?? [])].some((role) => role === 'SUPERADMIN' || role === 'ADMIN')
  const drafts = useProtocolDrafts(canManageDrafts ? user?.id : undefined)
  const view = canManageDrafts && params.get('vista') === 'borradores' ? 'borradores' : 'registrados'
  const draftCount = drafts.result.drafts.length + drafts.result.invalid.length
  return <Stack gap={4} className="ex-protocolo-content">
    <div className="ex-protocolo-subheader">
      {canManageDrafts ? <div className="ex-protocolo-tabs" ref={(element) => {
        const list = element?.querySelector('.hrl-tabs')
        if (!list) return
        list.setAttribute('role', 'tablist')
        list.setAttribute('aria-label', 'Vista de protocolos')
        const buttons = Array.from(list.querySelectorAll<HTMLButtonElement>('button'))
        buttons.forEach((button, index) => {
          const key = index === 0 ? 'registrados' : 'borradores'
          button.setAttribute('role', 'tab')
          button.setAttribute('aria-selected', String(key === view))
          button.setAttribute('aria-controls', `${tabsId}-panel-${key}`)
          button.id = `${tabsId}-tab-${key}`
          button.tabIndex = key === view ? 0 : -1
          button.onkeydown = (event) => {
            const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1
              : event.key === 'ArrowRight' ? (index + 1) % buttons.length
              : event.key === 'ArrowLeft' ? (index + buttons.length - 1) % buttons.length : null
            if (next === null) return
            event.preventDefault()
            buttons[next].click()
            buttons[next].focus()
          }
        })
      }}>
        <Tabs active={view} tabs={[
          { key: 'registrados', label: 'Registrados' },
          {
            key: 'borradores',
            label: (
              <span className="ex-protocolo-tab-label">
                Borradores
                <span data-slot="protocol-draft-count" className="ex-protocolo-tab-count">{draftCount}</span>
              </span>
            ),
          },
        ]} onChange={(next) => {
          const query = new URLSearchParams(params)
          if (next === 'borradores') query.set('vista', next)
          else query.delete('vista')
          setParams(query)
          window.scrollTo({ top: 0 })
        }} />
      </div> : <span />}
      {isDesktop && <NewProtocolButton />}
    </div>
    {view === 'registrados' && <div id={`${tabsId}-panel-registrados`} role={canManageDrafts ? 'tabpanel' : undefined} tabIndex={canManageDrafts ? 0 : undefined} aria-labelledby={canManageDrafts ? `${tabsId}-tab-registrados` : undefined}><ProtocolsListContent /></div>}
    {view === 'borradores' && canManageDrafts && user && <Grid columns={1} gap={5} id={`${tabsId}-panel-borradores`} role="tabpanel" tabIndex={0} aria-labelledby={`${tabsId}-tab-borradores`}>
      <ProtocolDraftsView key={user.id} userId={user.id} {...drafts} />
    </Grid>}
    {!isDesktop && (
      <div className="ex-protocolo-fab-bar" data-slot="protocol-mobile-cta">
        <NewProtocolButton />
      </div>
    )}
  </Stack>
}

function ProtocolsListContent() {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const roles = [user?.role, ...(user?.roles ?? [])]
  const canEditProtocols = roles.some((role) => role === 'SUPERADMIN' || role === 'ADMIN')
  const showReviewedSwitch = canIncludeReviewed(roles)
  const includeReviewed = showReviewedSwitch && params.get('revisados') === '1'
  const isDesktop = useIsDesktop()
  const searchRef = useRef<HTMLInputElement>(null)
  useSlashFocus(searchRef)
  const navigate = useNavigate()
  const columns = useMemo(
    () =>
      createProtocolColumns({
        onView: (protocol) => navigate(`/protocolos/${protocol.id}`),
        onEdit: canEditProtocols ? (protocol) => navigate(`/protocolos/${protocol.id}/editar`) : undefined,
      }),
    [navigate, canEditProtocols],
  )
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

  const empty = <Stack align="start" gap={3} data-slot="protocol-list-empty" className="ex-protocolo-empty-actions">
    <p data-slot="protocol-list-empty-message" className="ex-protocolo-paragraph">{hasCriteria
      ? 'No se encontraron protocolos con los filtros aplicados.'
      : 'Aún no hay protocolos registrados.'}</p>
    {!hasCriteria && <Button type="button" className="ex-protocolo-button" tone="plain" onClick={() => navigate('/protocolos/nuevo')}>Registrar el primero</Button>}
  </Stack>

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

  const exportAction = (
    <Stack align="start" gap={1} data-slot="protocol-report-action" className="ex-protocolo-report-action">
      <Button type="button" className="ex-protocolo-button" tone="ghost" aria-label="Exportar Excel" title="Exporta los resultados filtrados actuales" aria-describedby={reportHintId} onClick={handleDownload}
        disabled={report.isFetching || report.isError || !report.data}>
        <Icon name="sh-export" /><span className="ex-protocolo-mobile-label">Excel</span><span className="ex-protocolo-desktop-label">Exportar Excel</span>
      </Button>
      <p id={reportHintId} data-slot="protocol-report-hint" className="ex-protocolo-sr-only">Exporta los resultados filtrados actuales</p>
    </Stack>
  )

  const filterControl = <ProtocolListFiltersPanel value={filters} activeCount={activeFilterChips(filters).length} onApply={setFilters} />

  const desktopToolbar = (
    <ListToolbar searchRef={searchRef} search={searchInput} onSearchChange={setSearchInput}
      searchLabel="Buscar protocolo" placeholder="Expediente, título o investigador"
      filters={filterControl}
      chips={activeFilterChips(filters)} onRemoveChip={(key) => setFilters(removeProtocolFilter(filters, key))} />
  )

  const mobileCountLabel = total !== undefined
    ? `${total.toLocaleString('es-PE')} ${total === 1 ? 'protocolo' : 'protocolos'}`
    : 'Protocolos'

  const mobileControls = (
    <div className="ex-protocolo-mobile-panel">
      <ListToolbar searchRef={searchRef} search={searchInput} onSearchChange={setSearchInput}
        searchLabel="Buscar protocolo" placeholder="Expediente, título o investigador"
        filters={
          <div className="ex-protocolo-mobile-actions">
            <span className="ex-protocolo-mobile-count">{mobileCountLabel}</span>
            <div className="ex-protocolo-mobile-buttons">
              {filterControl}
              {exportAction}
            </div>
          </div>
        }
        chips={activeFilterChips(filters)} onRemoveChip={(key) => setFilters(removeProtocolFilter(filters, key))} />
    </div>
  )

  return (
    <Stack gap={4} data-slot="protocol-list-content" className="ex-protocolo-content">
      {!isDesktop && mobileControls}
      {showReviewedSwitch && <Switch label="Incluir ya revisados por mí" description="" className="ex-protocolo-reviewed" checked={includeReviewed} onChange={(checked) => {
          setParams((current) => {
            const query = new URLSearchParams(current)
            if (checked) query.set('revisados', '1')
            else query.delete('revisados')
            return query
          })
        }} />}
      {(downloadError || report.isError) && <Alert tone="error">{downloadError || 'No se pudo cargar el periodo de protocolos.'}</Alert>}

      {isDesktop ? paged.isError ? (
        <Alert tone="error">No se pudo cargar la lista de protocolos. Verifica tu conexión e intenta nuevamente.</Alert>
      ) : (
        <div className="ex-protocolo-table">
          <DataTable title="Protocolos" hideHeaderTitle columns={columns} data={paged.items} getRowId={(protocol) => protocol.id}
            loading={paged.isPending} loadingRows={8} empty={empty}
            enableColumnVisibility
            initialColumnVisibility={{ institution: false, modality: false, researchLine: false }}
            toolbar={desktopToolbar}
            headerActions={exportAction}
            onRowClick={(protocol) => navigate(`/protocolos/${protocol.id}`)}
            pagination={paged.meta && {
              meta: paged.meta,
              onPageChange: paged.setPage,
              onPerPageChange: paged.setLimit,
              pageSizes: [8, 15, 25, 50],
            }} />
        </div>
      ) : (
        <div className="ex-protocolo-mobile-list">
          <p className="ex-protocolo-tablet-count">{mobileCountLabel}</p>
          <InfiniteList list={{
            items: protocols, total, isPending, isError, hasData: Boolean(data), hasNextPage,
            isFetching, isFetchingNextPage, isFetchNextPageError, loadedPages: data?.pages.length ?? 0, loadMore,
          }} renderItem={(protocol) => <ProtocolCard protocol={protocol} />}
            renderSkeleton={() => <ProtocolCardSkeleton />} noun="protocolos" loadingLabel="Cargando protocolos…"
            errorMessage="No se pudo cargar la lista de protocolos. Verifica tu conexión e intenta nuevamente."
            nextErrorMessage="No se pudieron cargar más protocolos."
            empty={empty} />
        </div>
      )}
    </Stack>
  )
}
