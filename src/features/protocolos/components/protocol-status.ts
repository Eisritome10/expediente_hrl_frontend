import type { ProtocolStage, ProtocolStatus } from '@/types/entities'

export type ProtocolStatusTone = 'neutral' | 'info' | 'success' | 'danger'

export const PROTOCOL_STAGE_CONFIG: Record<ProtocolStage, { label: string; tone: ProtocolStatusTone }> = {
  CREATED: { label: 'Creado', tone: 'neutral' },
  CLEAR: { label: 'Sin observación', tone: 'info' },
  OBSERVED: { label: 'Observado', tone: 'danger' },
  FINALIZED: { label: 'Finalizado', tone: 'success' },
}

export const PROTOCOL_STAGES = Object.keys(PROTOCOL_STAGE_CONFIG) as ProtocolStage[]

/** Solo para traducir los valores internos del historial de auditoría. */
export const AUDIT_STATUS_STAGE: Record<ProtocolStatus, ProtocolStage> = {
  CREATED: 'CREATED', CIC_OBSERVED: 'OBSERVED', CIC_CORRECTED: 'CLEAR',
  CIEI_OBSERVED: 'OBSERVED', CIEI_CORRECTED: 'CLEAR', FINALIZED: 'FINALIZED',
}

export const RESEARCHER_STAGE_HINT: Record<ProtocolStage, string> = {
  CREATED: 'Tu expediente fue registrado y será evaluado por el comité.',
  CLEAR: 'No hay observaciones pendientes. El comité continuará la evaluación.',
  OBSERVED: 'Hay observaciones pendientes. Acércate a la oficina de investigación para corregirlas.',
  FINALIZED: 'Tu protocolo cuenta con aprobación ética.',
}
