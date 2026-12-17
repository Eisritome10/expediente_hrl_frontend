import type { Committee, ProtocolStage } from '@/types/entities'
import { PROTOCOL_STAGES } from './protocol-status'

export function stagesForCommittee(committee: Committee | ''): ProtocolStage[] {
  return PROTOCOL_STAGES.filter((stage) => committee === 'CIC' ? stage !== 'FINALIZED' : committee === 'CIEI' ? stage !== 'CREATED' : true)
}

export function matchesCommittee(protocol: { currentCommittee: Committee | null; stage: ProtocolStage }, committee: Committee | '') {
  return !committee || protocol.currentCommittee === committee || (committee === 'CIEI' && protocol.stage === 'FINALIZED')
}
