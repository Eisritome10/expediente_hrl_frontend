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

export function formatAuditValue(value: unknown): string {
  if (value === null || value === undefined) return '—'
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

/** Traducción de nombres de campo (Prisma, en inglés) a etiquetas en español para la UI de auditoría. */
export const AUDIT_FIELD_LABELS: Record<string, string> = {
  // Comunes a varios recursos
  name: 'Nombre',
  description: 'Descripción',
  departmentHead: 'Jefe de departamento',
  abbreviation: 'Abreviatura',
  type: 'Tipo',
  fee: 'Tarifa',
  status: 'Estado',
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
  return AUDIT_FIELD_LABELS[field] ?? field
}
