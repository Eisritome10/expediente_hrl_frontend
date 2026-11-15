import type { ReactElement } from 'react'
import { Ranking, token } from '@hrl/core-ui'
import type { ProtocolStatus } from '@/types/entities'

const statusColors: Record<ProtocolStatus, string> = {
  CREATED: token('serie-6'),
  CIC_OBSERVED: token('serie-3'),
  CIC_CORRECTED: token('serie-2'),
  CIEI_OBSERVED: token('serie-3'),
  CIEI_CORRECTED: token('serie-2'),
  FINALIZED: token('serie-1'),
}

export function ProtocolStatusChart({
  byStatus,
  statuses,
  labels,
}: {
  byStatus: Record<ProtocolStatus, number>
  statuses: readonly ProtocolStatus[]
  labels: Record<ProtocolStatus, string>
}): ReactElement {
  const rows = statuses.map((status) => ({
    name: labels[status],
    value: byStatus[status] ?? 0,
    color: statusColors[status],
  }))

  if (rows.reduce((total, row) => total + row.value, 0) === 0) {
    return (
      <p className="ex-dashboard-chart-empty">
        No hay protocolos en este periodo.
      </p>
    )
  }

  return (
    <div
      role="group"
      aria-label="Gráfico de barras con la cantidad de protocolos por estado"
    >
      <Ranking rows={rows} />
    </div>
  )
}
