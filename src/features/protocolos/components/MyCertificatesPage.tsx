import { Input, Stack } from '@hrl/core-ui'
import { useId, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { ColumnDef } from '@tanstack/react-table'
import { DataTable, DataTableRowActions } from '@/components/shared/data-table'
import { EmptyState } from '@/components/shared/EmptyState'
import { FormKitControl } from '@/components/shared/form/FormInput'
import { InfiniteList } from '@/components/shared/list/InfiniteList'
import { ListFiltersPanel } from '@/components/shared/list/ListFiltersPanel'
import { ListToolbar } from '@/components/shared/list/ListToolbar'
import { useClientBatches } from '@/hooks/useClientBatches'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useIsDesktop } from '@/hooks/useIsDesktop'
import { useResetScrollOnChange } from '@/hooks/useResetScrollOnChange'
import { useSlashFocus } from '@/hooks/useSlashFocus'
import { useDownloadMyCertificate } from '@/features/protocolos/hooks/useDownloadMyCertificate'
import { useMyProtocolsList } from '@/features/protocolos/hooks/useProtocols'
import { CertificateValidity, MyCertificateCard, MyCertificateCardSkeleton } from '@/features/protocolos/components/MyProtocolCard'
import { CERTIFICATE_EXPIRY_WARNING_DAYS, getCertificateValidity } from '@/lib/certificate-validity'
import { ApiError } from '@/types/common'
import type { MyProtocolSummary } from '@/types/entities'

const FETCH_ALL_LIMIT = 100

type ValidityFilter = '' | 'valid' | 'expiring' | 'expired'

const VALIDITY_LABELS: Record<Exclude<ValidityFilter, ''>, string> = {
  valid: 'Vigente',
  expiring: 'Por vencer',
  expired: 'Vencida',
}

function normalize(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

function matchesSearch(protocol: MyProtocolSummary, term: string) {
  const query = normalize(term)
  if (!query) return true
  return (
    normalize(protocol.expedientNumber).includes(query) ||
    normalize(protocol.title).includes(query)
  )
}

function matchesValidity(protocol: MyProtocolSummary, filter: ValidityFilter) {
  if (!filter) return true
  if (!protocol.ethicsCertificate) return false
  const { expired, daysRemaining } = getCertificateValidity(protocol.ethicsCertificate)
  if (filter === 'expired') return expired
  if (filter === 'expiring') return !expired && daysRemaining <= CERTIFICATE_EXPIRY_WARNING_DAYS
  return !expired && daysRemaining > CERTIFICATE_EXPIRY_WARNING_DAYS
}

export function MyCertificatesPage() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const filterId = useId()
  const searchRef = useRef<HTMLInputElement>(null)
  useSlashFocus(searchRef)
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(8)
  const [searchInput, setSearchInput] = useState('')
  const [validityFilter, setValidityFilter] = useState<ValidityFilter>('')
  const download = useDownloadMyCertificate()
  const { data, isPending, isError, error } = useMyProtocolsList({ page: 1, limit: FETCH_ALL_LIMIT })

  const searchTerm = useDebouncedValue(searchInput, 300)
  const isSearching = searchTerm.trim().length > 0
  const isFiltering = isSearching || Boolean(validityFilter)

  const filtered = useMemo(
    () =>
      data?.data.filter(
        (protocol) =>
          protocol.status === 'FINALIZED' &&
          matchesSearch(protocol, searchTerm) &&
          matchesValidity(protocol, validityFilter),
      ) ?? [],
    [data, searchTerm, validityFilter],
  )

  const resetKey = JSON.stringify({ searchTerm, validityFilter })
  const visible = filtered.slice((page - 1) * limit, page * limit)
  const meta = { page, limit, total: filtered.length }
  const isNotLinked = error instanceof ApiError && error.body?.code === 'RESEARCHER_ACCOUNT_NOT_LINKED'
  // La lista se trae completa, así que en móvil basta con revelar lotes con scroll infinito.
  const mobileList = useClientBatches(filtered, resetKey, {
    isPending, isError, hasData: Boolean(data),
  })
  useResetScrollOnChange(resetKey)

  const resetPage = () => setPage(1)
  const activeFilterCount = validityFilter ? 1 : 0
  const chips = validityFilter ? [{ key: 'validity' as const, label: VALIDITY_LABELS[validityFilter] }] : []
  const onRemoveChip = () => {
    setValidityFilter('')
    resetPage()
  }

  const columns: ColumnDef<MyProtocolSummary>[] = [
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
      cell: ({ row: { original: protocol } }) => (
        <div className="ex-protocolo-title-wrap">
          <span data-slot="protocol-title" className="ex-protocolo-title-truncated">{protocol.title}</span>
        </div>
      ),
    },
    {
      id: 'validity',
      meta: { label: 'Vigencia', width: '1%', className: 'ex-protocolo-col--compact' },
      cell: ({ row: { original: protocol } }) => <CertificateValidity protocol={protocol} />,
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
      id: 'actions',
      header: 'Acciones',
      meta: { label: 'Acciones', align: 'right', width: '1%', className: 'ex-protocolo-col--compact' },
      cell: ({ row: { original: protocol } }) => (
        <DataTableRowActions
          label={`Acciones de ${protocol.expedientNumber}`}
          actions={[
            { label: 'Descargar constancia', icon: 'sh-export', onSelect: () => download(protocol) },
            { label: 'Ver protocolo', icon: 'sh-eye', onSelect: () => navigate(`/mis-protocolos/${protocol.id}`) },
          ]}
        />
      ),
    },
  ]

  const empty = isFiltering ? (
    <EmptyState
      data-slot="protocol-empty"
      title="Ninguna constancia coincide"
      description="Prueba con otro término de búsqueda o quita el filtro de vigencia."
    />
  ) : (
    <EmptyState
      data-slot="protocol-empty"
      title="Aún no tienes constancias."
      description="Aparecerán cuando un protocolo tuyo sea finalizado."
    />
  )

  const filterControl = (iconOnly: boolean) => (
    <ListFiltersPanel
      value={validityFilter}
      clearedValue={'' as ValidityFilter}
      activeCount={activeFilterCount}
      iconOnly={iconOnly}
      onApply={(next) => { setValidityFilter(next); resetPage() }}
      ariaLabel="Filtros de mis constancias"
      description="Filtra las constancias por vigencia."
    >
      {(draft, setDraft) => (
        <Stack gap={4} data-slot="my-certificate-filter-fields" className="ex-protocolo-filter-fields">
          <FormKitControl controlRef={() => {}} attributes={{ id: `${filterId}-validity` }}>
            <Input
              kind="select"
              label="Vigencia"
              value={draft || 'all'}
              onChange={(event) => {
                const selected = event.target.value
                setDraft(selected === 'all' ? '' : (selected as ValidityFilter))
              }}
              options={[
                { value: 'all', label: 'Todas' },
                { value: 'valid', label: 'Vigente' },
                { value: 'expiring', label: 'Por vencer' },
                { value: 'expired', label: 'Vencida' },
              ]}
            />
          </FormKitControl>
        </Stack>
      )}
    </ListFiltersPanel>
  )

  const desktopToolbar = (
    <ListToolbar
      searchRef={searchRef}
      search={searchInput}
      onSearchChange={(value) => { setSearchInput(value); resetPage() }}
      searchLabel="Buscar constancia"
      placeholder="Expediente o título"
      filters={filterControl(false)}
      chips={chips}
      onRemoveChip={onRemoveChip}
    />
  )

  return (
    <Stack gap={4} data-slot="my-certificates" className="ex-protocolo-content">
      {isNotLinked ? (
        <EmptyState data-slot="protocol-empty" title="Tu cuenta aún no está vinculada a un investigador"
          description="Comunícate con la oficina de investigación para que vinculen tu cuenta a tu registro de investigador (persona)." />
      ) : (
        <>
          {!isDesktop && (
            <ListToolbar
              variant="panel"
              searchRef={searchRef}
              search={searchInput}
              onSearchChange={(value) => { setSearchInput(value); resetPage() }}
              searchLabel="Buscar constancia"
              placeholder="Expediente o título"
              count={{ total: filtered.length, singular: 'constancia', plural: 'constancias' }}
              filters={filterControl(true)}
              onClearAll={() => { setSearchInput(''); setValidityFilter(''); resetPage() }}
              hasActiveFilters={isFiltering}
              chips={chips}
              onRemoveChip={onRemoveChip}
            />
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
                error={isError ? 'No se pudo cargar tu lista de constancias. Verifica tu conexión e intenta nuevamente.' : undefined}
                onRowClick={(protocol) => navigate(`/mis-protocolos/${protocol.id}`)}
                empty={empty}
                enableColumnVisibility
                toolbar={desktopToolbar}
                pagination={meta.total > 0 ? {
                  meta,
                  onPageChange: setPage,
                  onPerPageChange: (nextLimit) => { setLimit(nextLimit); setPage(1) },
                  pageSizes: [8, 15, 25, 50],
                } : undefined}
              />
            </div>
          ) : (
            <div className="ex-protocolo-mobile-list">
              <InfiniteList list={mobileList}
                renderItem={(protocol) => <MyCertificateCard protocol={protocol} onDownload={download} />}
                renderSkeleton={() => <MyCertificateCardSkeleton />} noun="constancias"
                loadingLabel="Cargando constancias…"
                errorMessage="No se pudo cargar tu lista de constancias. Verifica tu conexión e intenta nuevamente."
                nextErrorMessage="No se pudieron cargar más constancias."
                empty={empty} />
            </div>
          )}
        </>
      )}
    </Stack>
  )
}
