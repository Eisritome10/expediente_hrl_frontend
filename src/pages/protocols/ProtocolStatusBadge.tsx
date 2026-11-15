import { Badge, type BadgeTone } from '@hrl/core-ui'
import { PROTOCOL_STATUS_CONFIG, RESEARCHER_STATUS_CONFIG } from '@/pages/protocols/protocol-status'
import type { ProtocolStatusTone } from '@/pages/protocols/protocol-status'
import type { ProtocolStatus } from '@/types/entities'

const KIT_TONES: Record<ProtocolStatusTone, BadgeTone> = {
  neutral: 'none', brand: 'info', warning: 'warn', success: 'ok', danger: 'crit', info: 'info',
}

/** `researcher` muestra el estado en lenguaje llano y sin siglas; el listado administrativo conserva el detalle por comité. */
export function ProtocolStatusBadge({ status, audience = 'admin' }: { status: ProtocolStatus; audience?: 'admin' | 'researcher' }) {
  const configs = audience === 'researcher' ? RESEARCHER_STATUS_CONFIG : PROTOCOL_STATUS_CONFIG
  const config = configs[status] ?? { label: status, tone: 'neutral' }
  return <Badge tone={KIT_TONES[config.tone]} label={config.label} />
}
