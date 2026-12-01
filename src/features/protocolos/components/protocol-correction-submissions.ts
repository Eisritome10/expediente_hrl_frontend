import type { CorrectionSubmission, ProtocolFile, ProtocolStatus, ProtocolReviewObservation, SubmissionObservation } from '@/types/entities'
import type { ProtocolFilesScope } from '@/api/protocol-files'
import type { UserRole } from '@/types/auth'
import { observationStatus } from './observation-status.ts'

export function registrationObservations<T extends { committee: string; outcome: string; observations: ProtocolReviewObservation[] }>(
  protocolStatus: ProtocolStatus | undefined,
  reviews: readonly T[],
  submissions: readonly CorrectionSubmission[],
) {
  const committee = protocolStatus === 'CIC_OBSERVED' ? 'CIC' : protocolStatus === 'CIEI_OBSERVED' ? 'CIEI' : null
  const pending = reviews.filter(review => committee !== null && review.committee === committee && review.outcome === 'OBSERVED')
    .flatMap(review => review.observations.filter(observation => !observation.resolvedAt))
  const registrable = pending.flatMap(observation => observation.id && observationStatus(observation.id, observation.resolvedAt, submissions) !== 'IN_REVIEW'
    ? [{ ...observation, id: observation.id }] : [])
  return { pending, registrable }
}

export function registrationSelection(selected: readonly string[], available: readonly { id: string }[], pending: readonly { id?: string | null }[]) {
  const availableIds = new Set(available.map(observation => observation.id))
  const stale = selected.some(id => !availableIds.has(id))
  return {
    stale,
    coversAll: !stale && pending.length > 0 && pending.every(observation => Boolean(observation.id && selected.includes(observation.id))),
  }
}

export function isReviewDialogLocked(uploadingReport: boolean, busy: boolean, report: File | null) {
  return uploadingReport || (busy && report !== null)
}

export function reportForReviewAction(action: 'observe' | 'approve', report: File | null) {
  return action === 'observe' ? report : null
}

export function effectiveCorrectionObservationId(items: readonly { observationId?: string }[], observationId: string | undefined) {
  const selectableItems = items.filter((item) => item.observationId)
  return items.length === 0 ? observationId
    : observationId !== undefined ? items.find((item) => item.observationId === observationId)?.observationId
      : selectableItems.length === 1 ? selectableItems[0].observationId : undefined
}

export function canReviewCorrectionSubmission(
  scope: ProtocolFilesScope,
  observation: Pick<SubmissionObservation, 'status' | 'resolvedAt' | 'committee'>,
  protocolStatus: ProtocolStatus | undefined,
  roles: readonly (UserRole | null | undefined)[],
) {
  return scope === 'staff' && observation.status === 'IN_REVIEW' && !observation.resolvedAt && protocolStatus === `${observation.committee}_OBSERVED` && (roles.includes('SUPERADMIN') || roles.includes(observation.committee))
}

export function canMarkCorrected(
  protocolStatus: ProtocolStatus | undefined,
  roles: readonly (UserRole | null | undefined)[],
) {
  const committee = protocolStatus === 'CIC_OBSERVED' ? 'CIC' : protocolStatus === 'CIEI_OBSERVED' ? 'CIEI' : null
  return committee !== null && (roles.includes('SUPERADMIN') || roles.includes(committee))
}

export function canRegisterCorrection(
  protocolStatus: ProtocolStatus | undefined,
  roles: readonly (UserRole | null | undefined)[],
) {
  return canMarkCorrected(protocolStatus, roles)
    || ((protocolStatus === 'CIC_OBSERVED' || protocolStatus === 'CIEI_OBSERVED') && roles.includes('ADMIN'))
}

export function reviewableObservations(
  scope: ProtocolFilesScope,
  submission: Pick<CorrectionSubmission, 'observations'>,
  protocolStatus: ProtocolStatus | undefined,
  roles: readonly (UserRole | null | undefined)[],
) {
  return submission.observations.filter((observation) => canReviewCorrectionSubmission(scope, observation, protocolStatus, roles))
}

export const correctionSubmissionOriginLabels: Record<CorrectionSubmission['origin'], string> = {
  RESEARCHER: 'Enviada por el investigador',
  STAFF: 'Registrada por personal',
}

export function sortCorrectionSubmissions(submissions: readonly CorrectionSubmission[]) {
  return [...submissions].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
}

export function filterCorrectionSubmissions(submissions: readonly CorrectionSubmission[], observationId: string | null | undefined) {
  return observationId ? sortCorrectionSubmissions(submissions.filter((submission) => submission.observations.some((observation) => observation.id === observationId))) : []
}

export function reviewReportAction(files: readonly ProtocolFile[], reviewId: string) {
  return files.some((file) => file.current && file.kind === 'REVIEW_REPORT' && file.reviewId === reviewId)
    ? 'Reemplazar informe' : 'Adjuntar informe'
}

export async function createReviewWithReport<T extends { id: string; outcome: string }, F>({ create, file, upload }: {
  create: () => Promise<T>
  file: F | null
  upload: (reviewId: string, file: F) => Promise<unknown>
}) {
  const review = await create()
  if (file === null || review.outcome !== 'OBSERVED') return { review, report: 'skipped' as const }
  try {
    await upload(review.id, file)
    return { review, report: 'uploaded' as const }
  } catch (error) {
    return { review, report: 'failed' as const, error }
  }
}
