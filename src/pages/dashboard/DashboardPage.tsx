import { lazy, Suspense, useState } from 'react'
import { Alert, Button, Card, EmptyState, Grid, Icon, PageActions, Skeleton, Stack, StatCard } from '@hrl/core-ui'
import {
  useResearcherCount,
  useInstitutionCount,
  useDashboardReport,
} from '@/hooks/useDashboardStats'
import { DateRangeFilter, type DateRangeValue } from '@/components/shared/DateRangeFilter'
import { useDownloadTask } from '@/hooks/useDownloadTask'
import { downloadDashboardReport } from '@/utils/dashboardReport'
import type { ProtocolStatus } from '@/types/entities'

const ProtocolStatusChart = lazy(() =>
  import('@/components/dashboard/ProtocolStatusChart').then((m) => ({ default: m.ProtocolStatusChart })),
)

const ProtocolStatusDonut = lazy(() =>
  import('@/components/dashboard/ProtocolStatusDonut').then((m) => ({ default: m.ProtocolStatusDonut })),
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
const COMMITTEE_THREADS: { id: string; title: string; statuses: ProtocolStatus[] }[] = [
  { id: 'cic', title: 'Comité de Integridad Científica (CIC)', statuses: ['CREATED', 'CIC_OBSERVED', 'CIC_CORRECTED'] },
  { id: 'ciei', title: 'Comité de Institución y Ética en Investigación (CIEI)', statuses: ['CIEI_OBSERVED', 'CIEI_CORRECTED', 'FINALIZED'] },
]

export function DashboardPage() {
  const researcherCount = useResearcherCount()
  const institutionCount = useInstitutionCount()

  const { run } = useDownloadTask()
  const [range, setRange] = useState<DateRangeValue>({ from: '', to: '' })
  const [downloadError, setDownloadError] = useState('')
  const hasRange = Boolean(range.from && range.to)
  const report = useDashboardReport(
    hasRange ? range.from : undefined,
    hasRange ? range.to : undefined,
  )

  const totalCount = report.data?.total ?? 0
  const finalizedCount = report.data?.byStatus.FINALIZED ?? 0
  const finalizedPercent = totalCount > 0 ? Math.round((finalizedCount / totalCount) * 100) : 0

  async function handleDownload() {
    setDownloadError('')
    const data = report.data
    if (report.isFetching) {
      setDownloadError('Espera a que se carguen los datos del reporte.')
      return
    }
    if (report.isError || !data) {
      setDownloadError('No se pudo obtener el reporte. Inténtalo nuevamente.')
      return
    }
    if (hasRange && (data.from !== range.from || data.to !== range.to)) {
      setDownloadError('El reporte recibido no corresponde al rango seleccionado.')
      return
    }
    try {
      await run('Descargando reporte Excel…', () => downloadDashboardReport(data))
    } catch {
      setDownloadError('No se pudo generar el archivo Excel. Intenta nuevamente.')
    }
  }

  return (
    <Stack gap={5}>
      <PageActions>
        <DateRangeFilter
          value={range}
          onChange={(next) => {
            setRange(next)
            setDownloadError('')
          }}
          action={
            <Button
              icon="sh-export"
              onClick={handleDownload}
              disabled={report.isPending || report.isError || !report.data}
            >
              Descargar reporte Excel
            </Button>
          }
        />
      </PageActions>
      {/* hrl-nativo: descripción de la página; el título lo proporciona AppShell. */}
      <p className="ex-dashboard-description">Resumen general de la actividad del sistema.</p>
      {downloadError && (
        <Alert tone="error">{downloadError}</Alert>
      )}

      <Grid min={220} gap={4} as="section" aria-label="Resumen general">
        <StatCard
          label="Protocolos de investigación"
          value={report.isPending ? <Skeleton width="var(--space-6)" height="var(--space-5)" />
            : report.isError ? 'No disponible' : totalCount.toLocaleString('es-PE')}
          severity={report.isError ? 'nodata' : 'neutral'}
          note={<Icon name="sh-flask" size={22} />}
        />

        <StatCard
          label="Comunidad Científica"
          value={researcherCount.isPending ? <Skeleton width="var(--space-6)" height="var(--space-5)" />
            : researcherCount.isError ? 'No disponible' : researcherCount.data?.toLocaleString('es-PE') ?? '—'}
          severity={researcherCount.isError ? 'nodata' : 'neutral'}
          note={<Icon name="sh-people" size={22} />}
        />

        <StatCard
          label="Instituciones Aliadas"
          value={institutionCount.isPending ? <Skeleton width="var(--space-6)" height="var(--space-5)" />
            : institutionCount.isError ? 'No disponible' : institutionCount.data?.toLocaleString('es-PE') ?? '—'}
          severity={institutionCount.isError ? 'nodata' : 'neutral'}
          // GAP-ICON: BuildingsIcon -> sh-home
          note={<Icon name="sh-home" size={22} />}
        />

        <StatCard
          label="Aprobados por ambos comités"
          value={report.isPending ? <Skeleton width="var(--space-6)" height="var(--space-5)" />
            : report.isError ? 'No disponible' : finalizedCount.toLocaleString('es-PE')}
          percent={report.data && totalCount > 0 ? finalizedPercent : undefined}
          severity={report.isError ? 'nodata' : 'normal'}
          note={report.data ? `${finalizedPercent}% de ${totalCount.toLocaleString('es-PE')} protocolos` : undefined}
        />
      </Grid>

      <Grid min={420} gap={4} as="section" aria-label="Estadísticas de protocolos">
        <Card title="Estado Situacional" subtitle={
          <>Protocolos recibidos entre {report.data?.from ?? '...'} y {report.data?.to ?? '...'}</>
        }>
          <Stack gap={5}>
            {report.isError && (
              <Alert tone="error">
                No se pudieron cargar las estadísticas de protocolos.
              </Alert>
            )}

            {report.isPending ? (
              <Skeleton height="calc(var(--space-6) * 8)" />
            ) : report.data ? (
              report.data.total === 0 ? <EmptyState title="No hay protocolos en este periodo." /> :
              <Stack gap={4}>
                {COMMITTEE_THREADS.map((thread) => (
                  <Stack key={thread.id} gap={2}>
                    <p className="ex-dashboard-thread-title">{thread.title}</p>
                    <Suspense fallback={<Skeleton height="calc(var(--space-6) * 4)" />}>
                      <ProtocolStatusChart
                        byStatus={report.data.byStatus}
                        statuses={thread.statuses}
                        labels={statusLabels}
                      />
                    </Suspense>
                    <Grid min={140} gap={3} className="ex-dashboard-statuses">
                      {thread.statuses.map((status) => (
                        <StatCard key={status} label={statusLabels[status]}
                          value={report.data.byStatus[status] ?? '—'} />
                      ))}
                    </Grid>
                  </Stack>
                ))}
              </Stack>
            ) : null}
          </Stack>
        </Card>
        <Card title="Avance de protocolos"
          subtitle="Proporción de finalizados, en curso y observados en el periodo">
            {report.isPending ? (
              <Skeleton height="calc(var(--space-6) * 7)" />
            ) : report.data ? (
              report.data.total === 0 ? <EmptyState title="No hay protocolos en este periodo." /> :
              <Suspense fallback={<Skeleton height="calc(var(--space-6) * 7)" />}>
                <ProtocolStatusDonut byStatus={report.data.byStatus} />
              </Suspense>
            ) : null}
            {report.isError && (
              <Alert tone="error">
                No se pudieron cargar las estadísticas de protocolos.
              </Alert>
            )}
        </Card>
      </Grid>
    </Stack>
  )
}
