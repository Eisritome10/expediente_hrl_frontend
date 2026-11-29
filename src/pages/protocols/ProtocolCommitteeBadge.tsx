import { Badge } from '@hrl/core-ui'
import type { Protocol } from '@/types/entities'

export function ProtocolCommitteeBadge({ currentCommittee }: Pick<Protocol, 'currentCommittee'>) {
  if (currentCommittee === undefined) return <>—</>
  return <Badge tone={currentCommittee === null ? 'ok' : 'info'} label={currentCommittee ?? 'Concluido'} />
}
