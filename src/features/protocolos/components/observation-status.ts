import type { CorrectionSubmission } from '../../../types/entities.ts'
import { mergeObservationGroups, type MergeableObservation } from './observation-merge.ts'
import { OBSERVATION_STATUS_LABELS, REJECTION_VOCABULARY } from './protocol-review-labels.ts'

export const attemptLabels = OBSERVATION_STATUS_LABELS
export const pendingAfterRejectionLabel = REJECTION_VOCABULARY.pending

/** Último rechazo vigente: un reenvío en revisión o una aceptación posterior lo ocultan. */
export function latestRejection(
  observationId: string | null,
  submissions: readonly CorrectionSubmission[],
): { decidedAt: string | null; reviewerName: string | null; comment: string | null; reportFileId: string | null } | null {
  if (observationId === null) return null
  const attempts = submissions.flatMap(submission => submission.observations
    .filter(observation => observation.id === observationId)
    .map(observation => ({ submission, observation })))
  const bySubmission = (a: typeof attempts[number], b: typeof attempts[number]) =>
    a.submission.createdAt.localeCompare(b.submission.createdAt) || a.submission.id.localeCompare(b.submission.id)
  const decisionDate = (attempt: typeof attempts[number]) => attempt.observation.reviewedAt ?? attempt.submission.createdAt
  const latest = [...attempts].sort((a, b) => bySubmission(b, a))[0]
  if (latest?.observation.status === 'ACCEPTED') return null
  const rejected = attempts.filter(attempt => attempt.observation.status === 'REJECTED')
    .sort((a, b) => decisionDate(b).localeCompare(decisionDate(a)) || b.submission.id.localeCompare(a.submission.id))[0]
  if (!rejected) return null
  if (attempts.some(attempt =>
    (attempt.observation.status === 'IN_REVIEW' || attempt.observation.status === 'ACCEPTED')
    && (bySubmission(attempt, rejected) > 0
      || (attempt.observation.status === 'ACCEPTED' && decisionDate(attempt) > decisionDate(rejected))))) return null
  return {
    decidedAt: rejected.observation.reviewedAt ?? rejected.submission.createdAt,
    reviewerName: rejected.observation.reviewerName ?? null,
    comment: rejected.observation.reviewComment ?? null,
    reportFileId: rejected.observation.report?.id ?? null,
  }
}

export function observationStatus(id: string | null, resolvedAt: string | null, submissions: readonly CorrectionSubmission[]) {
  if (resolvedAt) return 'ACCEPTED' as const
  const attempts = submissions.filter(s => s.observations.some(o => o.id === id)).sort((a,b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id))
  const latest = attempts[0]?.observations.find(o => o.id === id)
  return latest?.status === 'IN_REVIEW' ? 'IN_REVIEW' as const : 'REJECTED' as const
}

/** Separa las observaciones abiertas: pendientes de corrección frente a las que ya están en revisión. */
export function countPendingCorrections(
  observations: readonly (Pick<MergeableObservation, 'id' | 'resolvedAt'> & Partial<MergeableObservation> & { members?: readonly MergeableObservation[] })[],
  submissions: readonly CorrectionSubmission[],
): { pending: number; inReview: number } {
  let pending = 0
  let inReview = 0
  const groups = mergeObservationGroups(observations.flatMap(observation =>
    observation.members ?? [{ ...observation, text: observation.text ?? '' }]))
  for (const observation of groups) {
    if (observation.resolvedAt) continue
    const id = observation.members.find(member => member.id)?.id
    if (id && observationStatus(id, observation.resolvedAt, submissions) === 'IN_REVIEW') inReview += 1
    else pending += 1
  }
  return { pending, inReview }
}
