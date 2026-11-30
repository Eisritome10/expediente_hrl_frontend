import { Badge } from '@/components/ui/badge'
import { COMMITTEE_COLOR_CLASSES, CONCLUDED_COLOR_CLASS } from '@/features/protocolos/components/committee-colors'
import type { Protocol } from '@/types/entities'

export function ProtocolCommitteeBadge({ currentCommittee }: Pick<Protocol, 'currentCommittee'>) {
  return <Badge className={currentCommittee === null ? CONCLUDED_COLOR_CLASS : COMMITTEE_COLOR_CLASSES[currentCommittee]}>{currentCommittee ?? 'Concluido'}</Badge>
}
