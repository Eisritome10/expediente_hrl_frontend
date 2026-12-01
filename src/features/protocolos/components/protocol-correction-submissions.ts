import type { CorrectionSubmission, ProtocolFile } from '@/types/entities'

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
