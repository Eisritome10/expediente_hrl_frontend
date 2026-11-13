import type { AuditAction, AuditResourceType } from '@/types/entities'

export const AUDIT_RESOURCE_LABELS: Record<AuditResourceType, string> = {
  DESTINATION: 'Destino',
  INSTITUTION: 'Institución',
  FACULTY: 'Facultad',
  AGREEMENT: 'Convenio',
  RESEARCH_LINE: 'Línea de investigación',
  MODALITY: 'Modalidad',
  USER: 'Usuario',
  RESEARCHER: 'Investigador',
  PROTOCOL: 'Protocolo',
  PROTOCOL_REVIEW: 'Revisión de protocolo',
  PROTOCOL_CORRECTION: 'Corrección de protocolo',
}

export const AUDIT_ACTION_LABELS: Record<AuditAction, string> = {
  CREATE: 'Creación',
  UPDATE: 'Modificación',
  DELETE: 'Eliminación',
}

export const AUDIT_ACTION_TONES: Record<AuditAction, 'success' | 'info' | 'danger'> = {
  CREATE: 'success',
  UPDATE: 'info',
  DELETE: 'danger',
}

export const FILTERABLE_AUDIT_RESOURCES: AuditResourceType[] = [
  'DESTINATION',
  'INSTITUTION',
  'FACULTY',
  'AGREEMENT',
  'RESEARCH_LINE',
  'MODALITY',
  'USER',
  'RESEARCHER',
  'PROTOCOL',
  'PROTOCOL_REVIEW',
  'PROTOCOL_CORRECTION',
]

export function formatAuditValue(value: unknown): string {
  if (value === null || value === undefined) return '—'
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}
