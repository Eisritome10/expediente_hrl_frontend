import type { ReactElement } from 'react'
import { ProgressSteps } from '@hrl/core-ui'
import type { ProtocolStatus } from '@/types/entities'

/** Recorrido único del proceso (CIC luego CIEI) con la cantidad de protocolos
 * que están actualmente en cada paso, para ver de un vistazo en qué proceso
 * se encuentra cada protocolo. */
export function ProtocolStatusTimeline({
  byStatus,
  statuses,
  labels,
}: {
  byStatus: Record<ProtocolStatus, number>
  statuses: readonly ProtocolStatus[]
  labels: Record<ProtocolStatus, string>
}): ReactElement {
  const steps = statuses.map((status) => {
    const count = byStatus[status] ?? 0
    return {
      key: status,
      title: labels[status],
      note: count === 1 ? '1 protocolo' : `${count.toLocaleString('es-PE')} protocolos`,
      status: (count > 0 ? 'ok' : 'empty') as 'ok' | 'empty',
    }
  })

  return (
    <ProgressSteps steps={steps} label="Protocolos por paso del proceso (comité CIC y comité CIEI)" />
  )
}
