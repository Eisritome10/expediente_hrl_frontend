import { z } from 'zod'
import { comprobanteError } from '@/lib/comprobante'
import {
  addAttachedDocumentsIssues,
  addLocationAndTeamIssues,
  protocolFormObjectSchema,
  protocolToAmendmentFormValues,
  withProtocolFormNormalization,
} from '@/features/protocolos/schemas/protocol.schema'
import type { Protocol } from '@/types/entities'

export const protocolCorrectionObjectSchema = protocolFormObjectSchema.extend({
  expedientNumber: z.string().trim(),
  reviewPurpose: z.string().trim().max(255, 'Máximo 255 caracteres.'),
  reviewPayment: z.number().or(z.nan()).optional(),
  clinicalHistoryReviewAmount: z.number().or(z.nan()).optional(),
  informedConsent: z.boolean(),
  departmentDirectedPermission: z.string().trim().max(200, 'Máximo 200 caracteres.'),
  hasEthicsCertificate: z.boolean(),
  ethicsCertificateId: z.string().trim().max(100, 'Máximo 100 caracteres.'),
  ethicsCertificateDate: z.string(),
  correctionComment: z.string().max(2000, 'Máximo 2000 caracteres.'),
})

export type ProtocolCorrectionFormValues = z.infer<typeof protocolCorrectionObjectSchema>

export interface ProtocolCorrectionSchemaContext {
  initial: ProtocolCorrectionFormValues
  initialModalityFee: number
  getModalityFee: (modalityId: string) => number | undefined
}

export function normalizeText(value: string): string {
  return value.trim().toUpperCase()
}

export function isExonerated(v: { isAmendment: boolean; isAgreement: boolean }): boolean {
  return v.isAmendment || v.isAgreement
}

export function receiptChanged(values: ProtocolCorrectionFormValues, initial: ProtocolCorrectionFormValues): boolean {
  return normalizeText(values.receiptType) !== normalizeText(initial.receiptType) ||
    normalizeText(values.reviewReceipt) !== normalizeText(initial.reviewReceipt)
}

export function clinicalHistoryChanged(values: ProtocolCorrectionFormValues, initial: ProtocolCorrectionFormValues): boolean {
  return isExonerated(values) !== isExonerated(initial) ||
    values.usesClinicalHistory !== initial.usesClinicalHistory ||
    values.requiresClinicalHistoryReview !== initial.requiresClinicalHistoryReview ||
    normalizeText(values.clinicalHistoryReceiptType) !== normalizeText(initial.clinicalHistoryReceiptType) ||
    normalizeText(values.clinicalHistoryReceiptNumber) !== normalizeText(initial.clinicalHistoryReceiptNumber)
}

export function paymentChanged(
  values: ProtocolCorrectionFormValues,
  initial: ProtocolCorrectionFormValues,
  modalityFee: number | undefined,
  initialModalityFee: number,
): boolean {
  return (isExonerated(initial) && !isExonerated(values)) ||
    (modalityFee !== undefined && modalityFee !== initialModalityFee)
}

export function createProtocolCorrectionSchema({ initial, initialModalityFee, getModalityFee }: ProtocolCorrectionSchemaContext) {
  return withProtocolFormNormalization(protocolCorrectionObjectSchema.superRefine((values, ctx) => {
    addAttachedDocumentsIssues(values, ctx)
    addLocationAndTeamIssues(values, ctx)

    if (values.isAgreement && !values.agreementId) {
      ctx.addIssue({ code: 'custom', path: ['agreementId'], message: 'Selecciona el convenio.' })
    }

    if (normalizeText(values.expedientNumber) !== normalizeText(initial.expedientNumber)) {
      const result = protocolFormObjectSchema.shape.expedientNumber.safeParse(values.expedientNumber)
      if (!result.success) {
        for (const issue of result.error.issues) {
          ctx.addIssue({ ...issue, path: ['expedientNumber'] })
        }
      }
    }

    if (!isExonerated(values)) {
      const changed = receiptChanged(values, initial)
      const hasType = Boolean(values.receiptType.trim())
      const hasNumber = Boolean(values.reviewReceipt.trim())
      const partial = hasType !== hasNumber
      if (changed || paymentChanged(values, initial, getModalityFee(values.modalityId), initialModalityFee) || partial) {
        if (!hasType) {
          ctx.addIssue({ code: 'custom', path: ['receiptType'], message: 'Selecciona boleta, factura o transferencia.' })
        }
        if (!hasNumber) {
          ctx.addIssue({ code: 'custom', path: ['reviewReceipt'], message: 'Ingresa el N° de comprobante.' })
        }
      }
      if (changed && hasType && hasNumber) {
        const message = comprobanteError(values.receiptType, values.reviewReceipt)
        if (message) ctx.addIssue({ code: 'custom', path: ['reviewReceipt'], message })
      }
    }

    if (values.usesClinicalHistory && values.requiresClinicalHistoryReview && !isExonerated(values)) {
      const hasType = Boolean(values.clinicalHistoryReceiptType.trim())
      const hasNumber = Boolean(values.clinicalHistoryReceiptNumber.trim())
      const partial = hasType !== hasNumber
      if (clinicalHistoryChanged(values, initial) || partial) {
        if (!hasType) {
          ctx.addIssue({ code: 'custom', path: ['clinicalHistoryReceiptType'], message: 'Selecciona el tipo de comprobante.' })
        }
        if (!hasNumber) {
          ctx.addIssue({ code: 'custom', path: ['clinicalHistoryReceiptNumber'], message: 'Ingresa el N° de comprobante.' })
        } else if (hasType) {
          const message = comprobanteError(values.clinicalHistoryReceiptType, values.clinicalHistoryReceiptNumber)
          if (message) ctx.addIssue({ code: 'custom', path: ['clinicalHistoryReceiptNumber'], message })
        }
      }
    }

    if (values.hasEthicsCertificate && (
      normalizeText(values.ethicsCertificateId) !== normalizeText(initial.ethicsCertificateId) ||
      values.ethicsCertificateDate !== initial.ethicsCertificateDate
    )) {
      const message = 'Si el protocolo cuenta con constancia ética, completa su N° o código y su fecha.'
      if (!values.ethicsCertificateId.trim()) {
        ctx.addIssue({ code: 'custom', path: ['ethicsCertificateId'], message })
      }
      if (!values.ethicsCertificateDate.trim()) {
        ctx.addIssue({ code: 'custom', path: ['ethicsCertificateDate'], message })
      }
    }
  }), {
    departmentDirectedPermission: '',
    hasEthicsCertificate: false,
    ethicsCertificateId: '',
    ethicsCertificateDate: '',
    correctionComment: '',
  })
}

/** Precarga la corrección conservando los datos históricos y las fechas del protocolo. */
export function protocolToCorrectionFormValues(protocol: Protocol): ProtocolCorrectionFormValues {
  return {
    ...protocolToAmendmentFormValues(protocol),
    attachedDocuments: (protocol.attachedDocuments ?? []).map((value) => ({ value })),
    expedientNumber: protocol.expedientNumber,
    receptionDate: protocol.receptionDate.slice(0, 10),
    isAmendment: protocol.isAmendment,
    originalProtocolId: protocol.originalProtocolId ?? '',
    isAgreement: protocol.isAgreement ?? Boolean(protocol.agreement),
    agreementId: protocol.agreement?.id ?? '',
    reviewPayment: protocol.reviewPayment ?? undefined,
    receiptType: protocol.receiptType ?? '',
    reviewReceipt: protocol.reviewReceipt ?? '',
    clinicalHistoryReviewAmount: protocol.clinicalHistoryReviewAmount ?? undefined,
    clinicalHistoryReceiptType: protocol.clinicalHistoryReceiptType ?? '',
    clinicalHistoryReceiptNumber: protocol.clinicalHistoryReceiptNumber ?? '',
    informedConsent: protocol.informedConsent,
    departmentDirectedPermission: protocol.departmentDirectedPermission ?? '',
    hasEthicsCertificate: protocol.hasEthicsCertificate,
    ethicsCertificateId: protocol.ethicsCertificateId ?? '',
    ethicsCertificateDate: protocol.ethicsCertificateDate?.slice(0, 10) ?? '',
    correctionComment: '',
  }
}
