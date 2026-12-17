import type { Committee, ReviewOutcome } from '../../../types/entities.ts'
import { formatDateOnly, formatInstant } from '../../../lib/date-format.ts'

export const OBSERVATION_STATUS_LABELS = {
  IN_REVIEW: 'En revisión',
  ACCEPTED: 'Aceptada',
  REJECTED: 'Rechazada',
  SUPERSEDED: 'Intento anterior',
} as const

export const REJECTION_VOCABULARY = {
  pending: 'Requiere nueva corrección',
  correctAgain: 'Subsanar de nuevo',
  acceptDecision: 'Aceptar (queda corregido)',
  rejectDecision: 'Rechazar (requiere nueva corrección)',
  notApplied: 'No aplicado: requiere nueva corrección',
} as const

export const COMMITTEE_NAMES: Record<Committee, string> = {
  CIC: 'Comité de Investigación Científica (CIC)',
  CIEI: 'Comité de Ética en Investigación',
}

export const OUTCOME_LABELS: Record<ReviewOutcome, { label: string; tone: 'warning' | 'success' | 'info' }> = {
  OBSERVED: { label: 'Observado', tone: 'warning' },
  APPROVED: { label: 'Aprobado', tone: 'info' },
  FINALIZED: { label: 'Finalizado con aprobación ética', tone: 'success' },
}

/** Fechas de tarjetas y detalles en la zona horaria de Perú. */
export function formatReviewDate(iso: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(iso) ? formatDateOnly(iso) : formatInstant(iso)
}

export function formatReportDateTime(iso: string) {
  return formatInstant(iso, 'datetime')
}

/** Etiqueta compartida del informe de observaciones con su fecha y hora. */
export function reviewReportTitle(file: { committee: Committee | null; createdAt: string }) {
  const label = file.committee ? `Informe de observaciones · ${file.committee}` : 'Informe de observaciones'
  return `${label} · ${formatReportDateTime(file.createdAt)}`
}
