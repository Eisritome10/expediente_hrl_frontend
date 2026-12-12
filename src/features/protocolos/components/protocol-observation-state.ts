import { mergeObservationGroups } from './observation-merge.ts'
import type { ObservationStatus, ResearcherProtocolReview } from '../../../types/entities.ts'

export const observationStates = {
  CREATED: { label: 'Creada', variant: 'outline' },
  PENDING_VERIFICATION: { label: 'Pendiente de verificación', variant: 'secondary' },
  IN_DISCHARGE: { label: 'En descargo', variant: 'secondary' },
  REJECTED: { label: 'Rechazada', variant: 'destructive' },
  CORRECTED: { label: 'Corregida', variant: 'default' },
} as const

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

export function protocolObservationItems(reviews: readonly ResearcherProtocolReview[]) {
  return reviews.filter(review => review.outcome === 'OBSERVED').flatMap(review =>
    mergeObservationGroups(review.observations.map(observation => ({ ...observation, groupId: observation.groupId ? `${observation.groupId}-${effectiveObservationStatus(observation)}` : null }))).map(observation => ({ ...observation, review })))
}
