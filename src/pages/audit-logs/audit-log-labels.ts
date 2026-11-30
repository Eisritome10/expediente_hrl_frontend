import { RECEIPT_TYPE_LABELS } from '@/lib/comprobante'
import { USER_ROLE_LABELS } from '@/pages/users/user-roles'
import { INSTITUTION_TYPE_LABELS } from '@/pages/institutions/institution-types'
import { lineTypeLabels } from '@/pages/research-lines/research-line-search'
import { PROTOCOL_STAGE_CONFIG, AUDIT_STATUS_STAGE } from '@/features/protocolos/components/protocol-status'
import { OUTCOME_LABELS } from '@/features/protocolos/components/protocol-review-labels'
import type { AuditAction, AuditResourceType } from '@/types/entities'

export const AUDIT_RESOURCE_LABELS: Record<AuditResourceType, string> = {
  DESTINATION: 'Destino',
  INSTITUTION: 'Institución',
  FACULTY: 'Facultad',
  AGREEMENT: 'Convenio',
  REVIEW_TYPE: 'Tipo de revisión',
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
  'REVIEW_TYPE',
  'RESEARCH_LINE',
  'MODALITY',
  'USER',
  'RESEARCHER',
  'PROTOCOL',
  'PROTOCOL_REVIEW',
  'PROTOCOL_CORRECTION',
]

const auditValueLabels: Record<string, Record<string, string>> = {
  stage: Object.fromEntries(Object.entries(PROTOCOL_STAGE_CONFIG).map(([key, value]) => [key, value.label])),
  role: USER_ROLE_LABELS,
  roles: USER_ROLE_LABELS,
  status: { ...Object.fromEntries(Object.entries(AUDIT_STATUS_STAGE).map(([key, stage]) => [key, PROTOCOL_STAGE_CONFIG[stage].label])), ACTIVE: 'Activo', INACTIVE: 'Inactivo' },
  type: { ...INSTITUTION_TYPE_LABELS, ...lineTypeLabels },
  outcome: Object.fromEntries(Object.entries(OUTCOME_LABELS).map(([key, value]) => [key, value.label])),
  riskLevel: { NO_RISK: 'Sin riesgo', MINIMAL_RISK: 'Riesgo mínimo', MODERATE_RISK: 'Riesgo moderado', HIGH_RISK: 'Alto riesgo' },
  receiptType: RECEIPT_TYPE_LABELS,
  clinicalHistoryReceiptType: RECEIPT_TYPE_LABELS,
  action: AUDIT_ACTION_LABELS,
  resourceType: AUDIT_RESOURCE_LABELS,
}

export function formatAuditValue(value: unknown, field = ''): string {
  if (value === null || value === undefined) return '—'
  if (typeof value === 'boolean') return value ? 'Sí' : 'No'
  if (Array.isArray(value)) return value.map((item) => formatAuditValue(item, field)).join(', ')
  if (typeof value === 'object') return Object.entries(value).map(([key, item]) => `${getAuditFieldLabel(key)}: ${formatAuditValue(item, key)}`).join('\n')
  return auditValueLabels[field]?.[String(value)] ?? String(value)
}

/** Traducción de nombres de campo (Prisma, en inglés) a etiquetas en español para la UI de auditoría. */
export const AUDIT_FIELD_LABELS: Record<string, string> = {
  // Comunes a varios recursos
  id: 'Identificador',
  createdAt: 'Fecha de creación',
  updatedAt: 'Fecha de actualización',
  roles: 'Roles',
  currentCommittee: 'Comité actual',
  isAgreement: 'Es convenio',
  resolvedAt: 'Fecha de resolución',
  text: 'Texto',
  typeId: 'Tipo de observación',
  name: 'Nombre',
  description: 'Descripción',
  departmentHead: 'Jefe de departamento',
  abbreviation: 'Abreviatura',
  type: 'Tipo',
  fee: 'Tarifa',
  status: 'Estado',
  stage: 'Etapa',
  institutionId: 'Institución',
  facultyId: 'Facultad',

  // Usuario
  username: 'Usuario',
  fullName: 'Nombre completo',
  role: 'Rol',
  email: 'Correo electrónico',
  profileId: 'Investigador vinculado',
  mustChangePassword: 'Debe cambiar contraseña',

  // Investigador (Person)
  dni: 'DNI',
  firstName: 'Nombres',
  lastName: 'Apellidos',
  phone: 'Teléfono',
  userId: 'Usuario vinculado',

  // Protocolo
  expedientNumber: 'N.º de expediente',
  receptionDate: 'Fecha de recepción',
  title: 'Título',
  executionLocation: 'Lugar de ejecución',
  isInstitutional: 'Proyecto institucional',
  studyDesign: 'Diseño de estudio',
  principalInvestigatorId: 'Investigador principal',
  agreementId: 'Convenio',
  hrlResearchLineId: 'Línea de investigación HRL',
  meta2030ResearchLineId: 'Línea de investigación Meta 2030',
  modalityId: 'Modalidad',
  reviewPurpose: 'Propósito de revisión',
  reviewDate: 'Fecha de revisión',
  receiptType: 'Tipo de comprobante',
  reviewReceipt: 'Comprobante de revisión',
  reviewPayment: 'Pago de revisión',
  isAmendment: 'Es enmienda',
  originalProtocolId: 'Protocolo original',
  usesClinicalHistory: 'Usa historia clínica',
  requiresClinicalHistoryReview: 'Requiere revisión de HC',
  clinicalHistoryReviewAmount: 'Monto de revisión de HC',
  clinicalHistoryReceiptType: 'Tipo de comprobante de HC',
  clinicalHistoryReceiptNumber: 'N.º de comprobante de HC',
  goodPracticesCertificate: 'Certificado de buenas prácticas',
  hasEthicsCertificate: 'Tiene constancia ética',
  ethicsCertificateId: 'ID de constancia ética',
  ethicsCertificateDate: 'Fecha de constancia ética',
  riskLevel: 'Nivel de riesgo',
  reviewTypeId: 'Tipo de revisión',
  informedConsent: 'Consentimiento informado',
  departmentDirectedPermission: 'Permiso de departamento dirigido',
  attachedDocuments: 'Documentos adjuntados',
  coinvestigatorIds: 'Coinvestigadores',
  advisorIds: 'Asesores',
  destinationIds: 'Destinos (memos)',

  // Revisión de protocolo
  committee: 'Comité',
  outcome: 'Resultado',
  observations: 'Observaciones',
  observationItems: 'Observaciones',
  protocolId: 'Protocolo',
  reviewerId: 'Revisor',

  // Corrección de protocolo
  comment: 'Comentario',
}

export function getAuditFieldLabel(field: string): string {
  return AUDIT_FIELD_LABELS[field] ?? 'Otro campo'
}
