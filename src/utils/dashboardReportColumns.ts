import { PROTOCOL_STAGE_CONFIG } from '@/features/protocolos/components/protocol-status'
import type { DashboardReportProtocol } from '@/api/protocols'
import type { RiskLevel } from '@/types/entities'

type CellValue = string | number | null

// Secuencia y encabezados de la hoja "2026" del registro manual de Investigación.
// Mantener el orden y el texto: es lo que el área reconoce (US #37).
export const DETAIL_COLUMNS: { header: string; width: number; value: (row: DashboardReportProtocol) => CellValue }[] = [
  { header: 'No EXPEDIENTE', width: 18, value: (r) => r.expedientNumber },
  { header: 'INVESTIGADOR', width: 32, value: (r) => r.principalInvestigator },
  { header: 'ASESOR', width: 32, value: (r) => orNo(r.advisors.join(', ')) },
  { header: 'NOMBRE DEL PROYECTO DE INVESTIGACION', width: 60, value: (r) => r.title },
  { header: 'MODALIDAD', width: 16, value: (r) => r.modality },
  { header: 'DISEÑO ESTUDIO', width: 36, value: (r) => r.studyDesign },
  { header: 'Lugar ejecución', width: 24, value: (r) => r.executionLocation },
  { header: 'INSTITUCIONAL (SI/NO)', width: 14, value: (r) => yesNo(r.isInstitutional) },
  { header: 'DEPARTAMENTO DIRIGIDO PERMISO', width: 34, value: (r) => r.directedDepartments.join(', ') },
  { header: 'UNIVERSIDAD/INSTITUCION', width: 30, value: (r) => r.institution },
  { header: 'FACULTAD', width: 24, value: (r) => r.faculty },
  { header: 'PROPOSITO DE REVISION', width: 36, value: (r) => r.reviewPurpose },
  { header: 'FECHA REVISION', width: 14, value: (r) => formatDate(r.reviewDate) },
  { header: 'TIPO DE VOUCHER', width: 14, value: (r) => r.receiptType },
  { header: 'N° VOUCHER DE REVISION DE PROTOCOLO', width: 22, value: (r) => r.reviewReceipt },
  { header: 'COSTO DE REVISION DE PROTOCOLO', width: 16, value: (r) => r.reviewPayment },
  { header: 'LINEA INVESTIGACION HRL', width: 36, value: (r) => r.hrlResearchLine },
  { header: 'LINEA INVESTIGACION META 2030', width: 36, value: (r) => r.meta2030ResearchLine },
  { header: 'OBSERVACION DEL CIC', width: 14, value: (r) => yesNo(r.cicObserved) },
  { header: 'ESPECIFICAR (observación CIC)', width: 40, value: (r) => r.cicObservations.join('; ') },
  { header: 'OBSERVACION DEL CIC SUBSANADA', width: 16, value: (r) => yesNoOrEmpty(r.cicObservationsCorrected) },
  { header: 'ENMIENDA?', width: 12, value: (r) => yesNo(r.isAmendment) },
  { header: 'TIENE CONSTANCIA ETICA?', width: 14, value: (r) => yesNo(r.hasEthicsCertificate) },
  { header: 'ID CONST ETICA (ID-X-CIEI-2026)', width: 22, value: (r) => r.ethicsCertificateId },
  { header: 'CATALOGADO - RIESGO', width: 18, value: (r) => (r.riskLevel ? riskLabels[r.riskLevel] : null) },
  { header: 'TIPO DE REVISION', width: 24, value: (r) => r.reviewType ?? '' },
  { header: 'FECHA DE CONSTANCIA', width: 14, value: (r) => formatDate(r.ethicsCertificateDate) },
  { header: 'CONSENTIMIENTO INFORMADO', width: 14, value: (r) => yesNo(r.informedConsent) },
  { header: 'OBSERVACION DEL CIEI', width: 14, value: (r) => yesNo(r.cieiObserved) },
  { header: 'ESPECIFICAR (observación CIEI)', width: 40, value: (r) => r.cieiObservations.join('; ') },
  { header: 'OBSERVACION CIEI SUBSANADA', width: 16, value: (r) => yesNoOrEmpty(r.cieiObservationsCorrected) },
  { header: 'REQUIERE REVISION DE HC DE ESTADISTICA?', width: 18, value: (r) => yesNo(r.requiresClinicalHistoryReview) },
  { header: 'TIPO DE VOUCHER DE REVISION DE HC', width: 18, value: (r) => r.clinicalHistoryReceiptType },
  { header: 'N° VOUCHER DE REVISION DE HC', width: 22, value: (r) => r.clinicalHistoryReceiptNumber },
  { header: 'COSTO DE REVISION DE HC', width: 16, value: (r) => r.clinicalHistoryReviewAmount },
  { header: 'COSTO TOTAL', width: 14, value: (r) => r.totalCost },
  { header: 'DNI (del investigador principal)', width: 14, value: (r) => r.dni },
  { header: 'CELULAR', width: 14, value: (r) => r.phone },
  { header: 'CORREO', width: 30, value: (r) => r.email },
  { header: 'ESTADO', width: 20, value: (r) => PROTOCOL_STAGE_CONFIG[r.stage].label },
]

// Columnas con importes, para darles formato numérico.
export const MONEY_HEADERS = new Set([
  'COSTO DE REVISION DE PROTOCOLO',
  'COSTO DE REVISION DE HC',
  'COSTO TOTAL',
])

const riskLabels: Record<RiskLevel, string> = {
  NO_RISK: 'SIN RIESGO',
  MINIMAL_RISK: 'RIESGO MINIMO',
  MODERATE_RISK: 'RIESGO MODERADO',
  HIGH_RISK: 'RIESGO ALTO',
}

function yesNo(value: boolean): string {
  return value ? 'SI' : 'NO'
}

// Sin observación no hay nada que subsanar: la celda queda vacía, como en el registro manual.
function yesNoOrEmpty(value: boolean | null): string | null {
  return value === null ? null : yesNo(value)
}

function orNo(value: string): string {
  return value === '' ? 'NO' : value
}

function formatDate(value: string | null): string | null {
  if (!value) return null
  const [year, month, day] = value.split('-')
  return year && month && day ? `${day}/${month}/${year}` : value
}
