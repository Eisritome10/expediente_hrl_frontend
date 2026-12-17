import { StatusBadge } from '@/components/shared/status-badge'
import { PROTOCOL_STAGE_CONFIG } from '@/features/protocolos/components/protocol-status'
import type { ProtocolStage } from '@/types/entities'

export function ProtocolStatusBadge({ stage }: { stage: ProtocolStage }) {
  const config = PROTOCOL_STAGE_CONFIG[stage]
  return <StatusBadge tone={config.tone}>{config.label}</StatusBadge>
}
