import type { ReactElement } from 'react'
import type { ProtocolStatus } from '@/types/entities'
import { PROTOCOL_STATUS_GROUPS } from '@/components/dashboard/protocol-status-groups'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'

/** Distribución por comité actual; los porcentajes incluyen todos los protocolos del periodo. */
export function ProtocolStatusOverview({
  byStatus,
  total,
}: {
  byStatus: Record<ProtocolStatus, number>
  total: number
}): ReactElement {
  const areas = PROTOCOL_STATUS_GROUPS.map((group) => {
    const count = group.statuses.reduce((sum, status) => sum + (byStatus[status] ?? 0), 0)
    return {
      ...group,
      count,
      percent: total > 0 ? Math.round((count / total) * 100) : 0,
    }
  })
  const maximum = Math.max(...areas.map((area) => area.count))
  const tied = areas.every((area) => area.count === maximum)

  return (
    <div data-slot="protocol-status-overview" className="grid min-w-0 gap-4">
      <Separator />
      <p data-slot="dashboard-total" className="flex flex-wrap items-baseline gap-x-2">
        <span data-slot="dashboard-total-label" className="text-xs text-muted-foreground">Total del periodo</span>
        <strong data-slot="dashboard-total-value" className="font-mono text-section tabular-nums">{total.toLocaleString('es-PE')} protocolos</strong>
      </p>
      {maximum === 0 ? (
        <p data-slot="dashboard-committee-empty" className="py-4 text-sm font-semibold text-muted-foreground">No hay protocolos en CIC ni CIEI en este periodo.</p>
      ) : (
        <div data-slot="dashboard-areas" className="grid gap-4" role="group" aria-label="Distribución de protocolos por comité; porcentajes sobre el total del periodo">
          {areas.map((area) => {
            const leading = area.count === maximum
            const major = leading && !tied
            const countLabel = area.count === 1 ? '1 protocolo' : `${area.count.toLocaleString('es-PE')} protocolos`
            return (
              <div key={area.key} data-slot="dashboard-area" className="grid min-w-0 gap-2" role="img"
                aria-label={`${area.label}: ${countLabel}, ${area.percent}% del total del periodo${major ? ', Mayor' : ''}`}>
                <div data-slot="dashboard-area-caption" className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1" aria-hidden="true">
                  <div data-slot="dashboard-area-heading" className="flex items-baseline gap-2">
                    <span data-slot="dashboard-area-label" className="font-mono text-xs font-medium tracking-wide">{area.label}</span>
                    {major && <span data-slot="dashboard-area-major" className="text-xs font-semibold text-success-foreground">Mayor</span>}
                  </div>
                  <span data-slot="dashboard-area-value" className="font-mono text-xs tabular-nums">{countLabel} · {area.percent}%</span>
                </div>
                <div data-slot="dashboard-area-track" className="h-4 bg-muted" aria-hidden="true">
                  <div data-slot="dashboard-area-bar" className={cn('h-full', leading ? 'bg-primary' : 'bg-warning')}
                    style={{ width: `${(area.count / maximum) * 100}%` }} />
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
