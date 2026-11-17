import { Alert, Grid, Skeleton, Stack, StatCard, Button } from '@hrl/core-ui'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { apiFetch } from '@/api/client'

export function CommitteeHomePage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const summary = useQuery({ queryKey: ['protocols', 'committee-summary', user?.role], queryFn: () => apiFetch<{total: number; observations: number; approvals: number}>('/protocols/committee-summary') })
  return <Stack gap={5}>
    <p className="ex-dashboard-description">Resumen de los protocolos del comité.</p>
    {summary.isError && <Alert tone="error">No se pudieron cargar los indicadores del comité.</Alert>}
    <Grid min={200} gap={4} as="section" aria-label="Resumen del comité">
      <StatCard label="Protocolos del área" value={summary.isPending ? <Skeleton width="48px" /> : summary.data?.total ?? '—'} severity="neutral" />
      <StatCard label="Observados" value={summary.isPending ? <Skeleton width="48px" /> : summary.data?.observations ?? '—'} severity="neutral" />
      <StatCard label="Aprobados" value={summary.isPending ? <Skeleton width="48px" /> : summary.data?.approvals ?? '—'} severity="neutral" />
    </Grid>
    <Stack align="start"><Button onClick={() => navigate('/comite/protocolos')} icon="sh-doc">Ver protocolos</Button></Stack>
  </Stack>
}
