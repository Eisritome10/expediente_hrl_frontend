import type { ReactElement } from 'react'
import { SplitBar, Stack, token } from '@hrl/core-ui'
import type { ProtocolStatus } from '@/types/entities'
import { groupProtocolStatuses } from './protocol-status-groups'
import type { ProtocolStatusGroupKey } from './protocol-status-groups'

const groupColors: Record<ProtocolStatusGroupKey, string> = {
  inProgress: token('serie-2'),
  observed: token('serie-3'),
  finalized: token('serie-1'),
}

export function ProtocolStatusDonut({
  byStatus,
}: {
  byStatus: Record<ProtocolStatus, number>
}): ReactElement {
  const data = groupProtocolStatuses(byStatus)
  const total = data.reduce((sum, row) => sum + row.count, 0)

  if (total === 0) {
    return (
      <p className="ex-dashboard-chart-empty">
        No hay protocolos en este periodo.
      </p>
    )
  }

  const summary = data.map((row) => {
    const label = row.key === 'observed' && row.count === 1
      ? 'observado'
      : row.key === 'finalized' && row.count === 1
        ? 'finalizado'
        : row.label.toLocaleLowerCase('es-PE')
    return `${row.count} ${label}`
  }).join(', ')

  return (
    <Stack
      gap={5}
      role="group"
      aria-label={`Gráfico de barras: ${summary}. Total ${total} protocolos`}
    >
      <Stack gap={1} align="center">
        <span className="ex-dashboard-chart-total">
          {total.toLocaleString('es-PE')}
        </span>
        <span className="ex-dashboard-chart-caption">protocolos</span>
      </Stack>
      <Stack as="ul" gap={4} className="ex-dashboard-chart-groups">
        {data.map((row) => (
          <Stack as="li" key={row.key} gap={2}>
            <Stack direction="row" align="center" justify="between" gap={2} wrap>
              <span>{row.label}</span>
              <span className="ex-dashboard-chart-count">
                {row.count.toLocaleString('es-PE')} ({Math.round((row.count / total) * 100)}%)
              </span>
            </Stack>
            <span aria-hidden="true">
              <SplitBar value={row.count} total={total} color={groupColors[row.key]} />
            </span>
          </Stack>
        ))}
      </Stack>
    </Stack>
  )
}
