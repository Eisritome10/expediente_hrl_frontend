import { Alert, AlertDescription } from '@/components/ui/alert'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { StatCard } from '@/components/dashboard/StatCard'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { apiFetch } from '@/api/client'

export function CommitteeHomePage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const summary = useQuery({ queryKey: ['protocols', 'committee-summary', user?.role], queryFn: () => apiFetch<{total: number; observations: number; approvals: number}>('/protocols/committee-summary') })
  return <div data-slot="committee-home" className="mx-auto grid w-full max-w-6xl min-w-0 gap-5 text-sm">
    {summary.isError && <Alert variant="destructive"><AlertDescription>No se pudieron cargar los indicadores del comité.</AlertDescription></Alert>}
    <section data-slot="committee-summary" className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,200px),1fr))] gap-4" aria-label="Resumen del comité">
      <StatCard label="Protocolos del área" value={summary.isPending ? <Skeleton className="h-7 w-12" /> : summary.data?.total ?? '—'} tone="neutral" />
      <StatCard label="Observados" value={summary.isPending ? <Skeleton className="h-7 w-12" /> : summary.data?.observations ?? '—'} tone="neutral" />
      <StatCard label="Aprobados" value={summary.isPending ? <Skeleton className="h-7 w-12" /> : summary.data?.approvals ?? '—'} tone="neutral" />
    </section>
    <div data-slot="committee-actions" className="flex items-start"><Button onClick={() => navigate('/comite/protocolos')}>Ver protocolos</Button></div>
  </div>
}
