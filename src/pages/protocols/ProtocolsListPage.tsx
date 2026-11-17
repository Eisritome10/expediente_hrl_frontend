import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Alert, Button, EmptyState, FilterBar, Icon, Input, Stack, type Column } from '@hrl/core-ui'
import { ListTableCard } from '@/components/shared/ListTableCard'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useProtocolsList } from '@/hooks/useProtocols'
import { useSlashFocus } from '@/hooks/useSlashFocus'
import { matchesProtocolSearch } from '@/pages/protocols/protocol-search'
import { ProtocolStatusBadge } from '@/pages/protocols/ProtocolStatusBadge'
import type { ProtocolStatus, ProtocolSummary } from '@/types/entities'

const PAGE_SIZE = 6
const SEARCH_FETCH_LIMIT = 100

export function ProtocolsListPage() {
  const searchRef = useRef<HTMLInputElement>(null)
  useSlashFocus(searchRef)
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [searchPage, setSearchPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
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
  })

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

  const columns: Column<ProtocolSummary>[] = [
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
    {
      key: 'principalInvestigator', label: 'Investigador principal',
      render: (protocol) => `${protocol.principalInvestigator.firstName} ${protocol.principalInvestigator.lastName}`,
    },
    { key: 'receptionDate', label: 'Fecha de recepción', render: (protocol) => protocol.receptionDate.slice(0, 10) },
  ]

  return (
    <Stack gap={5}>
      <div className="ex-protocol-filters"><FilterBar columns={3} actions={
        // GAP-ICON: FilePlusIcon -> sh-doc
        <Button onClick={() => navigate('/protocolos/nuevo')} icon="sh-doc">Nuevo protocolo</Button>
      }>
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
