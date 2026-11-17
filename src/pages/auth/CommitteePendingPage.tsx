import { Alert, EmptyState, Grid, Skeleton, Stack, StatCard, type Column } from '@hrl/core-ui'
import { Link } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { useProtocolsList } from '@/hooks/useProtocols'
import { ProtocolStatusBadge } from '@/pages/protocols/ProtocolStatusBadge'
import { ListTableCard } from '@/components/shared/ListTableCard'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '@/api/client'
import type { ProtocolSummary } from '@/types/entities'

const PAGE_SIZE = 6

export function CommitteePendingPage() {
  const { user } = useAuth()
  const [page, setPage] = useState(1)
  const { data, isPending, isError } = useProtocolsList({ page, limit: PAGE_SIZE })
  const summary = useQuery({ queryKey: ['protocols', 'committee-summary', user?.role], queryFn: () => apiFetch<{total: number; observations: number; approvals: number}>('/protocols/committee-summary') })
  const columns: Column<ProtocolSummary>[] = [
    { key: 'expedientNumber', label: 'Expediente', render: (protocol) => <Link className="ex-protocol-list-link" to={`/comite/${protocol.id}`}>{protocol.expedientNumber}</Link> },
    { key: 'title', label: 'Título', render: (protocol) => <span className="ex-protocol-list-title ex-protocol-list-title-wrap">{protocol.title}</span> },
    { key: 'status', label: 'Estado', render: (protocol) => <ProtocolStatusBadge status={protocol.status} /> },
    { key: 'principalInvestigator', label: 'Investigador principal', render: (protocol) => `${protocol.principalInvestigator.firstName} ${protocol.principalInvestigator.lastName}` },
    { key: 'receptionDate', label: 'Recepción', render: (protocol) => protocol.receptionDate.slice(0, 10) },
  ]
  return <Stack gap={5}>
    <p className="ex-dashboard-description">Seguimiento de los protocolos asignados al comité.</p>
    {summary.isError && <Alert tone="error">No se pudieron cargar los indicadores del comité.</Alert>}
    <Grid min={200} gap={4} as="section" aria-label="Resumen del comité">
      <StatCard label="Protocolos del área" value={summary.isPending ? <Skeleton width="48px" /> : summary.data?.total ?? '—'} severity="neutral" />
      <StatCard label="Observados" value={summary.isPending ? <Skeleton width="48px" /> : summary.data?.observations ?? '—'} severity="neutral" />
      <StatCard label="Aprobados" value={summary.isPending ? <Skeleton width="48px" /> : summary.data?.approvals ?? '—'} severity="neutral" />
    </Grid>
    {isError ? <Alert tone="error">No se pudieron cargar los protocolos del comité.</Alert> :
      <ListTableCard title="Protocolos" columns={columns} rows={data?.data ?? []} rowKey={(protocol) => protocol.id}
        loading={isPending} loadingRows={PAGE_SIZE} rowClass={() => 'ex-protocol-list-row'} bodyClassName="ex-protocol-list-table"
        empty={<EmptyState title="No hay protocolos en esta área." body="Los protocolos asignados al comité aparecerán aquí." />}
        onBodyClick={(event) => {
          if (!(event.target instanceof Element) || event.target.closest('a, button')) return
          event.target.closest('tbody tr')?.querySelector<HTMLAnchorElement>('a')?.click()
        }}
        pagination={data?.meta ? { meta: data.meta, onPageChange: setPage } : undefined} />}
  </Stack>
}

