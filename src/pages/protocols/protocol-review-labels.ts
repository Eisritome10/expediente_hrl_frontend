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
