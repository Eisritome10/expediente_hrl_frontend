import type { ProtocolStatus } from '@/types/entities'

export type ProtocolStatusGroupKey = 'cic' | 'ciei'

/** Comité actual: CIC incluye la espera de primera revisión; CIEI, la revisión ética. */
export const PROTOCOL_STATUS_GROUPS: readonly {
  key: ProtocolStatusGroupKey
  label: string
  statuses: readonly ProtocolStatus[]
}[] = [
  { key: 'cic', label: 'CIC', statuses: ['CREATED', 'CIC_OBSERVED', 'CIC_CORRECTED'] },
  { key: 'ciei', label: 'CIEI', statuses: ['CIEI_OBSERVED', 'CIEI_CORRECTED'] },
]
