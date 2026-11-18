import { useId, useState } from 'react'
import { Badge, Button, Icon, Stack, type IconName } from '@hrl/core-ui'
import { ObservationList } from '@/pages/protocols/ObservationList'
import { COMMITTEE_NAMES, OUTCOME_LABELS, formatReviewDate } from '@/pages/protocols/protocol-review-labels'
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

/** Comentario con el que se corrigió un protocolo observado. */
export interface TimelineCorrection {
  id: string
  comment: string
  createdAt: string
}

type TimelineEntry =
  | { kind: 'review'; id: string; createdAt: string; review: TimelineReview }
  | { kind: 'correction'; id: string; createdAt: string; correction: TimelineCorrection }

/** Historial del protocolo, del más reciente al más antiguo: dictámenes y correcciones. */
export function ProtocolReviewTimeline({
  reviews,
  corrections = [],
  pendingIds = [],
}: {
  reviews: TimelineReview[]
  corrections?: TimelineCorrection[]
  /** Dictamen cuya observación ya se muestra destacada arriba: aquí solo se marca como pendiente. */
  pendingIds?: string[]
}) {
  const entries: TimelineEntry[] = [
    ...reviews.map((review): TimelineEntry => ({ kind: 'review', id: review.id, createdAt: review.createdAt, review })),
    ...corrections.map(
      (correction): TimelineEntry => ({ kind: 'correction', id: correction.id, createdAt: correction.createdAt, correction }),
    ),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const latestEntry = entries[0]
  // El kit no tiene acordeón: React conserva la apertura múltiple y el valor inicial.
  const [expanded, setExpanded] = useState<string[]>(() =>
    latestEntry?.kind === 'review' && latestEntry.review.observations.length > 0 && !pendingIds.includes(latestEntry.review.id)
      ? [`${latestEntry.kind}-${latestEntry.id}`]
      : [],
  )

  return (
    <Stack as="ol" gap={1} className="ex-review-timeline">
      {entries.map((entry) => {
        const key = `${entry.kind}-${entry.id}`
        const marker = entry.kind === 'review' ? REVIEW_MARKERS[entry.review.outcome] : CORRECTION_MARKER
        return (
          <Stack as="li" direction="row" gap={4} key={key} className="ex-review-entry">
            <Stack as="span" align="center" justify="center" aria-hidden="true" className={`ex-review-marker ${marker.className}`}>
              <Icon name={marker.icon} size={18} />
            </Stack>
            <Stack gap={2} className="ex-review-body">
              {entry.kind === 'review' ? (
                <ReviewEntry
                  review={entry.review}
                  pending={pendingIds.includes(entry.review.id)}
                  expanded={expanded.includes(key)}
                  onToggle={() => setExpanded((current) => current.includes(key) ? current.filter((id) => id !== key) : [...current, key])}
                />
              ) : (
                <>
                  <Stack direction="row" gap={2} align="center" wrap>
                    {/* hrl-nativo: texto del evento y fecha, sin contraparte tipográfica en el kit. */}
                    <span className="ex-protocol-label">Corrección de observaciones</span>
                    <Badge tone="info" label="Corregido" />
                    <span className="ex-protocol-meta">{formatReviewDate(entry.correction.createdAt)}</span>
                  </Stack>
                  {/* hrl-nativo: comentario completo de la corrección, conservando saltos de línea. */}
                  {entry.correction.comment && <p className="ex-protocol-text ex-protocol-prose ex-protocol-preserve">{entry.correction.comment}</p>}
                </>
              )}
            </Stack>
          </Stack>
        )
      })}
    </Stack>
  )
}

const REVIEW_MARKERS: Record<ReviewOutcome, { icon: IconName; className: string }> = {
  OBSERVED: { icon: 'sh-crit', className: 'ex-review-marker-warning' },
  APPROVED: { icon: 'sh-ok', className: 'ex-review-marker-approved' },
  // GAP-ICON: SealCheckIcon -> sh-stamp
  FINALIZED: { icon: 'sh-stamp', className: 'ex-review-marker-success' },
}
const CORRECTION_MARKER = { icon: 'sh-pencil' as const, className: 'ex-review-marker-correction' }
const OUTCOME_TONES = { warning: 'warn', success: 'ok', info: 'info' } as const

/** Qué significó el dictamen cuando no trae observaciones que mostrar. */
const OUTCOME_SUMMARY: Record<ReviewOutcome, string> = {
  OBSERVED: 'Sin comentarios.',
  APPROVED: 'Aprobó el protocolo y lo envió al Comité de Ética en Investigación.',
  FINALIZED: 'Concluyó el proceso con aprobación ética.',
}

function ReviewEntry({ review, pending, expanded, onToggle }: {
  review: TimelineReview; pending: boolean; expanded: boolean; onToggle: () => void
}) {
  const contentId = useId()
  const triggerId = useId()
  const outcome = OUTCOME_LABELS[review.outcome]
  // hrl-nativo: fragmentos tipográficos de comité, fecha y recuento dentro del botón del kit.
  const header = (
    <>
      <span className="ex-protocol-label">{COMMITTEE_NAMES[review.committee]}</span>
      <Badge tone={OUTCOME_TONES[outcome.tone]} label={outcome.label} />
      <span className="ex-protocol-meta">
        {formatReviewDate(review.createdAt)}
        {review.reviewer && ` por ${review.reviewer.fullName || review.reviewer.username}`}
      </span>
    </>
  )

  if (!pending && review.observations.length > 0) {
    return (
      <>
        <Button tone="plain" className="ex-review-toggle" id={triggerId} aria-expanded={expanded} aria-controls={contentId} onClick={onToggle}>
          <Stack as="span" direction="row" gap={2} align="center" wrap>
            {header}
            {/* hrl-nativo: recuento textual accesible de observaciones. */}
            <span className="ex-protocol-meta">
              {review.observations.length === 1 ? '1 observación' : `${review.observations.length} observaciones`}
            </span>
          </Stack>
          <Icon name="sh-chevron-down" size={16} className="ex-review-chevron" />
        </Button>
        <Stack id={contentId} role="region" aria-labelledby={triggerId} hidden={!expanded} className="ex-review-observations">
          {expanded && <ObservationList observations={review.observations} />}
        </Stack>
      </>
    )
  }

  return (
    <>
      <Stack direction="row" gap={2} align="center" wrap>{header}</Stack>
      {/* hrl-nativo: resumen del dictamen; la observación pendiente se detalla solo en el aviso superior. */}
      <p className="ex-protocol-meta">
        {pending ? 'Pendiente de corregir. El detalle está en el aviso superior.' : OUTCOME_SUMMARY[review.outcome]}
      </p>
    </>
  )
}
