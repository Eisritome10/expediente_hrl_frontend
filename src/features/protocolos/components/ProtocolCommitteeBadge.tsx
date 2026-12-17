import { Badge } from '@hrl/core-ui'
import type { Protocol } from '@/types/entities'

export function ProtocolCommitteeBadge({ currentCommittee }: Pick<Protocol, 'currentCommittee'>) {
  return <Badge label={currentCommittee ?? 'Concluido'} tone={currentCommittee === 'CIC' ? 'info' : currentCommittee === 'CIEI' ? 'warn' : 'ok'} />
}
