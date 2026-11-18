import type { ProtocolStatus } from '@/types/entities'

export type ProtocolStatusGroupKey = 'cic' | 'ciei' | 'finalized'

/**
 * Agrupa los 6 estados por área: en qué comité está el protocolo ahora mismo
 * (CIC siempre primero; CIEI solo se alcanza tras la aprobación del CIC), o si
 * ya se finalizó. A diferencia de agrupar por "en curso"/"observado", esto no
 * mezcla el CIC y el CIEI en un mismo grupo.
 */
export const PROTOCOL_STATUS_GROUPS: readonly {
  key: ProtocolStatusGroupKey
  label: string
  statuses: readonly ProtocolStatus[]
}[] = [
  { key: 'cic', label: 'Área CIC', statuses: ['CREATED', 'CIC_OBSERVED', 'CIC_CORRECTED'] },
  { key: 'ciei', label: 'Área CIEI', statuses: ['CIEI_OBSERVED', 'CIEI_CORRECTED'] },
  { key: 'finalized', label: 'Finalizados', statuses: ['FINALIZED'] },
]

/** A qué área pertenece un estado puntual; para colorear cada fila del Ranking por área. */
export function groupKeyForStatus(status: ProtocolStatus): ProtocolStatusGroupKey {
  return PROTOCOL_STATUS_GROUPS.find((group) => (group.statuses as ProtocolStatus[]).includes(status))?.key ?? 'cic'
}
