import type { UserRole, UserStatus } from '@/types/auth'

export interface Researcher {
  id: string
  dni: string
  firstName: string
  lastName: string
  email: string
  phone: string | null
  createdAt: string
  updatedAt: string
}

export type LinkUserResearcherInput = {
  dni: string
  firstName: string
  lastName: string
  phone?: string
}

export type InstitutionType = 'HOSPITAL' | 'UNIVERSITY' | 'OTHER'

export interface Institution {
  id: string
  name: string
  abbreviation: string | null
  type: InstitutionType
  createdAt: string
  updatedAt: string
}

export interface CreateInstitutionInput {
  name: string
  abbreviation?: string
  type: InstitutionType
}

export type UpdateInstitutionInput = Partial<CreateInstitutionInput>

export interface Faculty {
  id: string
  name: string
  /** Universidad a la que pertenece. */
  institutionId: string
  createdAt: string
  updatedAt: string
}

/** Al agregar una facultad solo se envía el nombre: la universidad sale de la URL. */
export interface CreateInstitutionFacultyInput {
  name: string
}

export interface Destination {
  id: string
  description: string
  departmentHead?: string | null
  createdAt: string
  updatedAt: string
}

export interface CreateDestinationInput {
  description: string
  departmentHead?: string | null
}

export type UpdateDestinationInput = Partial<CreateDestinationInput>

export interface Modality {
  id: string
  name: string
  fee: number
  createdAt: string
  updatedAt: string
}

export interface CreateModalityInput {
  name: string
  fee: number
}

export type UpdateModalityInput = Partial<CreateModalityInput>

export type LineType = 'HRL' | 'META_2030'

export interface ResearchLine {
  id: string
  name: string
  type: LineType
  createdAt: string
  updatedAt: string
}

export interface CreateResearchLineInput {
  name: string
  type: LineType
}

export type UpdateResearchLineInput = Partial<CreateResearchLineInput>

export interface User {
  id: string
  username: string
  fullName: string
  email: string
  profileId: string | null
  role: UserRole | null
  roles: UserRole[]
  status: UserStatus
  hasProtocols?: boolean
  createdAt: string
  updatedAt: string
}

export interface CreateUserInput {
  dni: string
  firstName: string
  lastName: string
  email: string
  phone?: string
  role: UserRole | null
  roles?: UserRole[]
  status?: UserStatus
}

export interface UpdateUserInput {
  fullName?: string
  email?: string
  firstName?: string
  lastName?: string
  phone?: string | null
  role?: UserRole | null
  roles?: UserRole[]
  status?: UserStatus
}

export interface Agreement {
  id: string
  name: string
  createdAt: string
  updatedAt: string
}

export interface CreateAgreementInput {
  name: string
}

export type UpdateAgreementInput = Partial<CreateAgreementInput>

export interface ReviewType {
  id: string
  name: string
  description: string | null
  createdAt: string
  updatedAt: string
}

export interface CreateReviewTypeInput {
  name: string
  description?: string | null
}

export type UpdateReviewTypeInput = Partial<CreateReviewTypeInput>

export type ProtocolStatus =
  | 'CREATED'
  | 'CIC_OBSERVED'
  | 'CIC_CORRECTED'
  | 'CIEI_OBSERVED'
  | 'CIEI_CORRECTED'
  | 'FINALIZED'

export type ProtocolStage = 'CREATED' | 'CLEAR' | 'OBSERVED' | 'FINALIZED'

export type Committee = 'CIC' | 'CIEI'

export type ProtocolFileKind = 'PROTOCOL' | 'ATTACHMENT' | 'REVIEW_REPORT' | 'CORRECTION_SUBMISSION' | 'CORRECTION_REPORT'

export interface FileAuthor {
  id: string
  fullName: string
}

export interface ProtocolFile {
  id: string
  kind: ProtocolFileKind
  documentName: string | null
  reviewId: string | null
  committee: Committee | null
  originalName: string
  mimeType: string
  sizeBytes: number
  current: boolean
  createdAt: string
  /** Ausente en las respuestas para investigadores. */
  uploadedBy?: FileAuthor | null
}

export interface SubmissionObservation {
  status: 'IN_REVIEW' | 'ACCEPTED' | 'REJECTED' | 'SUPERSEDED'
  reviewComment: string | null
  reviewedAt: string | null
  reviewerName: string | null
  report: ProtocolFile | null
  id: string
  text: string
  committee: Committee
  resolvedAt: string | null
}

export interface CorrectionSubmission {
  id: string
  origin: 'RESEARCHER' | 'STAFF'
  detail: string
  createdAt: string
  submittedBy: FileAuthor | null
  file: ProtocolFile | null
  observations: SubmissionObservation[]
}

export type ReviewOutcome = 'OBSERVED' | 'APPROVED' | 'FINALIZED'

export type RiskLevel = 'NO_RISK' | 'MINIMAL_RISK' | 'MODERATE_RISK' | 'HIGH_RISK'

export interface ObservationType {
  committee: Committee | null
  id: string
  name: string
  description: string
}

/** Una observación de un dictamen. `type` es null en dictámenes anteriores a la clasificación por tipo. */
export interface ProtocolReviewObservation {
  id: string | null
  resolvedAt: string | null
  type: ObservationType | null
  text: string
}

export interface ProtocolRelatedResearcher {
  id: string
  dni: string
  firstName: string
  lastName: string
}

export interface ProtocolRelatedEntity {
  id: string
  name: string
}

export interface ProtocolRelatedModality {
  id: string
  name: string
  fee: number
}

export interface ProtocolReviewReviewer {
  id: string
  username: string
  fullName: string
}

export interface ProtocolReview {
  id: string
  protocolId: string
  reviewer: ProtocolReviewReviewer
  committee: Committee
  outcome: ReviewOutcome
  observations: ProtocolReviewObservation[]
  createdAt: string
  updatedAt: string
}

export interface CreateProtocolReviewInput {
  committee: Committee
  outcome: ReviewOutcome
  observations?: { typeId?: string; text: string }[]
  riskLevel?: RiskLevel
  reviewTypeId?: string
}

/** Comentario con el que se corrigió un protocolo observado (historial). */
export interface ProtocolCorrection {
  id: string
  comment: string
  createdAt: string
}

export type CertificateStatus = 'VIGENTE' | 'EXPIRADO' | 'REVOCADO'

/** Constancia de ética emitida al finalizar la revisión del CIEI. */
export interface EthicsCertificate {
  id: string
  protocolId: string
  sequence: number
  year: number
  documentCode: string
  registrationCode: string
  status: CertificateStatus
  issuedAt: string
  expiresAt: string
  createdAt: string
  updatedAt: string
}

export interface Protocol {
  id: string
  status: ProtocolStatus
  currentCommittee: Committee | null
  stage: ProtocolStage
  expedientNumber: string
  receptionDate: string
  title: string
  executionLocation: string
  isInstitutional: boolean
  principalInvestigator: ProtocolRelatedResearcher
  coinvestigators: ProtocolRelatedResearcher[]
  advisors: ProtocolRelatedResearcher[]
  institution: ProtocolRelatedEntity | null
  faculty: ProtocolRelatedEntity | null
  destinations: ProtocolRelatedEntity[]
  studyDesign: string
  hrlResearchLine: ProtocolRelatedEntity
  meta2030ResearchLine: ProtocolRelatedEntity
  modality: ProtocolRelatedModality
  /** Dato histórico: ya no se pide al registrar. */
  reviewPurpose: string | null
  reviewDate: string | null
  receiptType: string | null
  reviewReceipt: string | null
  reviewPayment: number | null
  isAmendment: boolean
  originalProtocolId: string | null
  originalProtocol: { id: string; expedientNumber: string } | null
  isAgreement: boolean
  agreementId: string | null
  agreement: ProtocolRelatedEntity | null
  usesClinicalHistory: boolean
  requiresClinicalHistoryReview: boolean
  clinicalHistoryReviewAmount: number | null
  clinicalHistoryReceiptType: string | null
  clinicalHistoryReceiptNumber: string | null
  goodPracticesCertificate: boolean
  hasEthicsCertificate: boolean
  ethicsCertificateId: string | null
  ethicsCertificateDate: string | null
  ethicsCertificate?: EthicsCertificate | null
  riskLevel: RiskLevel | null
  reviewType: ProtocolRelatedEntity | null
  informedConsent: boolean
  departmentDirectedPermission: string | null
  attachedDocuments: string[]
  reviews?: ProtocolReview[]
  corrections: ProtocolCorrection[]
  createdAt: string
  updatedAt: string
}

export interface CreateProtocolInput {
  /** Expediente completo "<1-5 dígitos>/<año de 4 dígitos que empieza en 20>"; el backend lo guarda tal cual. */
  expedientNumber: string
  receptionDate: string
  title: string
  executionLocation: string
  isInstitutional?: boolean
  principalInvestigatorId: string
  coinvestigatorIds?: string[]
  advisorIds?: string[]
  institutionId?: string
  facultyId?: string
  destinationIds?: string[]
  studyDesign: string
  hrlResearchLineId: string
  meta2030ResearchLineId: string
  modalityId: string
  reviewPurpose: string
  agreementId?: string
  reviewPayment?: number
  receiptType?: string
  reviewReceipt?: string
  originalProtocolId?: string
  usesClinicalHistory?: boolean
  requiresClinicalHistoryReview?: boolean
  clinicalHistoryReviewAmount?: number
  clinicalHistoryReceiptType?: string | null
  clinicalHistoryReceiptNumber?: string | null
  hasEthicsCertificate?: boolean
  ethicsCertificateId?: string
  ethicsCertificateDate?: string
  informedConsent?: boolean
  departmentDirectedPermission?: string
  attachedDocuments?: string[]
  goodPracticesCertificate?: boolean
}

/**
 * Corrección parcial de un protocolo observado. `null` en el pago, los comprobantes o el departamento los
 * limpia en el backend; `undefined` los deja como estaban.
 */
export type UpdateProtocolInput = {
  observationId?: string
  /** Comentario de la corrección (historial); opcional. */
  correctionComment?: string
  /** Omitido conserva los documentos adjuntados; [] los vacía. */
  attachedDocuments?: string[]
} & Partial<
  Omit<
    CreateProtocolInput,
    | 'originalProtocolId'
    | 'reviewPayment'
    | 'receiptType'
    | 'reviewReceipt'
    | 'departmentDirectedPermission'
    | 'institutionId'
    | 'facultyId'
    | 'agreementId'
  >
> & {
  reviewPayment?: number | null
  receiptType?: string | null
  reviewReceipt?: string | null
  departmentDirectedPermission?: string | null
  institutionId?: string | null
  facultyId?: string | null
  agreementId?: string | null
}

export interface ProtocolListFilters {
  search?: string
  expedientNumber?: string
  principalInvestigatorId?: string
  receptionDateFrom?: string
  receptionDateTo?: string
  committee?: Committee
  stage?: ProtocolStage
}

/** Vigencia de la constancia de ética generada al finalizar el protocolo (CIEI). */
export interface EthicsCertificateSummary {
  status: CertificateStatus
  issuedAt: string
  expiresAt: string
}

/** Versión resumida que devuelve `GET /protocols/mine` (solo lectura, rol investigador). */
export interface ProtocolSummary {
  id: string
  expedientNumber: string
  title: string
  receptionDate: string
  status: ProtocolStatus
  currentCommittee: Committee | null
  stage: ProtocolStage
  principalInvestigator: ProtocolRelatedResearcher
  createdAt: string
  updatedAt: string
}

/** `GET /protocols/mine` agrega la vigencia de la constancia a la versión resumida. */
export interface MyProtocolSummary extends ProtocolSummary {
  ethicsCertificate: EthicsCertificateSummary | null
}

/** Dictamen del investigador: nombre del revisor, sin datos de acceso ni montos. */
export interface ResearcherProtocolReview {
  reviewer?: { fullName: string } | null
  id: string
  committee: Committee
  outcome: ReviewOutcome
  observations: ProtocolReviewObservation[]
  createdAt: string
}

/** Detalle de solo lectura de un protocolo propio (`GET /protocols/mine/:id`). */
export interface ResearcherProtocolDetail {
  id: string
  expedientNumber: string
  title: string
  attachedDocuments: string[]
  receptionDate: string
  status: ProtocolStatus
  currentCommittee: Committee | null
  stage: ProtocolStage
  principalInvestigator: ProtocolRelatedResearcher
  isAmendment: boolean
  originalProtocol: { id: string; expedientNumber: string } | null
  reviewType: ProtocolRelatedEntity | null
  reviews: ResearcherProtocolReview[]
  corrections: ProtocolCorrection[]
  createdAt: string
  updatedAt: string
}

export type AuditAction = 'CREATE' | 'UPDATE' | 'DELETE'

export type AuditResourceType =
  | 'DESTINATION'
  | 'INSTITUTION'
  | 'FACULTY'
  | 'AGREEMENT'
  | 'REVIEW_TYPE'
  | 'RESEARCH_LINE'
  | 'MODALITY'
  | 'USER'
  | 'RESEARCHER'
  | 'PROTOCOL'
  | 'PROTOCOL_REVIEW'
  | 'PROTOCOL_CORRECTION'

export interface AuditLog {
  id: string
  actorId: string | null
  actorName: string
  actorEmail: string
  actorRole: UserRole | null
  resourceType: AuditResourceType
  resourceId: string
  action: AuditAction
  changedFields: string[]
  previousValues: Record<string, unknown> | null
  newValues: Record<string, unknown> | null
  createdAt: string
}

export interface ListAuditLogsParams {
  page?: number
  limit?: number
  resourceType?: AuditResourceType
  action?: AuditAction
  actorId?: string
  dateFrom?: string
  dateTo?: string
}

export type NotificationType = 'CERTIFICATE_EXPIRING'

export interface AppNotification {
  id: string
  type: NotificationType
  title: string
  message: string
  resourceType: string
  resourceId: string
  read: boolean
  createdAt: string
}
