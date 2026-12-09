import type { AppliedProtocolFieldChange, UpdateProtocolInput } from '@/types/entities'
import { RECEIPT_TYPE_LABELS } from '@/lib/comprobante'
import type { ProtocolCorrectionFormValues } from '@/features/protocolos/schemas/protocol-correction.schema'

export interface ProtocolPatchCatalogNames {
  researchLines: ReadonlyMap<string, string>
  modalities: ReadonlyMap<string, string>
  institutions: ReadonlyMap<string, string>
  faculties: ReadonlyMap<string, string>
  agreements: ReadonlyMap<string, string>
  researchers: ReadonlyMap<string, string>
  destinations: ReadonlyMap<string, string>
}

function fmtBool(value: boolean): string {
  return value ? 'Sí' : 'No'
}

function fmtMoney(value: number | null | undefined): string {
  return value === null || value === undefined || Number.isNaN(value)
    ? 'Sin registro'
    : `S/ ${value.toFixed(2)}`
}

function fmtText(value: string | null | undefined, fallback = 'Sin especificar'): string {
  const trimmed = value?.trim()
  return trimmed ? trimmed : fallback
}

function mapList(ids: readonly string[], map: ReadonlyMap<string, string>, emptyLabel = 'Ninguno'): string {
  if (ids.length === 0) return emptyLabel
  return ids
    .map((id) => map.get(id) ?? id)
    .sort((a, b) => a.localeCompare(b, 'es'))
    .join(', ')
}

export function stripEmptyProtocolPatch(patch: UpdateProtocolInput): UpdateProtocolInput | undefined {
  const cleaned: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(patch)) {
    if (key === 'correctionComment' || key === 'observationId') continue
    if (value !== undefined) cleaned[key] = value
  }
  return Object.keys(cleaned).length > 0 ? (cleaned as UpdateProtocolInput) : undefined
}

/** Genera una vista previa legible (Antes -> Después) de los campos modificados en el formulario. */
export function previewAppliedProtocolChanges(
  patch: UpdateProtocolInput | undefined,
  initial: ProtocolCorrectionFormValues,
  values: ProtocolCorrectionFormValues,
  catalogs: ProtocolPatchCatalogNames,
): AppliedProtocolFieldChange[] {
  if (!patch) return []
  const changes: AppliedProtocolFieldChange[] = []
  const add = (field: string, label: string, previousDisplay: string, nextDisplay: string) => {
    if (previousDisplay !== nextDisplay) {
      changes.push({ field, label, previousDisplay, nextDisplay })
    }
  }

  if (patch.expedientNumber !== undefined) add('expedientNumber', 'N° de expediente', initial.expedientNumber, values.expedientNumber.trim())
  if (patch.receptionDate !== undefined) add('receptionDate', 'Fecha de recepción', initial.receptionDate || 'Sin fecha', values.receptionDate || 'Sin fecha')
  if (patch.title !== undefined) add('title', 'Título del proyecto', initial.title.trim(), values.title.trim())
  if (patch.studyDesign !== undefined) add('studyDesign', 'Diseño del estudio', initial.studyDesign.trim().toUpperCase(), values.studyDesign.trim().toUpperCase())
  if (patch.hrlResearchLineId !== undefined) {
    add('hrlResearchLineId', 'Línea de investigación HRL', catalogs.researchLines.get(initial.hrlResearchLineId) ?? initial.hrlResearchLineId, catalogs.researchLines.get(values.hrlResearchLineId) ?? values.hrlResearchLineId)
  }
  if (patch.meta2030ResearchLineId !== undefined) {
    add('meta2030ResearchLineId', 'Línea de investigación Meta 2030', catalogs.researchLines.get(initial.meta2030ResearchLineId) ?? initial.meta2030ResearchLineId, catalogs.researchLines.get(values.meta2030ResearchLineId) ?? values.meta2030ResearchLineId)
  }
  if (patch.isInstitutional !== undefined) add('isInstitutional', 'Estudio institucional', fmtBool(initial.isInstitutional), fmtBool(values.isInstitutional))
  if (patch.executionLocation !== undefined) add('executionLocation', 'Lugar de ejecución', initial.executionLocation.trim(), values.executionLocation.trim())
  if (patch.destinationIds !== undefined) add('destinationIds', 'Servicios / destinos', mapList(initial.destinationIds, catalogs.destinations), mapList(values.destinationIds, catalogs.destinations))
  if (patch.principalInvestigatorId !== undefined) {
    add('principalInvestigatorId', 'Investigador principal', catalogs.researchers.get(initial.principalInvestigatorId) ?? initial.principalInvestigatorId, catalogs.researchers.get(values.principalInvestigatorId) ?? values.principalInvestigatorId)
  }
  if (patch.coinvestigatorIds !== undefined) add('coinvestigatorIds', 'Coinvestigadores', mapList(initial.coinvestigatorIds, catalogs.researchers), mapList(values.coinvestigatorIds, catalogs.researchers))
  if (patch.advisorIds !== undefined) add('advisorIds', 'Asesores', mapList(initial.advisorIds, catalogs.researchers), mapList(values.advisorIds, catalogs.researchers))
  if (patch.institutionId !== undefined) {
    add('institutionId', 'Institución', initial.institutionId ? (catalogs.institutions.get(initial.institutionId) ?? initial.institutionId) : 'Sin institución', values.institutionId ? (catalogs.institutions.get(values.institutionId) ?? values.institutionId) : 'Sin institución')
  }
  if (patch.facultyId !== undefined) {
    add('facultyId', 'Facultad', initial.facultyId ? (catalogs.faculties.get(initial.facultyId) ?? initial.facultyId) : 'Sin facultad', values.facultyId ? (catalogs.faculties.get(values.facultyId) ?? values.facultyId) : 'Sin facultad')
  }
  if (patch.modalityId !== undefined) {
    add('modalityId', 'Modalidad', catalogs.modalities.get(initial.modalityId) ?? initial.modalityId, catalogs.modalities.get(values.modalityId) ?? values.modalityId)
  }
  if (patch.reviewPurpose !== undefined) add('reviewPurpose', 'Propósito de revisión', fmtText(initial.reviewPurpose), fmtText(values.reviewPurpose.toUpperCase()))
  if (patch.agreementId !== undefined) {
    const prevAgr = initial.isAgreement && initial.agreementId ? (catalogs.agreements.get(initial.agreementId) ?? initial.agreementId) : 'Sin convenio'
    const nextAgr = values.isAgreement && values.agreementId ? (catalogs.agreements.get(values.agreementId) ?? values.agreementId) : 'Sin convenio'
    add('agreementId', 'Convenio', prevAgr, nextAgr)
  }
  if (patch.reviewPayment !== undefined) add('reviewPayment', 'Pago de revisión', fmtMoney(initial.reviewPayment), fmtMoney(patch.reviewPayment))
  if (patch.receiptType !== undefined) add('receiptType', 'Tipo de comprobante de revisión', RECEIPT_TYPE_LABELS[initial.receiptType] ?? fmtText(initial.receiptType, 'Sin comprobante'), RECEIPT_TYPE_LABELS[patch.receiptType ?? ''] ?? fmtText(patch.receiptType, 'Sin comprobante'))
  if (patch.reviewReceipt !== undefined) add('reviewReceipt', 'N° de comprobante de revisión', fmtText(initial.reviewReceipt, 'Sin número'), fmtText(patch.reviewReceipt, 'Sin número'))
  if (patch.usesClinicalHistory !== undefined) add('usesClinicalHistory', 'Uso de historias clínicas', fmtBool(initial.usesClinicalHistory), fmtBool(values.usesClinicalHistory))
  if (patch.requiresClinicalHistoryReview !== undefined) add('requiresClinicalHistoryReview', 'Revisión de HC por estadística', fmtBool(initial.requiresClinicalHistoryReview), fmtBool(values.requiresClinicalHistoryReview))
  if (patch.clinicalHistoryReviewAmount !== undefined) add('clinicalHistoryReviewAmount', 'Monto de revisión de HC', fmtMoney(initial.clinicalHistoryReviewAmount), fmtMoney(patch.clinicalHistoryReviewAmount))
  if (patch.clinicalHistoryReceiptType !== undefined) add('clinicalHistoryReceiptType', 'Tipo de comprobante de HC', RECEIPT_TYPE_LABELS[initial.clinicalHistoryReceiptType] ?? fmtText(initial.clinicalHistoryReceiptType, 'Sin comprobante'), RECEIPT_TYPE_LABELS[patch.clinicalHistoryReceiptType ?? ''] ?? fmtText(patch.clinicalHistoryReceiptType, 'Sin comprobante'))
  if (patch.clinicalHistoryReceiptNumber !== undefined) add('clinicalHistoryReceiptNumber', 'N° de comprobante de HC', fmtText(initial.clinicalHistoryReceiptNumber, 'Sin número'), fmtText(patch.clinicalHistoryReceiptNumber, 'Sin número'))
  if (patch.goodPracticesCertificate !== undefined) add('goodPracticesCertificate', 'Certificado de buenas prácticas', fmtBool(initial.goodPracticesCertificate), fmtBool(values.goodPracticesCertificate))
  if (patch.informedConsent !== undefined) add('informedConsent', 'Consentimiento informado', fmtBool(initial.informedConsent), fmtBool(values.informedConsent))
  if (patch.departmentDirectedPermission !== undefined) add('departmentDirectedPermission', 'Permiso dirigido a departamento', fmtText(initial.departmentDirectedPermission, 'Ninguno'), fmtText(patch.departmentDirectedPermission, 'Ninguno'))
  if (patch.ethicsCertificateId !== undefined) add('ethicsCertificateId', 'N° de constancia ética histórica', fmtText(initial.ethicsCertificateId, 'Sin constancia'), fmtText(patch.ethicsCertificateId, 'Sin constancia'))
  if (patch.ethicsCertificateDate !== undefined) add('ethicsCertificateDate', 'Fecha de constancia ética histórica', fmtText(initial.ethicsCertificateDate, 'Sin fecha'), fmtText(values.ethicsCertificateDate, 'Sin fecha'))
  if (patch.attachedDocuments !== undefined) {
    const prevDocs = initial.attachedDocuments.map((d) => d.value.trim().toUpperCase()).filter(Boolean)
    const nextDocs = values.attachedDocuments.map((d) => d.value.trim().toUpperCase()).filter(Boolean)
    add('attachedDocuments', 'Documentos adjuntados', prevDocs.length ? prevDocs.join(', ') : 'Ninguno', nextDocs.length ? nextDocs.join(', ') : 'Ninguno')
  }

  return changes
}
