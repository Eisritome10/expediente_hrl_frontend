import { Alert, Badge, EmptyState, Input, Stack, type Column } from '@hrl/core-ui'
import { Link } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { useProtocolsList } from '@/hooks/useProtocols'
import { ProtocolStatusBadge } from '@/pages/protocols/ProtocolStatusBadge'
import { ProtocolCommitteeBadge } from '@/pages/protocols/ProtocolCommitteeBadge'
import { ListTableCard } from '@/components/shared/ListTableCard'
import { useState } from 'react'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import type { Protocol } from '@/types/entities'

const PAGE_SIZE = 6

export function CommitteePendingPage() {
  const { user } = useAuth()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const searchTerm = useDebouncedValue(search, 300)
  const { data, isPending, isError } = useProtocolsList({ page, limit: PAGE_SIZE, search: searchTerm.trim() || undefined })
  const columns: Column<Protocol>[] = [
    { key: 'expedientNumber', label: 'Expediente', render: (protocol) => <Link className="ex-protocol-list-link" to={`/comite/${protocol.id}`}>{protocol.expedientNumber}</Link> },
    { key: 'title', label: 'Título', render: (protocol) => <span className="ex-protocol-list-title ex-protocol-list-title-wrap">{protocol.title}</span> },
    { key: 'status', label: 'Estado', render: (protocol) => user?.role === 'CIEI' && protocol.status !== 'FINALIZED' && (!protocol.riskLevel || !protocol.reviewType) ? <Badge tone="warn" label="Falta evaluación ética" /> : <ProtocolStatusBadge status={protocol.status} /> },
    { key: 'currentCommittee', label: 'Comité', render: (protocol) => <ProtocolCommitteeBadge currentCommittee={protocol.currentCommittee} /> },
    { key: 'principalInvestigator', label: 'Investigador principal', render: (protocol) => `${protocol.principalInvestigator.firstName} ${protocol.principalInvestigator.lastName}` },
    { key: 'receptionDate', label: 'Recepción', render: (protocol) => protocol.receptionDate.slice(0, 10) },
  ]
  return <Stack gap={5}>
    <Input label="Buscar protocolo" searchIcon value={search}
      onChange={(event) => { setSearch(event.target.value.slice(0, 150)); setPage(1) }}
      placeholder="Buscar por expediente, título o investigador principal" />
    {isError ? <Alert tone="error">No se pudieron cargar los protocolos del comité.</Alert> :
      <ListTableCard title="Protocolos" columns={columns} rows={data?.data ?? []} rowKey={(protocol) => protocol.id}
        loading={isPending} loadingRows={PAGE_SIZE} rowClass={() => 'ex-protocol-list-row'} bodyClassName="ex-protocol-list-table"
        empty={<EmptyState title={searchTerm.trim() ? 'No se encontraron protocolos.' : 'No hay protocolos en esta área.'} body={searchTerm.trim() ? 'Prueba con otros términos de búsqueda.' : 'Los protocolos asignados al comité aparecerán aquí.'} />}
        onBodyClick={(event) => {
          if (!(event.target instanceof Element) || event.target.closest('a, button')) return
          event.target.closest('tbody tr')?.querySelector<HTMLAnchorElement>('a')?.click()
        }}
        pagination={data?.meta ? { meta: data.meta, onPageChange: setPage } : undefined} />}
  </Stack>
}
