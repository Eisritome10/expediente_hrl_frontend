import { lazy, Suspense, useState } from 'react'
import { Alert, Card, EmptyState, Grid, Icon, PageActions, Skeleton, Stack, StatCard, Tooltip } from '@hrl/core-ui'
import {
  useResearcherStats,
  useInstitutionStats,
  useDashboardReport,
} from '@/hooks/useDashboardStats'
import { INSTITUTION_TYPES, INSTITUTION_TYPE_LABELS, INSTITUTION_TYPE_LABELS_PLURAL } from '@/pages/institutions/institution-types'
import { DateRangeFilter, type DateRangeValue } from '@/components/shared/DateRangeFilter'
import type { ProtocolStatus } from '@/types/entities'

const ProtocolStatusOverview = lazy(() =>
  import('@/components/dashboard/ProtocolStatusOverview').then((m) => ({ default: m.ProtocolStatusOverview })),
)

const statusLabels: Record<ProtocolStatus, string> = {
  CREATED: 'Creado',
  CIC_OBSERVED: 'Observado por comité CIC',
  CIC_CORRECTED: 'Corregido por comité CIC',
  CIEI_OBSERVED: 'Observado por comité CIEI',
  CIEI_CORRECTED: 'Corregido por comité CIEI',
  FINALIZED: 'Finalizado',
}

/** Un protocolo nuevo primero pasa por el CIC; el CIEI solo se alcanza una vez
 * que el CIC lo aprobó (regla de `protocol-review.rules.ts` del backend), así
 * que "Creado" es también el estado de espera de la primera revisión del CIC. */
const statusOrder: ProtocolStatus[] = [
  'CREATED', 'CIC_OBSERVED', 'CIC_CORRECTED', 'CIEI_OBSERVED', 'CIEI_CORRECTED', 'FINALIZED',
]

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

/** Tooltip de ayuda del KPI; el kit pide que todo KPI lleve el suyo. */
function kpiInfo(body: string) {
  return (
    <Tooltip title={body} focusable>
      <Icon name="sh-info" size={14} />
    </Tooltip>
  )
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
    <Stack gap={5}>
      <PageActions>
        <DateRangeFilter allowAll value={range} onChange={setRange} />
      </PageActions>
      {/* hrl-nativo: descripción de la página; el título lo proporciona AppShell. */}
      <p className="ex-dashboard-description">Resumen general de la actividad del sistema.</p>


      <Grid columns={5} gap={4} as="section" aria-label="Resumen general" className="ex-dashboard-kpis">
        <StatCard
          label="Total de Protocolos de Investigación"
          value={report.isPending ? <Skeleton width="var(--space-6)" height="var(--space-5)" />
            : report.isError ? 'No disponible' : totalCount.toLocaleString('es-PE')}
          severity={report.isError ? 'nodata' : 'neutral'}
          info={kpiInfo('Protocolos de investigación registrados en el periodo seleccionado, sin importar en qué paso del proceso estén.')}
          note={report.data
            ? quarterGrowthNote(report.data.quarterGrowth.current, report.data.quarterGrowth.previous)
            : <Icon name="sh-flask" size={22} />}
          trend={report.data
            ? quarterGrowthTrend(report.data.quarterGrowth.current, report.data.quarterGrowth.previous)
            : undefined}
        />

        <StatCard
          label="Comunidad Científica"
          value={researcherStats.isPending ? <Skeleton width="var(--space-6)" height="var(--space-5)" />
            : researcherStats.isError ? 'No disponible' : researcherStats.data?.total.toLocaleString('es-PE') ?? '—'}
          severity={researcherStats.isError ? 'nodata' : 'neutral'}
          info={kpiInfo('Investigadores activos con cuenta en el sistema, sean o no principales de un protocolo.')}
          note={researcherStats.data
            ? quarterGrowthNote(researcherStats.data.quarterGrowth.current, researcherStats.data.quarterGrowth.previous)
            : <Icon name="sh-people" size={22} />}
          trend={researcherStats.data
            ? quarterGrowthTrend(researcherStats.data.quarterGrowth.current, researcherStats.data.quarterGrowth.previous)
            : undefined}
        />

        <StatCard
          label="Instituciones Aliadas"
          value={institutionStats.isPending ? <Skeleton width="var(--space-6)" height="var(--space-5)" />
            : institutionStats.isError ? 'No disponible' : institutionStats.data?.total.toLocaleString('es-PE') ?? '—'}
          severity={institutionStats.isError ? 'nodata' : 'neutral'}
          info={kpiInfo('Instituciones externas registradas en el catálogo (hospitales, universidades y otras), con las que se vinculan los protocolos.')}
          note={institutionStats.data ? institutionBreakdownNote(institutionStats.data.byType) : undefined}
        />

        <StatCard
          label="Total de Protocolos Aprobados por Ambos Comités"
          value={report.isPending ? <Skeleton width="var(--space-6)" height="var(--space-5)" />
            : report.isError ? 'No disponible' : finalizedCount.toLocaleString('es-PE')}
          percent={report.data && totalCount > 0 ? finalizedPercent : undefined}
          severity={report.isError ? 'nodata' : 'normal'}
          info={kpiInfo('Protocolos ya aprobados tanto por el CIC como por el CIEI (estado Finalizado), sobre el total del periodo.')}
          note={report.data ? `${finalizedPercent}% de ${totalCount.toLocaleString('es-PE')} protocolos` : undefined}
        />

        <StatCard
          label="Cantidad de Protocolos que fueron Observados"
          value={report.isPending ? <Skeleton width="var(--space-6)" height="var(--space-5)" />
            : report.isError ? 'No disponible' : observedCount.toLocaleString('es-PE')}
          percent={report.data && totalCount > 0 ? observedPercent : undefined}
          severity={report.isError ? 'nodata' : 'suspect'}
          info={kpiInfo('Protocolos que recibieron al menos una observación del CIC o del CIEI, ya corregida o aún pendiente.')}
          note={report.data ? `${observedPercent}% necesitó alguna corrección` : undefined}
        />
      </Grid>

      <section aria-label="Estadísticas de protocolos">
        <Card title="Distribución de protocolos" subtitle={
          <>Por área y por estado del proceso (CIC luego CIEI), {range.all ? 'todas las fechas' : `entre ${report.data?.from ?? '...'} y ${report.data?.to ?? '...'}`}</>
        }>
          <Stack gap={5}>
            {report.isError && (
              <Alert tone="error">
                No se pudieron cargar las estadísticas de protocolos.
              </Alert>
            )}

            {report.isPending ? (
              <Skeleton height="calc(var(--space-6) * 5)" />
            ) : report.data ? (
              report.data.total === 0 ? <EmptyState title="No hay protocolos en este periodo." /> :
              <Suspense fallback={<Skeleton height="calc(var(--space-6) * 5)" />}>
                <ProtocolStatusOverview
                  byStatus={report.data.byStatus}
                  statuses={statusOrder}
                  labels={statusLabels}
                />
              </Suspense>
            ) : null}
          </Stack>
        </Card>
      </section>
    </Stack>
  )
}
