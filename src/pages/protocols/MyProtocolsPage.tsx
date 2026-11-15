import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert, DataTable, EmptyState, FilterBar, Icon, Input, Stack, type Column } from '@hrl/core-ui'
import { ListPagination } from '@/components/shared/ListPagination'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useMyProtocolsList } from '@/hooks/useProtocols'
import { useSlashFocus } from '@/hooks/useSlashFocus'
import { RESEARCHER_STATUSES, RESEARCHER_STATUS_CONFIG, RESEARCHER_STATUS_HINT } from '@/pages/protocols/protocol-status'
import { ProtocolStatusBadge } from '@/pages/protocols/ProtocolStatusBadge'
import { ApiError } from '@/types/common'
import type { ProtocolStatus, ProtocolSummary } from '@/types/entities'

const PAGE_SIZE = 8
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

function formatDate(isoDate: string) {
  return new Date(isoDate).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })
}

export function MyProtocolsPage() {
  const searchRef = useRef<HTMLInputElement>(null)
  useSlashFocus(searchRef)
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [status, setStatus] = useState<ProtocolStatus | ''>('')

  const searchTerm = useDebouncedValue(searchInput, 300)
  const isFiltering = searchTerm.trim().length > 0 || status !== ''

  // El endpoint solo pagina; para buscar o filtrar se trae el conjunto completo y se filtra aquí.
  const { data, isPending, isError, error } = useMyProtocolsList({
    page: isFiltering ? 1 : page,
    limit: isFiltering ? FETCH_ALL_LIMIT : PAGE_SIZE,
  })

  const filtered = useMemo(
    () =>
      isFiltering && data
        ? data.data.filter((protocol) => (!status || protocol.status === status) && matchesSearch(protocol, searchTerm))
        : null,
    [isFiltering, data, status, searchTerm],
  )

  const visible = isFiltering ? (filtered ?? []).slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE) : (data?.data ?? [])
  const meta = isFiltering ? { page, limit: PAGE_SIZE, total: filtered?.length ?? 0 } : data?.meta

  const resetPage = () => setPage(1)
  const isNotLinked = error instanceof ApiError && error.body?.errorCode === 'RESEARCHER_ACCOUNT_NOT_LINKED'

  const columns: Column<ProtocolSummary>[] = [
    {
      key: 'expedientNumber', label: 'Expediente',
      render: (protocol) => (
        <Link className="ex-protocol-list-link" to={`/mis-protocolos/${protocol.id}`}
          aria-label={`Ver protocolo ${protocol.expedientNumber}`}
          onKeyDown={(event) => {
            if (event.key === ' ') { event.preventDefault(); event.currentTarget.click() }
          }}>
          {protocol.expedientNumber}
        </Link>
      ),
    },
    {
      key: 'title', label: 'Título',
      // hrl-nativo: título de dominio limitado a dos líneas en la celda del kit.
      render: (protocol) => <span className="ex-protocol-list-title ex-protocol-list-title-wrap">{protocol.title}</span>,
    },
    {
      key: 'status', label: 'Estado',
      render: (protocol) => (
        <Stack align="start" gap={1}>
          <ProtocolStatusBadge status={protocol.status} audience="researcher" />
          {/* hrl-nativo: explicación de estado propia del dominio. */}
          <span className="ex-protocol-list-hint">{RESEARCHER_STATUS_HINT[protocol.status]}</span>
        </Stack>
      ),
    },
    {
      key: 'principalInvestigator', label: 'Investigador principal',
      render: (protocol) => `${protocol.principalInvestigator.firstName} ${protocol.principalInvestigator.lastName}`,
    },
    { key: 'receptionDate', label: 'Recepción', render: (protocol) => formatDate(protocol.receptionDate) },
  ]

  return (
    <Stack gap={5}>
      {isNotLinked ? (
        // GAP-ICON: LinkBreakIcon -> sh-close
        <EmptyState icon="sh-close" title="Tu cuenta aún no está vinculada a un investigador"
          body="Comunícate con la oficina de investigación para que vinculen tu cuenta a tu registro de investigador (persona)." />
      ) : isError ? (
        <Alert tone="error">No se pudo cargar tu lista de protocolos. Verifica tu conexión e intenta nuevamente.</Alert>
      ) : (
        <>
          <FilterBar columns={2}>
            {/* hrl-nativo: puente de ref para conservar el atajo /; Input del kit no expone ref. */}
            <div ref={(element) => { searchRef.current = element?.querySelector('input') ?? null }}>
              <Input label="Buscar protocolo" labelHidden searchIcon value={searchInput}
                onChange={(event) => { setSearchInput(event.target.value); resetPage() }}
                placeholder="Buscar por expediente, título o investigador" />
            </div>
            <Stack direction="row" align="center" gap={2}>
              {/* GAP-ICON: FunnelIcon -> sh-search */}
              <Icon name="sh-search" size={16} />
              <Input label="Filtrar por estado" labelHidden kind="select" value={status}
                onChange={(event) => { setStatus(event.target.value as ProtocolStatus | ''); resetPage() }}
                options={[
                  { value: '', label: 'Todos los estados' },
                  ...RESEARCHER_STATUSES.map((value) => ({ value, label: RESEARCHER_STATUS_CONFIG[value].label })),
                ]} />
            </Stack>
          </FilterBar>

          <Stack className="ex-protocol-list-table" onClick={(event) => {
            // DataTable no expone onRowClick; el enlace conserva navegación por teclado.
            if (!(event.target instanceof Element) || event.target.closest('a, button')) return
            const link = event.target.closest('tbody tr')?.querySelector<HTMLAnchorElement>('a')
            if (link) link.click()
          }}>
            <DataTable columns={columns} rows={visible} rowKey={(protocol) => protocol.id}
              loading={isPending} loadingRows={PAGE_SIZE} rowClass={() => 'ex-protocol-list-row'}
              empty={isFiltering ? (
                <EmptyState icon="sh-doc" title="Ningún protocolo coincide"
                  body="Prueba con otro término de búsqueda o quita el filtro de estado." />
              ) : (
                <EmptyState icon="sh-doc" title="Aún no participas en ningún protocolo"
                  body="Cuando la oficina de investigación te registre como parte de un protocolo, aparecerá en esta lista con su estado." />
              )} />
          </Stack>
          {meta && meta.total > 0 && <ListPagination meta={meta} onPageChange={setPage} />}
        </>
      )}
    </Stack>
  )
}
