import type { Committee, ProtocolStatus } from '../../../types/entities.ts'
import type { UserRole } from '../../../types/auth.ts'

export type ProtocolEditBlock = 'FINALIZED' | 'FORBIDDEN' | null

/** Espejo del backend: cualquier estado salvo FINALIZED; el comité solo en su etapa. */
export function protocolEditBlock(roles: readonly UserRole[], status: ProtocolStatus, currentCommittee: Committee | null): ProtocolEditBlock {
  if (status === 'FINALIZED') return 'FINALIZED'
  if (roles.includes('SUPERADMIN') || roles.includes('ADMIN')) return null
  if (currentCommittee === 'CIC' && roles.includes('CIC')) return null
  if (currentCommittee === 'CIEI' && roles.includes('CIEI')) return null
  return 'FORBIDDEN'
}

export function canEditProtocol(roles: readonly UserRole[], status: ProtocolStatus, currentCommittee: Committee | null): boolean {
  return protocolEditBlock(roles, status, currentCommittee) === null
}
