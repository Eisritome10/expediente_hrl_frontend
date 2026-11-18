import type { ReactElement } from 'react'
import { GaugeArc, Ranking, Stack, token } from '@hrl/core-ui'
import type { ProtocolStatus } from '@/types/entities'
import { groupKeyForStatus, PROTOCOL_STATUS_GROUPS, type ProtocolStatusGroupKey } from './protocol-status-groups'

const groupColors: Record<ProtocolStatusGroupKey, string> = {
  cic: token('serie-2'),
  ciei: token('serie-3'),
  finalized: token('serie-1'),
}

/**
 * Vista circular (% por área: CIC, CIEI, Finalizados) más el detalle exacto por
 * estado, como barras. El kit no trae un gráfico de torta con varias porciones
 * (no hay primitivo para eso: ver UI_CATALOG "4. Gráficos"), y con 6 estados
 * —varios en cero— una torta sería menos legible que comparar barras; los 3
 * arcos sí dan la lectura circular rápida a nivel de área, sin ese problema.
 */
export function ProtocolStatusOverview({
  byStatus,
  statuses,
  labels,
}: {
  byStatus: Record<ProtocolStatus, number>
  statuses: readonly ProtocolStatus[]
  labels: Record<ProtocolStatus, string>
}): ReactElement {
  const total = statuses.reduce((sum, status) => sum + (byStatus[status] ?? 0), 0)

  const areas = PROTOCOL_STATUS_GROUPS.map((group) => {
    const count = group.statuses.reduce((sum, status) => sum + (byStatus[status] ?? 0), 0)
    return {
      key: group.key,
      label: group.label,
      count,
      // Sin protocolos en el periodo no es "0%": es que no hay nada que medir.
      percent: total > 0 ? Math.round((count / total) * 100) : null,
    }
  })

  const rows = statuses.map((status) => ({
    name: labels[status],
    value: byStatus[status] ?? 0,
    color: groupColors[groupKeyForStatus(status)],
  }))

  return (
    <Stack gap={6}>
      <Stack gap={4} className="ex-dashboard-area-panel">
        {/* hrl-nativo: encabezado de la subsección; el kit no tiene primitivo de texto. */}
        <strong className="ex-dashboard-section-title">Por área</strong>
        <Stack direction="row" justify="center" gap={6} wrap role="group" aria-label="Porcentaje de protocolos por área">
          {areas.map((area) => (
            <Stack key={area.key} align="center" gap={2}>
              <GaugeArc value={area.percent} color={groupColors[area.key]} label={area.label} />
              <span className="ex-dashboard-gauge-caption">
                {area.count === 1 ? '1 protocolo' : `${area.count.toLocaleString('es-PE')} protocolos`}
              </span>
            </Stack>
          ))}
        </Stack>
      </Stack>

      <Stack gap={3}>
        <strong className="ex-dashboard-section-title">Por estado</strong>
        <Ranking
          rows={rows}
          format={(value) => value === 1 ? '1 protocolo' : `${value.toLocaleString('es-PE')} protocolos`}
        />
      </Stack>
    </Stack>
  )
}
