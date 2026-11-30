import { lazy, Suspense, useState } from 'react'
import { FlaskConical, Users } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { StatCard } from '@/components/dashboard/StatCard'
import { PageActions } from '@/components/shared/page-header'
import {
  useResearcherStats,
  useInstitutionStats,
  useDashboardReport,
} from '@/hooks/useDashboardStats'
import { INSTITUTION_TYPES, INSTITUTION_TYPE_LABELS, INSTITUTION_TYPE_LABELS_PLURAL } from '@/pages/institutions/institution-types'
import { DateRangeFilter, type DateRangeValue } from '@/components/shared/DateRangeFilter'

const ProtocolStatusOverview = lazy(() =>
  import('@/components/dashboard/ProtocolStatusOverview').then((m) => ({ default: m.ProtocolStatusOverview })),
)

/** Texto corto del incremento trimestral; sin el trimestre anterior como base, no hay % que calcular. */
function quarterGrowthNote(current: number, previous: number): string {
  if (previous === 0) return current > 0 ? `+${current} nuevos este trimestre` : 'Sin cambios este trimestre'
  const diff = current - previous
  const percent = Math.round((diff / previous) * 100)
  if (diff === 0) return 'Igual que el trimestre anterior'
  return `${diff > 0 ? '+' : ''}${percent}% vs. trimestre anterior`
}

function quarterGrowthTrend(current: number, previous: number) {
  return {
    points: [
      { label: 'Ant.', title: 'Trimestre anterior', value: previous },
      { label: 'Act.', title: 'Este trimestre', value: current },
    ],
  }
}

/** "2 universidades · 1 hospital · 0 otras"; el tipo con una sola institución va en singular. */
function institutionBreakdownNote(byType: Record<string, number>): string {
  return INSTITUTION_TYPES
    .map((type) => `${byType[type] ?? 0} ${byType[type] === 1 ? INSTITUTION_TYPE_LABELS[type].toLowerCase() : INSTITUTION_TYPE_LABELS_PLURAL[type]}`)
    .join(' · ')
}

export function DashboardPage() {
  const researcherStats = useResearcherStats()
  const institutionStats = useInstitutionStats()

  const [range, setRange] = useState<DateRangeValue>({ from: '', to: '' })
  const hasRange = Boolean(range.from && range.to)
  const report = useDashboardReport(
    hasRange ? range.from : undefined,
    hasRange ? range.to : undefined,
    true,
    range.all,
  )

  const totalCount = report.data?.total ?? 0
  const finalizedCount = report.data?.byStatus.FINALIZED ?? 0
  const finalizedPercent = totalCount > 0 ? Math.round((finalizedCount / totalCount) * 100) : 0
  // Necesitó al menos una corrección del CIC o del CIEI en algún momento (no el estado actual).
  const observedCount = report.data?.protocols.filter((p) => p.cicObserved || p.cieiObserved).length ?? 0
  const observedPercent = totalCount > 0 ? Math.round((observedCount / totalCount) * 100) : 0

  return (
    <div data-slot="dashboard" className="mx-auto grid w-full max-w-6xl gap-3">
      <PageActions>
        <DateRangeFilter allowAll value={range} onChange={setRange} />
      </PageActions>
      <section data-slot="dashboard-kpis" aria-label="Resumen general" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          label="Total de Protocolos de Investigación"
          value={report.isPending ? <Skeleton className="h-6 w-8" />
            : report.isError ? 'No disponible' : totalCount.toLocaleString('es-PE')}
          tone={report.isError ? 'muted' : 'neutral'}
          info={'Protocolos de investigación registrados en el periodo seleccionado, sin importar en qué paso del proceso estén.'}
          note={report.data
            ? quarterGrowthNote(report.data.quarterGrowth.current, report.data.quarterGrowth.previous)
            : <FlaskConical size={22} aria-hidden="true" />}
          trend={report.data
            ? quarterGrowthTrend(report.data.quarterGrowth.current, report.data.quarterGrowth.previous).points
            : undefined}
        />

        <StatCard
          label="Comunidad Científica"
          value={researcherStats.isPending ? <Skeleton className="h-6 w-8" />
            : researcherStats.isError ? 'No disponible' : researcherStats.data?.total.toLocaleString('es-PE') ?? '—'}
          tone={researcherStats.isError ? 'muted' : 'neutral'}
          info={'Investigadores activos con cuenta en el sistema, sean o no principales de un protocolo.'}
          note={researcherStats.data
            ? quarterGrowthNote(researcherStats.data.quarterGrowth.current, researcherStats.data.quarterGrowth.previous)
            : <Users size={22} aria-hidden="true" />}
          trend={researcherStats.data
            ? quarterGrowthTrend(researcherStats.data.quarterGrowth.current, researcherStats.data.quarterGrowth.previous).points
            : undefined}
        />

        <StatCard
          label="Instituciones Aliadas"
          value={institutionStats.isPending ? <Skeleton className="h-6 w-8" />
            : institutionStats.isError ? 'No disponible' : institutionStats.data?.total.toLocaleString('es-PE') ?? '—'}
          tone={institutionStats.isError ? 'muted' : 'neutral'}
          info={'Instituciones externas registradas en el catálogo (hospitales, universidades y otras), con las que se vinculan los protocolos.'}
          note={institutionStats.data ? institutionBreakdownNote(institutionStats.data.byType) : undefined}
        />

        <StatCard
          label="Total de Protocolos Aprobados por Ambos Comités"
          value={report.isPending ? <Skeleton className="h-6 w-8" />
            : report.isError ? 'No disponible' : finalizedCount.toLocaleString('es-PE')}
          percent={report.data && totalCount > 0 ? finalizedPercent : undefined}
          tone={report.isError ? 'muted' : 'success'}
          info={'Protocolos ya aprobados tanto por el CIC como por el CIEI (estado Finalizado), sobre el total del periodo.'}
          note={report.data ? `${finalizedPercent}% de ${totalCount.toLocaleString('es-PE')} protocolos` : undefined}
        />

        <StatCard
          label="Cantidad de Protocolos que fueron Observados"
          value={report.isPending ? <Skeleton className="h-6 w-8" />
            : report.isError ? 'No disponible' : observedCount.toLocaleString('es-PE')}
          percent={report.data && totalCount > 0 ? observedPercent : undefined}
          tone={report.isError ? 'muted' : 'warning'}
          info={'Protocolos que recibieron al menos una observación del CIC o del CIEI, ya corregida o aún pendiente.'}
          note={report.data ? `${observedPercent}% necesitó alguna corrección` : undefined}
        />
      </section>

      <section aria-label="Estadísticas de protocolos">
        <Card className="gap-2 py-3">
          <CardHeader className="gap-1 px-3 lg:flex lg:flex-wrap lg:items-baseline lg:gap-x-3">
            <h2 data-slot="dashboard-title" className="text-section font-semibold">Distribución de protocolos</h2>
            <p data-slot="dashboard-help" className="text-xs text-muted-foreground">
              Por comité actual (CIC y CIEI), porcentajes sobre el total del periodo, {range.all ? 'todas las fechas' : <span data-slot="dashboard-dates" className="font-mono tabular-nums">{`entre ${report.data?.from ?? '...'} y ${report.data?.to ?? '...'}`}</span>}
            </p>
          </CardHeader>
          <CardContent className="grid gap-3 px-3">
            {report.isError && (
              <Alert variant="destructive">
                <AlertDescription>No se pudieron cargar las estadísticas de protocolos.</AlertDescription>
              </Alert>
            )}

            {report.isPending ? (
              <Skeleton className="h-56 w-full" />
            ) : report.data ? (
              report.data.total === 0 ? <div data-slot="dashboard-empty" className="py-8 text-sm font-semibold text-muted-foreground">No hay protocolos en este periodo.</div> :
              <Suspense fallback={<Skeleton className="h-56 w-full" />}>
                <ProtocolStatusOverview
                  byStatus={report.data.byStatus}
                  total={report.data.total}
                />
              </Suspense>
            ) : null}
          </CardContent>
        </Card>
      </section>
    </div>
  )
}
