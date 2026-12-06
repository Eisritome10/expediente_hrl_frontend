import { useAuth } from '@/hooks/useAuth'
import { ApiError } from '@/types/common'
import type { Committee } from '@/types/entities'
import { linkableDocuments } from '@/features/protocolos/components/observation-document-link'
import { canObserveProtocol, isCicClosed, reviewCommitteeFor } from '@/features/protocolos/components/review-wizard-model'
import { useProtocol } from '@/features/protocolos/hooks/useProtocols'
import { useAllProtocolReviews } from '@/features/protocolos/hooks/useProtocolReviews'
import { useProtocolFiles } from '@/features/protocolos/hooks/useProtocolFiles'

export type ReviewWizardSource = {
  protocolId: string
  expedientNumber: string
  committee: Committee
  documents: { id: string; label: string }[]
  fileIds: string[]
  detailPath: string
}

export type ReviewWizardSourceResult =
  | { status: 'loading' | 'error' | 'not-found' | 'not-available' }
  | { status: 'ready'; source: ReviewWizardSource }

export function useReviewWizardSource(
  id: string | null | undefined,
  committeeRoute = false,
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
  if (protocol.status === 'FINALIZED'
    || (cicClosed && (!protocol.riskLevel || !protocol.reviewType))
    || !canObserveProtocol(roles, cicClosed)) {
    return { status: 'not-available' }
  }

  const documents = linkableDocuments(filesQuery.data ?? [])
  return {
    status: 'ready',
    source: {
      protocolId: protocol.id,
      expedientNumber: protocol.expedientNumber,
      committee: reviewCommitteeFor(cicClosed),
      documents,
      fileIds: documents.map((document) => document.id),
      detailPath: committeeRoute ? `/comite/${id}` : `/protocolos/${id}`,
    },
  }
}
