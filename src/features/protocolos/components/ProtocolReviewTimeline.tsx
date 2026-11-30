import { Check, CheckCheck, Pencil } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { COMMITTEE_COLOR_CLASSES } from './committee-colors'
import { formatReviewDate } from './protocol-review-labels'
import type { Committee, ProtocolReviewObservation, ReviewOutcome } from '@/types/entities'

/** Forma mínima de un dictamen para el historial, con revisor opcional. */
export interface TimelineReview {
  id: string
  committee: Committee
  outcome: ReviewOutcome
  observations: ProtocolReviewObservation[]
  createdAt: string
  reviewer?: { fullName?: string; username?: string } | null
}

export interface TimelineCorrection {
  id: string
  comment: string
  createdAt: string
}

interface ResolvedGroup {
  items: { review: TimelineReview; observation: ProtocolReviewObservation; index: number }[]
  correction?: TimelineCorrection
}

interface TimelineEntry {
  id: string
  outcome: 'CORRECTED' | 'APPROVED' | 'FINALIZED'
  createdAt: string
  committees: Committee[]
  types: string[]
  author?: string
  comments: { text: string; type?: string }[]
}

export function ProtocolReviewTimeline({ reviews, corrections, resolvedGroups }: {
  reviews: TimelineReview[]
  corrections: TimelineCorrection[]
  resolvedGroups: ResolvedGroup[]
}) {
  const entries: TimelineEntry[] = corrections.map((correction) => {
    const associated = resolvedGroups.find((group) => group.correction?.id === correction.id)?.items ?? []
    const precedingObserved = associated.length === 0 ? reviews.filter((review) => review.outcome === 'OBSERVED'
      && new Date(review.createdAt).getTime() <= new Date(correction.createdAt).getTime())
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0] : undefined
    return {
      id: `correction-${correction.id}`,
      outcome: 'CORRECTED',
      createdAt: correction.createdAt,
      committees: associated.length > 0 ? [...new Set(associated.map((item) => item.review.committee))]
        : precedingObserved ? [precedingObserved.committee] : [],
      types: [...new Set(associated.map((item) => item.observation.type?.name ?? 'General'))],
      comments: [{ text: correction.comment }],
    }
  })
  for (const group of resolvedGroups) {
    if (group.correction) continue
    const first = group.items[0]
    entries.push({
      id: `resolved-${first.review.committee}-${first.observation.resolvedAt}`,
      outcome: 'CORRECTED',
      createdAt: first.observation.resolvedAt!,
      committees: [first.review.committee],
      types: [...new Set(group.items.map((item) => item.observation.type?.name ?? 'General'))],
      comments: [{ text: '' }],
    })
  }
  for (const review of reviews) {
    if (review.outcome !== 'APPROVED' && review.outcome !== 'FINALIZED') continue
    entries.push({
      id: `review-${review.id}`,
      outcome: review.outcome,
      createdAt: review.createdAt,
      committees: [review.committee],
      types: [],
      author: review.reviewer?.fullName || review.reviewer?.username,
      comments: review.observations.length > 0
        ? review.observations.map((observation) => ({ text: observation.text, type: observation.type?.name }))
        : [{ text: '' }],
    })
  }
  entries.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

  if (entries.length === 0) return <p>Aún no hay correcciones ni aprobaciones.</p>

  return <ol data-slot="review-timeline" className="m-0 list-none p-0">
    {entries.map((entry, index) => {
      const corrected = entry.outcome === 'CORRECTED'
      const approved = entry.outcome === 'APPROVED'
      const Icon = corrected ? Pencil : approved ? Check : CheckCheck
      return <li data-slot="review-entry" key={entry.id} className="relative min-w-0 pb-6 pl-10 last:pb-0">
        {index < entries.length - 1 && <span aria-hidden="true" className="absolute bottom-0 left-[11px] top-3 w-0.5 bg-muted-foreground/30" />}
        <span className={cn('absolute left-0 top-0 flex size-6 items-center justify-center',
          corrected ? 'bg-info text-white' : approved ? 'bg-primary text-primary-foreground' : 'bg-foreground text-background')}>
          <Icon aria-hidden="true" className="size-3.5" />
        </span>
        <div className="grid min-w-0 gap-2">
          <div data-slot="review-header" className="flex min-w-0 flex-wrap items-center gap-2">
            <h3 className="text-[13px] font-semibold">{corrected ? 'Corregido' : approved ? 'Aprobado' : 'Finalizado'}</h3>
            {entry.committees.map((committee) => <span key={committee} className={cn('px-2 py-1 font-mono text-xs', COMMITTEE_COLOR_CLASSES[committee])}>{committee}</span>)}
            {entry.types.map((type) => <Badge key={type} className="min-w-0 max-w-full shrink whitespace-normal [overflow-wrap:anywhere]">{type}</Badge>)}
            <span className="min-w-0 font-mono text-xs text-muted-foreground [overflow-wrap:anywhere]">{formatReviewDate(entry.createdAt)}{entry.author && ` · ${entry.author}`}</span>
          </div>
          {entry.comments.map((comment, commentIndex) => <div key={commentIndex} className="grid min-w-0 justify-items-start gap-2">
            {comment.type && <Badge className="min-w-0 max-w-full shrink whitespace-normal [overflow-wrap:anywhere]">{comment.type}</Badge>}
            <p data-slot={corrected ? 'correction-comment' : undefined} className={cn('min-w-0 whitespace-pre-wrap text-sm [overflow-wrap:anywhere]', !comment.text.trim() && 'text-muted-foreground')}>
              {comment.text.trim() ? comment.text : 'Sin comentario.'}
            </p>
          </div>)}
        </div>
      </li>
    })}
  </ol>
}
