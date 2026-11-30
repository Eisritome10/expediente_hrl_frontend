import type { UpdateProtocolInput } from '@/types/entities'

const CHANGE_LABELS = {
  observationId: 'Observación por subsanar',
  correctionComment: 'Comentario de la corrección',
  expedientNumber: 'Número de expediente',
  receptionDate: 'Fecha de recepción',
  title: 'Título',
  executionLocation: 'Lugar de ejecución',
  isInstitutional: 'Carácter institucional',
  principalInvestigatorId: 'Investigador principal',
  coinvestigatorIds: 'Coinvestigadores',
  advisorIds: 'Asesores',
  institutionId: 'Institución',
  facultyId: 'Facultad',
  destinationIds: 'Destinos',
  studyDesign: 'Diseño del estudio',
  hrlResearchLineId: 'Línea de investigación HRL',
  meta2030ResearchLineId: 'Línea de investigación Meta 2030',
  modalityId: 'Modalidad',
  reviewPurpose: 'Finalidad de la revisión',
  agreementId: 'Convenio',
  reviewPayment: 'Pago de revisión',
  receiptType: 'Pago de revisión',
  reviewReceipt: 'Pago de revisión',
  usesClinicalHistory: 'Uso de historias clínicas',
  requiresClinicalHistoryReview: 'Revisión de historias clínicas',
  clinicalHistoryReviewAmount: 'Pago de revisión de historias clínicas',
  clinicalHistoryReceiptType: 'Pago de revisión de historias clínicas',
  clinicalHistoryReceiptNumber: 'Pago de revisión de historias clínicas',
  hasEthicsCertificate: 'Constancia ética',
  ethicsCertificateId: 'Constancia ética',
  ethicsCertificateDate: 'Fecha de la constancia ética',
  informedConsent: 'Consentimiento informado',
  departmentDirectedPermission: 'Permiso del departamento dirigido',
  attachedDocuments: 'Documentos adjuntados',
  goodPracticesCertificate: 'Certificado de buenas prácticas',
} satisfies Record<keyof UpdateProtocolInput, string>

/** Resume únicamente los campos incluidos por toUpdateProtocolInput. */
export function protocolCorrectionChanges(payload: UpdateProtocolInput): string[] {
  return [...new Set((Object.keys(payload) as (keyof UpdateProtocolInput)[])
    .filter((key) => key !== 'correctionComment' && key !== 'observationId' && payload[key] !== undefined)
    .map((key) => CHANGE_LABELS[key]))]
}
