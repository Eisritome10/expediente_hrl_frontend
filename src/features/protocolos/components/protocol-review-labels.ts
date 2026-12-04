import type { Committee, ReviewOutcome } from '@/types/entities'

export const COMMITTEE_NAMES: Record<Committee, string> = {
  CIC: 'Comité de Investigación Científica (CIC)',
  CIEI: 'Comité de Ética en Investigación',
}

export const OUTCOME_LABELS: Record<ReviewOutcome, { label: string; tone: 'warning' | 'success' | 'info' }> = {
  OBSERVED: { label: 'Observado', tone: 'warning' },
  APPROVED: { label: 'Aprobado', tone: 'info' },
  FINALIZED: { label: 'Finalizado con aprobación ética', tone: 'success' },
}

export function formatReviewDate(iso: string) {
  return new Date(iso).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' })
}

/** Fecha y hora del informe en es-PE, siempre en la zona horaria de Perú. */
export function formatReportDateTime(iso: string) {
  return new Date(iso).toLocaleString('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/Lima',
  })
}

/** Etiqueta compartida del informe de observaciones con su fecha y hora. */
export function reviewReportTitle(file: { committee: Committee | null; createdAt: string }) {
  const label = file.committee ? `Informe de observaciones · ${file.committee}` : 'Informe de observaciones'
  return `${label} · ${formatReportDateTime(file.createdAt)}`
}
