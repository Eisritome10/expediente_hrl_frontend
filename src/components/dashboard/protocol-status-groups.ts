import type { ProtocolStatus } from '@/types/entities'

export type ProtocolStatusGroupKey = 'inProgress' | 'observed' | 'finalized'

export const PROTOCOL_STATUS_GROUPS: readonly {
  key: ProtocolStatusGroupKey
  label: string
  statuses: readonly ProtocolStatus[]
}[] = [
  { key: 'inProgress', label: 'En curso', statuses: ['CREATED', 'CIC_CORRECTED', 'CIEI_CORRECTED'] },
  { key: 'observed', label: 'Observados', statuses: ['CIC_OBSERVED', 'CIEI_OBSERVED'] },
  { key: 'finalized', label: 'Finalizados', statuses: ['FINALIZED'] },
]

export interface ProtocolStatusGroupCount {
  key: ProtocolStatusGroupKey
  label: string
  count: number
}

export function groupProtocolStatuses(
  byStatus: Record<ProtocolStatus, number>,
): ProtocolStatusGroupCount[] {
  return PROTOCOL_STATUS_GROUPS.map((group) => ({
    key: group.key,
    label: group.label,
    count: group.statuses.reduce((sum, status) => sum + (byStatus[status] ?? 0), 0),
  }))
}
