import {
  clinicalHistoryChanged,
  isExonerated,
  normalizeText,
  receiptChanged,
  type ProtocolCorrectionFormValues,
} from '@/features/protocolos/schemas/protocol-correction.schema'
import { HC_REVIEW_FEE } from '@/features/protocolos/schemas/protocol.schema'
import type { EditProtocolInput, UpdateProtocolInput } from '@/types/entities'

export interface BuildCorrectionPayloadArgs {
  values: ProtocolCorrectionFormValues
  initial: ProtocolCorrectionFormValues
  modalityFee: number | undefined
  initialModalityFee: number
}

function normalizeDocuments(documents: { value: string }[]): string[] {
  return documents.map(({ value }) => value.trim().toUpperCase()).filter(Boolean)
}

function sameIds(values: string[], initial: string[]): boolean {
  const currentIds = new Set(values)
  const initialIds = new Set(initial)
  return currentIds.size === initialIds.size && [...currentIds].every((id) => initialIds.has(id))
}

export function toUpdateProtocolInput({
  values,
  initial,
  modalityFee,
  initialModalityFee,
}: BuildCorrectionPayloadArgs): UpdateProtocolInput {
  const payload: UpdateProtocolInput = {
    correctionComment: values.correctionComment.trim() || undefined,
  }

  const scalarFields = [
    'expedientNumber',
    'receptionDate',
    'principalInvestigatorId',
    'hrlResearchLineId',
    'meta2030ResearchLineId',
    'modalityId',
  ] as const
  for (const field of scalarFields) {
    if (values[field] !== initial[field]) payload[field] = values[field]
  }
  if (values.isInstitutional !== initial.isInstitutional) payload.isInstitutional = values.isInstitutional

  for (const field of ['title', 'executionLocation'] as const) {
    if (values[field].trim() !== initial[field].trim()) payload[field] = values[field].trim()
  }
  if (normalizeText(values.studyDesign) !== normalizeText(initial.studyDesign)) {
    payload.studyDesign = normalizeText(values.studyDesign)
  }
  if (normalizeText(values.reviewPurpose) !== normalizeText(initial.reviewPurpose) && values.reviewPurpose.trim()) {
    payload.reviewPurpose = normalizeText(values.reviewPurpose)
  }

  for (const field of ['coinvestigatorIds', 'advisorIds', 'destinationIds'] as const) {
    if (!sameIds(values[field], initial[field])) payload[field] = [...values[field]]
  }
  for (const field of ['institutionId', 'facultyId'] as const) {
    if (values[field] !== initial[field]) payload[field] = values[field] || null
  }

  const agreementId = values.isAgreement ? values.agreementId : ''
  const initialAgreementId = initial.isAgreement ? initial.agreementId : ''
  if (agreementId !== initialAgreementId) payload.agreementId = values.isAgreement ? values.agreementId : null

  if (isExonerated(values)) {
    if (!isExonerated(initial)) {
      payload.reviewPayment = 0
      payload.receiptType = null
      payload.reviewReceipt = null
    }
  } else {
    if (values.modalityId !== initial.modalityId || isExonerated(initial)) {
      payload.reviewPayment = modalityFee ?? initialModalityFee
    }
    if (receiptChanged(values, initial)) {
      payload.receiptType = normalizeText(values.receiptType) || null
      payload.reviewReceipt = normalizeText(values.reviewReceipt) || null
    }
  }

  if (clinicalHistoryChanged(values, initial)) {
    payload.usesClinicalHistory = values.usesClinicalHistory
    payload.requiresClinicalHistoryReview = values.requiresClinicalHistoryReview
    if (values.usesClinicalHistory && values.requiresClinicalHistoryReview) {
      payload.clinicalHistoryReviewAmount = isExonerated(values) ? 0 : HC_REVIEW_FEE
      payload.clinicalHistoryReceiptType = isExonerated(values) ? null : normalizeText(values.clinicalHistoryReceiptType)
      payload.clinicalHistoryReceiptNumber = isExonerated(values) ? null : normalizeText(values.clinicalHistoryReceiptNumber)
    }
  }
  if (values.goodPracticesCertificate !== initial.goodPracticesCertificate) {
    payload.goodPracticesCertificate = values.goodPracticesCertificate
  }

  if (values.informedConsent !== initial.informedConsent) payload.informedConsent = values.informedConsent
  if (normalizeText(values.departmentDirectedPermission) !== normalizeText(initial.departmentDirectedPermission)) {
    payload.departmentDirectedPermission = normalizeText(values.departmentDirectedPermission) || null
  }
  if (values.hasEthicsCertificate && (
    normalizeText(values.ethicsCertificateId) !== normalizeText(initial.ethicsCertificateId) ||
    values.ethicsCertificateDate !== initial.ethicsCertificateDate
  )) {
    payload.ethicsCertificateId = normalizeText(values.ethicsCertificateId)
    payload.ethicsCertificateDate = values.ethicsCertificateDate
  }

  const attachedDocuments = normalizeDocuments(values.attachedDocuments)
  const initialDocuments = normalizeDocuments(initial.attachedDocuments)
  if (attachedDocuments.length !== initialDocuments.length ||
    attachedDocuments.some((document, index) => document !== initialDocuments[index])) {
    payload.attachedDocuments = attachedDocuments
  }

  return payload
}

/** Edición general: mismos cambios que la corrección, sin comentario, observación ni adjuntos. */
export function toEditProtocolInput(args: BuildCorrectionPayloadArgs): EditProtocolInput {
  const payload = toUpdateProtocolInput(args)
  delete payload.correctionComment
  delete payload.observationId
  delete payload.attachedDocuments
  return payload
}
