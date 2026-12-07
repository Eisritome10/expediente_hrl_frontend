import { Alert, Button, Grid, Skeleton, Stack } from '@hrl/core-ui'
import { StatCard } from '@/components/dashboard/StatCard'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { apiFetch } from '@/api/client'

export function CommitteeHomePage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const summary = useQuery({ queryKey: ['protocols', 'committee-summary', user?.role], queryFn: () => apiFetch<{total: number; observations: number; approvals: number}>('/protocols/committee-summary') })
  return <Stack data-slot="committee-home" className="ex-dashboard" gap={5}>
    {summary.isError && <Alert tone="error">No se pudieron cargar los indicadores del comité.</Alert>}
    <Grid as="section" data-slot="committee-summary" className="ex-dashboard__summary" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))' }} aria-label="Resumen del comité">
      <StatCard label="Protocolos del área" value={summary.isPending ? <Skeleton height="1.75rem" width="3rem" /> : summary.data?.total ?? '—'} tone="neutral" />
      <StatCard label="Observados" value={summary.isPending ? <Skeleton height="1.75rem" width="3rem" /> : summary.data?.observations ?? '—'} tone="neutral" />
      <StatCard label="Aprobados" value={summary.isPending ? <Skeleton height="1.75rem" width="3rem" /> : summary.data?.approvals ?? '—'} tone="neutral" />
    </Grid>
    <Stack direction="row" align="start" data-slot="committee-actions"><Button tone="cta" onClick={() => navigate('/comite/protocolos')}>Ver protocolos</Button></Stack>
  </Stack>
}
