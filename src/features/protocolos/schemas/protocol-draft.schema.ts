import { z } from 'zod'
import { migrateProtocolDraftProgress } from './protocol-draft-migration'
import { HC_REVIEW_FEE, withProtocolFormNormalization, type ProtocolFormValues } from '@/features/protocolos/schemas/protocol.schema'

// Versionar tanto los valores como la ruta de pasos del borrador.
export const PROTOCOL_DRAFT_VERSION = 3

// El borrador admite campos incompletos: las reglas de negocio se aplican al registrar.
const protocolDraftValuesSchema = withProtocolFormNormalization(z.object({
  expedientNumber: z.string(),
  receptionDate: z.string(),
  title: z.string(),
  executionLocation: z.string(),
  isInstitutional: z.boolean(),
  principalInvestigatorId: z.string(),
  coinvestigatorIds: z.array(z.string()),
  advisorIds: z.array(z.string()),
  hrlResearchLineId: z.string(),
  meta2030ResearchLineId: z.string(),
  institutionId: z.string(),
  facultyId: z.string(),
  destinationIds: z.array(z.string()),
  studyDesign: z.string(),
  modalityId: z.string(),
  reviewPurpose: z.string(),
  isAmendment: z.boolean(),
  originalProtocolId: z.string(),
  isAgreement: z.boolean(),
  agreementId: z.string(),
  reviewPayment: z.number().nullish().transform((value) => value ?? undefined),
  receiptType: z.string(),
  reviewReceipt: z.string(),
  usesClinicalHistory: z.boolean(),
  requiresClinicalHistoryReview: z.boolean(),
  clinicalHistoryReviewAmount: z.number().nullish().transform((value) => value ?? undefined),
  clinicalHistoryReceiptType: z.string().nullish().transform((value) => value ?? ''),
  clinicalHistoryReceiptNumber: z.string().nullish().transform((value) => value ?? ''),
  goodPracticesCertificate: z.boolean(),
  informedConsent: z.boolean(),
  attachedDocuments: z.array(z.object({ value: z.string() })),
}).transform((values) => ({
  ...values,
  clinicalHistoryReviewAmount: values.isAgreement || values.isAmendment ? 0 : HC_REVIEW_FEE,
  clinicalHistoryReceiptType: values.isAgreement || values.isAmendment ? '' : values.clinicalHistoryReceiptType,
  clinicalHistoryReceiptNumber: values.isAgreement || values.isAmendment ? '' : values.clinicalHistoryReceiptNumber,
}))) satisfies z.ZodType<ProtocolFormValues>

export const protocolDraftSchema = z.object({
  version: z.union([z.literal(1), z.literal(2), z.literal(PROTOCOL_DRAFT_VERSION)]),
  userId: z.string().min(1),
  savedAt: z.iso.datetime(),
  stepIndex: z.number().int(),
  maxStepReached: z.number().int(),
  values: protocolDraftValuesSchema,
}).transform((draft) => ({
  ...draft,
  version: PROTOCOL_DRAFT_VERSION,
  ...migrateProtocolDraftProgress({
    version: draft.version,
    stepIndex: draft.stepIndex,
    maxStepReached: draft.maxStepReached,
    missingResearchLine: !draft.values.hrlResearchLineId || !draft.values.meta2030ResearchLineId,
  }),
}))

export type ProtocolDraft = Omit<z.infer<typeof protocolDraftSchema>, 'values'> & { values: ProtocolFormValues }
