import { mergeObservationGroups } from './observation-merge.ts'
import type { ObservationStatus, ResearcherProtocolReview } from '../../../types/entities.ts'

export const observationStates = {
  CREATED: { label: 'Creada', variant: 'outline' },
  PENDING_VERIFICATION: { label: 'Pendiente de verificación', variant: 'secondary' },
  IN_DISCHARGE: { label: 'En descargo', variant: 'secondary' },
  REJECTED: { label: 'Rechazada', variant: 'destructive' },
  CORRECTED: { label: 'Corregida', variant: 'default' },
} as const

/** El investigador ve CREATED como «Pendiente de subsanar»; personal y comité ven «Creada». */
export function observationStateLabel(status: ObservationStatus, audience: 'staff' | 'researcher'): string {
  if (audience === 'researcher' && status === 'CREATED') return 'Pendiente de subsanar'
  return observationStates[status].label
}

export function effectiveObservationStatus(observation: { status?: ObservationStatus; resolvedAt: string | null }): ObservationStatus {
  return observation.status ?? (observation.resolvedAt ? 'CORRECTED' : 'CREATED')
}
export function canRespondToObservation(observation: { status?: ObservationStatus; resolvedAt: string | null }) {
  return ['CREATED', 'REJECTED'].includes(effectiveObservationStatus(observation))
}
export function partitionObservations<T extends { status?: ObservationStatus; resolvedAt: string | null }>(observations: readonly T[]) {
  return {
    active: observations.filter(item => effectiveObservationStatus(item) !== 'CORRECTED'),
    history: observations.filter(item => effectiveObservationStatus(item) === 'CORRECTED'),
  }
}
export function initialProtocolTab(status: string, observationId?: string | null, tab?: string | null): 'information' | 'observations' | 'history' {
  if (observationId || ['OBSERVED', 'CIC_OBSERVED', 'CIEI_OBSERVED'].includes(status)) return 'observations'
  if (tab === 'observaciones') return 'observations'
  if (tab === 'informacion') return 'information'
  if (tab === 'historial') return 'history'
  return 'information'
}
export function hasSubmissionInReview(submissions: readonly { observations: readonly { status: string }[] }[]): boolean {
  return submissions.some(submission => submission.observations.some(observation => observation.status === 'IN_REVIEW'))
}

export type PendingCorrectionSummary = {
  /** Observaciones activas que el investigador todavía no respondió. */
  unanswered: number
  /** Observaciones pendientes ya enviadas a revisión o en descargo. */
  inReview: number
  total: number
  /** Todas las observaciones pendientes están en revisión o descargo. */
  complete: boolean
}

/** Separa las observaciones activas entre respondidas (en revisión) y todavía pendientes. */
export function pendingCorrectionSummary(
  observations: readonly { status?: ObservationStatus; resolvedAt: string | null }[],
): PendingCorrectionSummary {
  let unanswered = 0
  let inReview = 0
  for (const observation of observations) {
    const status = effectiveObservationStatus(observation)
    if (status === 'CORRECTED') continue
    if (status === 'CREATED' || status === 'REJECTED') unanswered += 1
    else inReview += 1
  }
  return { unanswered, inReview, total: unanswered + inReview, complete: unanswered === 0 && inReview > 0 }
}

/** Aviso del recorrido: completo solo si ya no quedan observaciones sin responder. */
export function pendingCorrectionMessage(summary: PendingCorrectionSummary, committee: string): string | null {
  if (summary.unanswered > 0) {
    return summary.unanswered === 1
      ? 'Enviaste parte de la subsanación. Te falta 1 observación por responder.'
      : `Enviaste parte de la subsanación. Te faltan ${summary.unanswered} observaciones por responder.`
  }
  if (summary.inReview > 0) {
    return `Tu subsanación fue enviada. El ${committee} la está verificando; no necesitas hacer nada por ahora.`
  }
  return null
}

export function protocolObservationItems(reviews: readonly ResearcherProtocolReview[]) {
  return reviews.filter(review => review.outcome === 'OBSERVED').flatMap(review =>
    mergeObservationGroups(review.observations.map(observation => ({ ...observation, groupId: observation.groupId ? `${observation.groupId}-${effectiveObservationStatus(observation)}` : null }))).map(observation => ({ ...observation, review })))
}
