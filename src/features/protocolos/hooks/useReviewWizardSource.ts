import { useAuth } from '@/hooks/useAuth'
import { ApiError } from '@/types/common'
import type { Committee, ProtocolFile } from '@/types/entities'
import { linkableDocuments } from '@/features/protocolos/components/observation-document-link'
import type { RepeatableDocument } from '@/features/protocolos/components/document-repeat'
import { canEditReview, type EditableReview } from '@/features/protocolos/components/protocol-review-edit'
import { groupProtocolFiles } from '@/features/protocolos/components/protocol-file-rules'
import { buildBlocklist, canObserveProtocol, currentDocuments, isCicClosed, observeBlockMessage, pendingRequestedNames, reviewCommitteeFor, type PendingRequestedName, type RequestedNameBlocklist } from '@/features/protocolos/components/review-wizard-model'
import { useProtocol } from '@/features/protocolos/hooks/useProtocols'
import { useAllProtocolReviews } from '@/features/protocolos/hooks/useProtocolReviews'
import { useProtocolFiles } from '@/features/protocolos/hooks/useProtocolFiles'

export type ReviewWizardSource = {
  protocolId: string
  expedientNumber: string
  committee: Committee
  documents: { id: string; label: string }[]
  fileIds: string[]
  review?: EditableReview
  report?: ProtocolFile | null
  detailPath: string
  existing: RepeatableDocument[]
  pendingRequests: PendingRequestedName[]
  blocklist: RequestedNameBlocklist
}

export type ReviewWizardSourceResult =
  | { status: 'loading' | 'error' | 'not-found' | 'not-available' | 'not-editable' | 'observe-blocked' }
  | { status: 'ready'; source: ReviewWizardSource }

export function useReviewWizardSource(
  id: string | null | undefined,
  committeeRoute = false,
  editReviewId: string | null = null,
): ReviewWizardSourceResult {
  const { user } = useAuth()
  const protocolQuery = useProtocol(id ?? null)
  const reviewsQuery = useAllProtocolReviews(id ?? null)
  const filesQuery = useProtocolFiles(id ?? null, 'staff')

  if (!id) return { status: 'not-found' }
  if (protocolQuery.error instanceof ApiError && protocolQuery.error.status === 404) {
    return { status: 'not-found' }
  }
  const queries = [protocolQuery, reviewsQuery, filesQuery]
  if (queries.some((query) => query.error)) return { status: 'error' }
  if (queries.some((query) => query.isPending)) return { status: 'loading' }

  const protocol = protocolQuery.data
  const reviews = reviewsQuery.data?.data
  if (!protocol || !reviews) return { status: 'loading' }

  const lastCicOutcome = reviews.find((review) => review.committee === 'CIC')?.outcome
  const cicClosed = isCicClosed(protocol.status, lastCicOutcome)
  const roles = [...new Set([...(user?.roles ?? []), ...(user?.role ? [user.role] : [])])]
  const review = editReviewId !== null ? reviews.find((item) => item.id === editReviewId) : undefined
  if (editReviewId !== null && (!review || !canEditReview('staff', protocol.status, user, review))) return { status: 'not-editable' }
  if (editReviewId === null && (protocol.status === 'FINALIZED'
    || (cicClosed && (!protocol.riskLevel || !protocol.reviewType))
    || !canObserveProtocol(roles, cicClosed))) {
    return { status: 'not-available' }
  }
  // Misma regla del backend: con observaciones sin resolver no se dicta otro OBSERVED.
  if (editReviewId === null && observeBlockMessage(reviews) !== null) return { status: 'observe-blocked' }

  const documents = linkableDocuments(filesQuery.data ?? [])
  for (const observation of review?.observations ?? []) {
    const document = observation.document
    if (document && !documents.some((item) => item.id === document.fileId)) documents.push({ id: document.fileId, label: `${document.documentName ?? 'Protocolo'} · v${document.version}` })
  }
  const existing = currentDocuments(filesQuery.data ?? [], protocol.attachedDocuments)
  const pendingRequests = pendingRequestedNames(reviews)
  const blocklist = buildBlocklist(
    existing.map((document) => document.name),
    pendingRequests,
  )
  return {
    status: 'ready',
    source: {
      protocolId: protocol.id,
      expedientNumber: protocol.expedientNumber,
      committee: review?.committee ?? reviewCommitteeFor(cicClosed),
      review,
      report: groupProtocolFiles(filesQuery.data ?? []).current.find((file) => file.kind === 'REVIEW_REPORT' && file.reviewId === review?.id) ?? null,
      documents,
      fileIds: documents.map((document) => document.id),
      detailPath: committeeRoute ? `/comite/${id}` : `/protocolos/${id}`,
      existing,
      pendingRequests,
      blocklist,
    },
  }
}
