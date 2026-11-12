import { lazy, Suspense, useState } from 'react'
import {
  FlaskIcon,
  UsersIcon,
  BuildingsIcon,
  DownloadSimpleIcon,
} from '@phosphor-icons/react'
import {
  useResearcherCount,
  useInstitutionCount,
  useDashboardReport,
} from '@/hooks/useDashboardStats'
import { Button } from '@/components/ui/Button'
import { DateRangePicker, type DateRangeValue } from '@/components/ui/DateRangePicker'
import { useDownloadTask } from '@/hooks/useDownloadTask'
import { StatCard } from '@/components/dashboard/StatCard'
import {
  Card as StructuredCard,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/shadcn/card'
import { Separator } from '@/components/shadcn/separator'
import { Skeleton } from '@/components/ui/Skeleton'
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

const statusOrder: ProtocolStatus[] = [
  'CREATED',
  'CIC_OBSERVED',
  'CIC_CORRECTED',
  'CIEI_OBSERVED',
  'CIEI_CORRECTED',
  'FINALIZED',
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
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-lg font-semibold text-text">Dashboard</h1>
          <p className="text-sm text-text-muted">
            Resumen general de la actividad del sistema.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <DateRangePicker
            id="dashboard-range"
            aria-label="Rango de fechas del reporte"
            value={range}
            onChange={(next) => {
              setRange(next)
              setDownloadError('')
            }}
            className="sm:w-64"
          />
          <Button
            onClick={handleDownload}
            disabled={report.isPending || report.isError || !report.data}
          >
            <DownloadSimpleIcon size={18} />
            Descargar reporte Excel
          </Button>
        </div>
      </div>
      {downloadError && (
        <p role="alert" className="text-sm text-danger">
          {downloadError}
        </p>
      )}

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <StructuredCard>
          <CardHeader>
            <CardTitle>Estado Situacional</CardTitle>

            <CardDescription>
              Protocolos recibidos entre{' '}
              {report.data?.from ?? '...'} y{' '}
              {report.data?.to ?? '...'}
            </CardDescription>
          </CardHeader>

          <CardContent className="flex flex-col gap-5">
            {report.isError && (
              <p className="mb-4 text-sm text-danger">
                No se pudieron cargar las estadísticas de protocolos.
              </p>
            )}

            {report.isPending ? (
              <Skeleton className="h-64 w-full" />
            ) : report.data ? (
              <Suspense fallback={<Skeleton className="h-64 w-full" />}>
                <ProtocolStatusChart
                  byStatus={report.data.byStatus}
                  statuses={statusOrder}
                  labels={statusLabels}
                />
              </Suspense>
            ) : null}

            <Separator />

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {statusOrder.map((status) => (
                <div
                  key={status}
                  className="rounded-lg border border-border p-3.5 transition-colors hover:bg-surface-muted"
                >
                  <p className="text-2xl font-semibold text-text">
                    {report.data?.byStatus[status] ?? '—'}
                  </p>

                  <p className="mt-1 text-xs text-text-muted">
                    {statusLabels[status]}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </StructuredCard>
        <StructuredCard>
          <CardHeader>
            <CardTitle>Avance de protocolos</CardTitle>
            <CardDescription>
              Proporción de finalizados, en curso y observados en el periodo
            </CardDescription>
          </CardHeader>
          <CardContent>
            {report.isPending ? (
              <Skeleton className="h-56 w-full" />
            ) : report.data ? (
              <Suspense fallback={<Skeleton className="h-56 w-full" />}>
                <ProtocolStatusDonut byStatus={report.data.byStatus} />
              </Suspense>
            ) : null}
            {report.isError && (
              <p className="mb-4 text-sm text-danger">
                No se pudieron cargar las estadísticas de protocolos.
              </p>
            )}
          </CardContent>
        </StructuredCard>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="Protocolos de investigación"
          value={report.data?.total}
          loading={report.isPending}
          error={report.isError}
          icon={FlaskIcon}
        />

        <StatCard
          label="Comunidad Científica"
          value={researcherCount.data}
          loading={researcherCount.isPending}
          error={researcherCount.isError}
          icon={UsersIcon}
        />

        <StatCard
          label="Instituciones Aliadas"
          value={institutionCount.data}
          loading={institutionCount.isPending}
          error={institutionCount.isError}
          icon={BuildingsIcon}
        />
      </section>

    </div>
  )
}
