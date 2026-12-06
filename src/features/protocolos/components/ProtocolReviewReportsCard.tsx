import type { ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import type { ProtocolFilesScope } from '@/api/protocol-files'
import { canEditReview, type EditableReview } from '@/features/protocolos/components/protocol-review-edit'
import { groupProtocolFiles } from '@/features/protocolos/components/protocol-file-rules'
import { getProtocolErrorMessage } from '@/features/protocolos/components/protocol-error-messages'
import { reviewReportTitle } from '@/features/protocolos/components/protocol-review-labels'
import { useProtocolFiles } from '@/features/protocolos/hooks/useProtocolFiles'
import { useAuth } from '@/hooks/useAuth'
import type { ProtocolFile, ProtocolReview, ProtocolStatus, ResearcherProtocolReview } from '@/types/entities'

/** Estado compartido por los sub-colapsables de observaciones para mostrar y editar los informes vigentes. */
export interface ReviewReportsContext {
  protocolId: string
  scope: ProtocolFilesScope
  status: ProtocolStatus
  isPending: boolean
  isError: boolean
  errorMessage: string
  refetch: () => void
  reportFor: (reviewId: string) => ProtocolFile | undefined
  canEdit: (reviewId: string) => boolean
  edit: (reviewId: string) => void
}

export function protocolFileTitle(file: ProtocolFile): string | undefined {
  if (file.kind === 'REVIEW_REPORT') return reviewReportTitle(file)
  return file.documentName ?? undefined
}

/**
 * Proveedor de datos por render-prop: entrega los informes vigentes por dictamen,
 * la navegación al wizard de dictamen en modo edición.
 */
export function ProtocolReviewReportsProvider({ protocolId, scope, status, reviews = [], children }: {
  protocolId: string
  scope: ProtocolFilesScope
  status: ProtocolStatus
  reviews?: ProtocolReview[] | ResearcherProtocolReview[]
  children: (reports: ReviewReportsContext) => ReactNode
}) {
  const filesQuery = useProtocolFiles(protocolId, scope)
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const { current } = groupProtocolFiles(filesQuery.data ?? [])
  const reports = current.filter((file) => file.kind === 'REVIEW_REPORT')
  const editableReviews = (reviews as EditableReview[]).filter((review) => canEditReview(scope, status, user, review))

  const context: ReviewReportsContext = {
    protocolId,
    scope,
    status,
    isPending: filesQuery.isPending,
    isError: filesQuery.isError,
    errorMessage: filesQuery.isError ? getProtocolErrorMessage(filesQuery.error) : '',
    refetch: () => void filesQuery.refetch(),
    reportFor: (reviewId) => reports.find((file) => file.reviewId === reviewId),
    canEdit: (reviewId) => editableReviews.some((review) => review.id === reviewId),
    edit: (reviewId) => {
      if (editableReviews.some((review) => review.id === reviewId)) navigate(`${location.pathname.startsWith('/comite/') ? '/comite' : '/protocolos'}/${protocolId}/observar?editar=${encodeURIComponent(reviewId)}`)
    },
  }

  return <>
    {children(context)}
  </>
}
