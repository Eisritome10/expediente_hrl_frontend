import { Badge, Icon, Grid, Stack, cx } from '@hrl/core-ui'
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

  if (entries.length === 0) return <p className="ex-protocolo-timeline__empty">Aún no hay correcciones ni aprobaciones.</p>

  // hrl-nativo: Timeline no conserva esta lista de comentarios y marcadores por estado.
  return <ol data-slot="review-timeline" className="ex-protocolo-timeline">
    {entries.map((entry, index) => {
      const corrected = entry.outcome === 'CORRECTED'
      const approved = entry.outcome === 'APPROVED'
      const icon = corrected ? 'sh-pencil' : 'sh-check'
      return <li data-slot="review-entry" key={entry.id} className="ex-protocolo-timeline__entry">
        {index < entries.length - 1 && <span aria-hidden="true" className="ex-protocolo-timeline__line" />}
        <span className={cx('ex-protocolo-timeline__marker',
          corrected ? 'ex-protocolo-timeline__marker--corrected' : approved ? 'ex-protocolo-timeline__marker--approved' : 'ex-protocolo-timeline__marker--finalized')}>
          <Icon name={icon} size={14} />
        </span>
        <Grid columns={1} gap={2} className="ex-protocolo-status__min">
          <Stack direction="row" wrap align="center" gap={2} data-slot="review-header" className="ex-protocolo-status__min">
            <h3 className="ex-protocolo-timeline__title">{corrected ? 'Corregido' : approved ? 'Aprobado' : 'Finalizado'}</h3>
            {entry.committees.map((committee) => <span key={committee} className={cx('ex-protocolo-timeline__committee', COMMITTEE_COLOR_CLASSES[committee])}>{committee}</span>)}
            {entry.types.map((type) => <span key={type} className="ex-protocolo-timeline__badge"><Badge label={type} /></span>)}
            <span className="ex-protocolo-status__meta">{formatReviewDate(entry.createdAt)}{entry.author && ` · ${entry.author}`}</span>
          </Stack>
          {entry.comments.map((comment, commentIndex) => <Grid key={commentIndex} columns={1} gap={2} className="ex-protocolo-timeline__comment-block">
            {comment.type && <span className="ex-protocolo-timeline__badge"><Badge label={comment.type} /></span>}
            <p data-slot={corrected ? 'correction-comment' : undefined} className={cx('ex-protocolo-timeline__comment', !comment.text.trim() && 'ex-protocolo-status__muted')}>
              {comment.text.trim() ? comment.text : 'Sin comentario.'}
            </p>
          </Grid>)}
        </Grid>
      </li>
    })}
  </ol>
}
