import type { StepProgressUnits } from '@/components/shared/form-stepper-progress'
import { comprobanteError, NUMERO_EXPEDIENTE_PATTERN } from '@/lib/comprobante'
import {
  ATTACHED_DOCUMENT_MAX_LENGTH,
  normalizeAlnum,
  type ProtocolFormValues,
  type ProtocolStepKey,
} from '@/features/protocolos/schemas/protocol.schema'

export type CaptureStepKey = Exclude<ProtocolStepKey, 'resumen'>

export interface WizardProgressOptions {
  maxStepReached: number
  attachmentFiles: readonly (unknown | null)[]
}

function hasText(value: string | undefined | null): boolean {
  return Boolean(value && value.trim().length > 0)
}

function addUnit(units: StepProgressUnits, completed: boolean) {
  units.total += 1
  if (completed) units.done += 1
}

function addOptionalUnit(units: StepProgressUnits, present: boolean) {
  if (!present) return
  units.total += 1
  units.done += 1
}

/**
 * Calcula unidades completadas vs totales por cada paso de captura del wizard.
 * Cada campo obligatorio aporta +1 al total y +1 al completado al validarse;
 * cada campo opcional agregado aporta +1/+1 para reflejar crecimiento inmediato
 * sin impedir llegar al 100% cuando se omiten opcionales.
 */
export function computeProtocolWizardFieldProgress(
  values: ProtocolFormValues,
  options: WizardProgressOptions,
): Record<CaptureStepKey, StepProgressUnits> {
  const tipo: StepProgressUnits = { done: 0, total: 0 }
  addUnit(tipo, !values.isAmendment || hasText(values.originalProtocolId))

  const expediente: StepProgressUnits = { done: 0, total: 0 }
  const expedientValid = NUMERO_EXPEDIENTE_PATTERN.test(values.expedientNumber.trim())
  addUnit(expediente, expedientValid)
  addUnit(expediente, hasText(values.receptionDate))
  if (!values.isInstitutional) {
    const locationValid =
      hasText(values.executionLocation) &&
      values.executionLocation.trim().length <= 255 &&
      !normalizeAlnum(values.executionLocation).includes('hospitalregional')
    addUnit(expediente, locationValid)
  }
  addUnit(expediente, hasText(values.title) && values.title.trim().length <= 500)
  addUnit(expediente, hasText(values.studyDesign) && values.studyDesign.trim().length <= 500)
  addUnit(expediente, hasText(values.hrlResearchLineId))
  addUnit(expediente, hasText(values.meta2030ResearchLineId))
  addOptionalUnit(expediente, values.isInstitutional && values.destinationIds.length > 0)

  const equipoInstitucion: StepProgressUnits = { done: 0, total: 0 }
  const principal = values.principalInvestigatorId
  addUnit(equipoInstitucion, hasText(principal))
  const hasTeamOverlap =
    (hasText(principal) && (values.coinvestigatorIds.includes(principal) || values.advisorIds.includes(principal))) ||
    values.coinvestigatorIds.some((id) => values.advisorIds.includes(id))
  if (!hasTeamOverlap) {
    addOptionalUnit(equipoInstitucion, values.coinvestigatorIds.length > 0)
    addOptionalUnit(equipoInstitucion, values.advisorIds.length > 0)
  } else {
    addUnit(equipoInstitucion, false)
  }
  addOptionalUnit(equipoInstitucion, hasText(values.institutionId))
  addOptionalUnit(equipoInstitucion, hasText(values.institutionId) && hasText(values.facultyId))

  const pagoTecnicas: StepProgressUnits = { done: 0, total: 0 }
  addUnit(pagoTecnicas, hasText(values.reviewPurpose) && values.reviewPurpose.trim().length <= 255)
  addUnit(pagoTecnicas, hasText(values.modalityId))
  const exonerado = values.isAmendment || values.isAgreement
  if (values.isAgreement) {
    addUnit(pagoTecnicas, hasText(values.agreementId))
  } else if (!values.isAmendment) {
    addUnit(pagoTecnicas, hasText(values.receiptType))
    const validReceipt =
      hasText(values.reviewReceipt) &&
      (!values.receiptType || comprobanteError(values.receiptType, values.reviewReceipt) === null)
    addUnit(pagoTecnicas, validReceipt)
  }
  if (values.usesClinicalHistory && values.requiresClinicalHistoryReview && !exonerado) {
    addUnit(pagoTecnicas, hasText(values.clinicalHistoryReceiptType))
    const validHcReceipt =
      hasText(values.clinicalHistoryReceiptNumber) &&
      (!values.clinicalHistoryReceiptType ||
        comprobanteError(values.clinicalHistoryReceiptType, values.clinicalHistoryReceiptNumber) === null)
    addUnit(pagoTecnicas, validHcReceipt)
  }
  addOptionalUnit(pagoTecnicas, values.informedConsent)
  addOptionalUnit(pagoTecnicas, values.usesClinicalHistory)
  addOptionalUnit(pagoTecnicas, values.usesClinicalHistory && values.requiresClinicalHistoryReview)
  addOptionalUnit(pagoTecnicas, values.usesClinicalHistory && values.goodPracticesCertificate)

  const documentos: StepProgressUnits = { done: 0, total: 0 }
  const rowCount = Math.max(values.attachedDocuments.length, options.attachmentFiles.length)
  for (let i = 0; i < rowCount; i += 1) {
    const trimmed = values.attachedDocuments[i]?.value.trim() ?? ''
    const validName = hasText(trimmed) && trimmed.length <= ATTACHED_DOCUMENT_MAX_LENGTH
    addUnit(documentos, validName && Boolean(options.attachmentFiles[i]))
  }
  if (documentos.total === 0) {
    // Antes de llegar al Paso 5 no regala el avance de esa sección; al visitarla queda lista.
    addUnit(documentos, options.maxStepReached >= 4)
  }

  return { tipo, expediente, equipoInstitucion, pagoTecnicas, documentos }
}

/**
 * El indicador no muestra 100% antes de completar el último paso: en los pasos
 * de captura se conserva 99% aunque sus campos ya estén completos.
 */
export function clampWizardProgressPercent(percent: number, isLastStep: boolean): number {
  return percent === 100 && !isLastStep ? 99 : percent
}
