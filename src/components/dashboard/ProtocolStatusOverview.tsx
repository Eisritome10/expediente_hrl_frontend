import type { ReactElement } from 'react'
import type { ProtocolStatus } from '@/types/entities'
import { PROTOCOL_STATUS_GROUPS } from '@/components/dashboard/protocol-status-groups'
import { Stack, cx } from '@hrl/core-ui'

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
    <Stack data-slot="protocol-status-overview" className="ex-dashboard__overview">
      <hr className="ex-separator" />
      <p data-slot="dashboard-total" className="ex-dashboard__total">
        <span data-slot="dashboard-total-label" className="ex-dashboard__help">Total del periodo</span>
        <strong data-slot="dashboard-total-value" className="ex-dashboard__total-value">
          {total === 1 ? '1 protocolo' : `${total.toLocaleString('es-PE')} protocolos`}
        </strong>
      </p>
      {maximum === 0 ? (
        <p data-slot="dashboard-committee-empty" className="ex-dashboard__area-empty">No hay protocolos en CIC ni CIEI en este periodo.</p>
      ) : (
        <Stack data-slot="dashboard-areas" className="ex-dashboard__areas" role="group" aria-label="Distribución de protocolos por comité; porcentajes sobre el total del periodo">
          {areas.map((area) => {
            const leading = area.count === maximum
            const major = leading && !tied
            const countLabel = area.count === 1 ? '1 protocolo' : `${area.count.toLocaleString('es-PE')} protocolos`
            return (
              <Stack key={area.key} data-slot="dashboard-area" className="ex-dashboard__area" role="img"
                aria-label={`${area.label}: ${countLabel}, ${area.percent}% del total del periodo${major ? ', Mayor' : ''}`}>
                <Stack data-slot="dashboard-area-caption" className="ex-dashboard__caption" aria-hidden="true">
                  <Stack data-slot="dashboard-area-heading" className="ex-dashboard__heading">
                    <span data-slot="dashboard-area-label" className="ex-dashboard__area-label">{area.label}</span>
                    {major && <span data-slot="dashboard-area-major" className="ex-dashboard__major">Mayor</span>}
                  </Stack>
                  <span data-slot="dashboard-area-value" className="ex-dashboard__area-value">{countLabel} · {area.percent}%</span>
                </Stack>
                <div data-slot="dashboard-area-track" className="ex-dashboard__track" aria-hidden="true">
                  <div data-slot="dashboard-area-bar" className={cx('ex-dashboard__bar', leading ? 'ex-dashboard__bar--leading' : 'ex-dashboard__bar--other')}
                    style={{ width: `${(area.count / maximum) * 100}%` }} />
                </div>
              </Stack>
            )
          })}
        </Stack>
      )}
    </Stack>
  )
}
