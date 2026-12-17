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

export type DestinationType = 'DEPARTAMENTO' | 'SERVICIO' | 'OFICINA' | 'OTRAS_DEPENDENCIAS_Y_PROGRAMAS'

export interface Destination {
  id: string
  description: string
  departmentHead?: string | null
  type?: DestinationType | null
  createdAt: string
  updatedAt: string
}

export interface CreateDestinationInput {
  description: string
  departmentHead?: string | null
  type?: DestinationType | null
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

/** Opción de línea de investigación para los campos editables del investigador. */
export interface ResearchLineOption {
  id: string
  name: string
}

/** Líneas disponibles por tipo para corregir los datos de un protocolo propio. */
export interface ResearchLineOptions {
  hrl: ResearchLineOption[]
  meta2030: ResearchLineOption[]
}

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

export interface RequestableDocument {
  id: string
  name: string
  active: boolean
  order: number
  createdAt: string
  updatedAt: string
}

export interface CreateRequestableDocumentInput {
  name: string
  active?: boolean
  order?: number
}

export type UpdateRequestableDocumentInput = Partial<CreateRequestableDocumentInput>

export type ProtocolStatus =
  | 'CREATED'
  | 'CIC_OBSERVED'
  | 'CIC_CORRECTED'
  | 'CIEI_OBSERVED'
  | 'CIEI_CORRECTED'
  | 'FINALIZED'

export type ProtocolStage = 'CREATED' | 'CLEAR' | 'OBSERVED' | 'FINALIZED'

export type Committee = 'CIC' | 'CIEI'

export type ProtocolFileKind = 'ATTACHMENT' | 'REVIEW_REPORT' | 'CORRECTION_SUBMISSION' | 'CORRECTION_REPORT'

export interface FileAuthor {
  id: string
  fullName: string
}

export interface ProtocolFile {
  id: string
  kind: ProtocolFileKind
  documentName: string | null
  /** Tipo de documento del adjunto (catálogo u otro texto libre); `null` si no aplica. */
  documentType: string | null
  documentId: string | null
  version: number
  reviewId: string | null
  committee: Committee | null
  originalName: string
  mimeType: string
  sizeBytes: number
  current: boolean
  createdAt: string
  updatedAt: string
  replacedAt: string | null
  /** Registro de la contingencia OADI que reemplazó al investigador. */
  oadiContingency?: { fullName: string; registeredAt: string } | null
  /** Motivo de retiro del archivo. Solo para personal; ausente en las respuestas para investigadores. */
  removal?: 'DELETE' | 'ARCHIVE' | null
  /** Ausente en las respuestas para investigadores. */
  uploadedBy?: FileAuthor | null
}

export type ProtocolDraftFileKind = 'ATTACHMENT'

export interface ProtocolDraftFile {
  id: string
  draftId: string
  kind: ProtocolDraftFileKind
  documentName: string | null
  /** Tipo de documento del adjunto; `null` si no aplica o aún no se especificó. */
  documentType: string | null
  originalName: string
  mimeType: string
  sizeBytes: number
  createdAt: string
  updatedAt: string
}

export interface PromoteProtocolDraftResult {
  promoted: number
  pending: {
    id: string
    kind: ProtocolDraftFileKind
    documentName: string | null
    originalName: string
    code: string
  }[]
}

export type CorrectionDraftStep = 'selection' | 'data' | 'documents' | 'summary'

export type ReviewDraftStep = 'observations' | 'requests' | 'report' | 'summary'

export interface ReviewDraftObservation {
  key: string
  typeId: string
  text: string
  modifyDocuments: boolean
  fileIds: string[]
  addDocuments: boolean
  requestedDocuments: string[]
  enableFields: boolean
  editableFields: string[]
}

export interface ReviewDraftPayload {
  observations: ReviewDraftObservation[]
  step: ReviewDraftStep
  maxStep: ReviewDraftStep
}

export interface ReviewDraftReport {
  originalName: string
  mimeType: string
  sizeBytes: number
  updatedAt: string
}

export interface ReviewDraft {
  exists: boolean
  payload: ReviewDraftPayload
  report: ReviewDraftReport | null
  updatedAt: string | null
  expiresAt: string | null
}

export interface CorrectionDraftPayload {
  observationIds: string[]
  detail: string
  proposedData: Record<string, string | boolean>
  resolution: 'IN_REVIEW' | 'ACCEPTED' | null
  step: CorrectionDraftStep
  maxStep: CorrectionDraftStep
}

export interface CorrectionDraftFile {
  id: string
  action: 'REPLACE' | 'ADD'
  targetFileId: string | null
  documentName: string | null
  /** Tipo de documento del adjunto nuevo; `null` si aún no se especificó. */
  documentType: string | null
  originalName: string
  mimeType: string
  sizeBytes: number
  order: number
  createdAt: string
  updatedAt: string
  /** `true` si el archivo es idéntico a la versión vigente que reemplaza. No bloquea el envío. */
  unchanged?: boolean
}

export interface CorrectionDraft {
  exists: boolean
  payload: CorrectionDraftPayload
  files: CorrectionDraftFile[]
  updatedAt: string | null
  expiresAt: string | null
}

export interface CorrectionDraftItemInput {
  action: 'REPLACE' | 'ADD'
  targetFileId?: string
  documentName?: string
  /** `null` limpia el tipo ya guardado; `undefined` lo conserva. */
  documentType?: string | null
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

export type SubmissionFileAction = 'REPLACE' | 'ADD' | 'LEGACY'

export type SubmissionFileState = 'PENDING' | 'PROMOTED' | 'NOT_APPLIED'

export type SubmissionDataState = 'NONE' | 'PENDING' | 'APPLIED' | 'NOT_APPLIED'

/** Cambio propuesto a un dato del protocolo dentro de una subsanación. */
export interface SubmissionDataChange {
  field: string
  previous: string | boolean | null
  next: string | boolean
}

/** Archivo enviado en una subsanación junto con la acción aplicada sobre los documentos. */
export interface SubmissionFile {
  id: string
  action: SubmissionFileAction
  documentName: string | null
  state: SubmissionFileState
  fromVersion: number | null
  toVersion: number | null
  file: ProtocolFile
  replaces: ProtocolFile | null
}

export interface AppliedProtocolFieldChange {
  field: string
  label: string
  previousDisplay: string
  nextDisplay: string
}

export interface AppliedSubmissionFileChange {
  action: 'REPLACE' | 'ADD'
  documentName: string
  fileName: string
  fromVersion?: number
  toVersion: number
}

export interface AppliedSubmissionChanges {
  fields: AppliedProtocolFieldChange[]
  files: AppliedSubmissionFileChange[]
}

export interface CorrectionSubmission {
  kind: 'CORRECTION' | 'DISCHARGE'
  id: string
  origin: 'RESEARCHER' | 'STAFF'
  detail: string
  isOadiContingency: boolean
  createdAt: string
  submittedBy: FileAuthor | null
  files: SubmissionFile[]
  observations: SubmissionObservation[]
  proposedData: Record<string, string | boolean> | null
  previousData: Record<string, string | boolean> | null
  dataState: SubmissionDataState
  dataChanges: SubmissionDataChange[]
  researchLineNames: Record<string, string>
  appliedChanges: AppliedSubmissionChanges | null
}

export type ReviewOutcome = 'OBSERVED' | 'APPROVED' | 'FINALIZED'

export type RiskLevel = 'NO_RISK' | 'MINIMAL_RISK' | 'MODERATE_RISK' | 'HIGH_RISK'

export interface ObservationType {
  committees: Committee[]
  id: string
  name: string
  description: string
  createdAt: string
  updatedAt: string
}

export type CreateObservationTypeInput = Pick<ObservationType, 'name' | 'description' | 'committees'>
export type UpdateObservationTypeInput = Partial<CreateObservationTypeInput>

/** Documento del protocolo al que se vincula una observación. */
export interface ObservationDocument {
  fileId: string
  documentId: string | null
  kind: 'PROTOCOL' | 'ATTACHMENT'
  documentName: string | null
  version: number
  superseded: boolean
  /** `true` cuando no queda ninguna versión vigente de la línea: se subsana con un documento nuevo. */
  removed: boolean
}

/** Una observación de un dictamen. `type` es null en dictámenes anteriores a la clasificación por tipo. */
export type ObservationStatus = 'CREATED' | 'PENDING_VERIFICATION' | 'IN_DISCHARGE' | 'REJECTED' | 'CORRECTED'

export interface ProtocolReviewObservation {
  status: ObservationStatus
  reviewComment?: string | null
  id: string | null
  /** Agrupa las hijas que el comité escribió como una. */
  groupId?: string | null
  resolvedAt: string | null
  type: ObservationType | null
  text: string
  requiresNewDocument: boolean
  /** Nombre normalizado del documento nuevo que pide la observación. */
  requestedDocumentName?: string | null
  /** Campos del protocolo habilitados para corregir desde esta observación. */
  editableFields: string[]
  document: ObservationDocument | null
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

export interface ReviewEditHistoryEntry {
  editedAt: string
  editedByLabel: string
  note: string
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
  editedAt: string | null
  editedByLabel: string | null
  editNote: string | null
  editHistory?: ReviewEditHistoryEntry[]
}

export interface CreateProtocolReviewInput {
  committee: Committee
  outcome: ReviewOutcome
  observations?: { typeId?: string; text: string; fileId?: string; requiresNewDocument?: boolean; requestedDocumentName?: string; editableFields?: string[]; groupId?: string }[]
  riskLevel?: RiskLevel
  reviewTypeId?: string
}

export interface UpdateProtocolReviewInput {
  editNote: string
  observations: { id: string; typeId: string; text: string; fileId?: string | null; requiresNewDocument?: boolean; requestedDocumentName?: string; editableFields?: string[] }[]
}

/** Comentario con el que se corrigió un protocolo observado (historial). */
export interface ProtocolCorrection {
  id: string
  comment: string
  createdAt: string
  /** Autor que registró o aceptó la corrección; ausente en registros antiguos. */
  registeredByName?: string | null
  /** Diff legible de la corrección; `null` en registros antiguos. */
  appliedChanges?: AppliedSubmissionChanges | null
}

/** Evento «Protocolo editado» del historial (solo personal). */
export interface ProtocolEdit {
  id: string
  editedByName: string
  createdAt: string
  /** Diff legible de la edición; `null` en registros antiguos. */
  changes?: AppliedSubmissionChanges | null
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
  edits?: ProtocolEdit[]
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

/** Edición general del personal: mismos datos que la corrección, sin observación, comentario ni adjuntos. */
export type EditProtocolInput = Omit<UpdateProtocolInput, 'observationId' | 'correctionComment' | 'attachedDocuments'>

export interface ProtocolListFilters {
  includeReviewed?: boolean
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
  editedAt: string | null
  editedByLabel: string | null
  editNote: string | null
  editHistory?: ReviewEditHistoryEntry[]
  reviewer?: { fullName: string } | null
  id: string
  committee: Committee
  outcome: ReviewOutcome
  observations: ProtocolReviewObservation[]
  createdAt: string
}

/** Valores vigentes de los campos que el comité puede habilitar para corregir; sin pagos ni terceros. */
export interface ResearcherEditableValues {
  title: string
  studyDesign: string
  executionLocation: string
  hrlResearchLine: { id: string; name: string }
  meta2030ResearchLine: { id: string; name: string }
  informedConsent: boolean
  usesClinicalHistory: boolean
  requiresClinicalHistoryReview: boolean
  goodPracticesCertificate: boolean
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
  editableValues: ResearcherEditableValues
  principalInvestigator: ProtocolRelatedResearcher
  isAmendment: boolean
  originalProtocol: { id: string; expedientNumber: string } | null
  reviewType: ProtocolRelatedEntity | null
  reviews: ResearcherProtocolReview[]
  corrections: ProtocolCorrection[]
  edits: ProtocolEdit[]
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

export type NotificationType = 'CERTIFICATE_EXPIRING' | 'CORRECTION_SUBMITTED' | 'CORRECTION_ASSESSED'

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

export type TeamMemberProfile = 'OADI' | 'CIC' | 'CIEI' | 'DEVELOPER'

export interface TeamMember {
  id: string
  name: string
  position: string
  profile: TeamMemberProfile
  detail: string | null
  photoUrl: string | null
  isVisible: boolean
  sortOrder: number
  createdAt: string
  updatedAt: string
}

export interface CreateTeamMemberInput {
  name: string
  position: string
  profile: TeamMemberProfile
  detail?: string | null
  sortOrder?: number
  isVisible?: boolean
  photo?: File | null
}

export type UpdateTeamMemberInput = Partial<CreateTeamMemberInput>
