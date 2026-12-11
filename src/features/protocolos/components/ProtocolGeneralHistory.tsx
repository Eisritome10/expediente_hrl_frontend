import { Alert, Badge, Button, Grid, Icon, Input, SegmentedControl, Skeleton, Stack, cx } from '@hrl/core-ui'
import { useId, useMemo, useState } from 'react'
import { formatDateOnly, formatInstant } from '@/lib/date-format'
import { useProtocolFiles } from '@/features/protocolos/hooks/useProtocolFiles'
import { CorrectionSubmissionsList } from './CorrectionSubmissionsList'
import { ObservationGroup } from './ObservationGroup'
import { ObservationReports } from './ObservationReports'
import { ProtocolChangeEntryDetail } from './ProtocolChangeHistory'
import { ProtocolFileRow } from './ProtocolFileRow'
import type { ReviewReportsContext } from './ProtocolReviewReportsCard'
import { COMMITTEE_COLOR_CLASSES } from './committee-colors'
import { documentNameUpperCase } from './document-name'
import { formatReviewDate } from './protocol-review-labels'
import {
  buildGeneralHistory,
  countGeneralHistory,
  filterGeneralHistory,
  GENERAL_HISTORY_EMPTY_TEXT,
  GENERAL_HISTORY_FILTER_EMPTY_TEXT,
  GENERAL_HISTORY_FILTERS,
  GENERAL_HISTORY_KIND_LABELS,
  type GeneralHistoryEntry,
  type GeneralHistoryFilter,
  type GeneralHistoryReview,
  type GeneralHistorySource,
} from './protocol-general-history'
import type { CorrectionSubmission, ProtocolStatus } from '@/types/entities'

export type GeneralHistoryScope = 'staff' | 'mine'

type GeneralHistoryProtocol = GeneralHistorySource['protocol'] & { status: ProtocolStatus }

function HistoryField({ label, value }: { label: string; value: string }) {
  return <p className="ex-protocolo-general-history__field">
    <span className="ex-protocolo-general-history__field-label">{label}</span>
    <span className="ex-protocolo-general-history__field-value">{value}</span>
  </p>
}

/** Cuerpo de una entrada del historial según su origen: registro, dictamen, envío, cambio o documento. */
function GeneralHistoryEntryDetail({ entry, protocol, reviews, submissions, reports, committee, scope }: {
  entry: GeneralHistoryEntry
  protocol: GeneralHistoryProtocol
  reviews: readonly GeneralHistoryReview[]
  submissions: CorrectionSubmission[]
  reports?: ReviewReportsContext
  committee: boolean
  scope: GeneralHistoryScope
}) {
  const itemIdPrefix = useId()

  switch (entry.kind) {
    case 'REGISTERED':
      return <Stack gap={2} className="ex-protocolo-general-history__fields">
        <HistoryField label="Número de expediente" value={entry.ref.expedientNumber} />
        <HistoryField label="Fecha de recepción" value={formatDateOnly(entry.ref.receptionDate)} />
        <HistoryField label="Registrado en el sistema" value={formatInstant(entry.createdAt, 'datetime')} />
      </Stack>
    case 'REVIEW': {
      const review = entry.ref.review
      if (review.outcome === 'OBSERVED') {
        return <Stack gap={3} className="ex-protocolo-status__min">
          <ObservationGroup
            audience={scope === 'mine' ? 'researcher' : 'staff'}
            review={review}
            items={review.observations.map((observation, index) => ({ observation, index }))}
            resolved={review.observations.every((observation) => observation.resolvedAt !== null)}
            defaultOpen
            showCommittee={false}
            reports={reports}
            canCorrect={false}
            showEmail={scope !== 'mine'}
            expedientNumber={protocol.expedientNumber}
            itemIdPrefix={itemIdPrefix}
          />
          <ObservationReports protocolId={protocol.id} scope={scope} reviewIds={[review.id]} onlyReplaced />
        </Stack>
      }
      const comments = review.observations.length > 0
        ? review.observations.map((observation, index) => ({
          id: observation.id ?? `${review.id}-${index}`,
          typeName: observation.type?.name ?? null,
          text: observation.text,
        }))
        : [{ id: review.id, typeName: null, text: '' }]
      return <Stack gap={2} className="ex-protocolo-general-history__comments">
        {comments.map((comment) => <Grid columns={1} gap={2} key={comment.id} className="ex-protocolo-timeline__comment-block">
          {comment.typeName && <span className="ex-protocolo-timeline__badge"><Badge label={comment.typeName} /></span>}
          <p className={cx('ex-protocolo-timeline__comment', !comment.text.trim() && 'ex-protocolo-status__muted')}>
            {comment.text.trim() ? comment.text : 'Sin comentario.'}
          </p>
        </Grid>)}
      </Stack>
    }
    case 'SUBMISSION':
      return <CorrectionSubmissionsList
        protocolId={protocol.id}
        scope={scope}
        submissions={submissions}
        submissionId={entry.ref.submission.id}
        reviews={reviews}
        protocolStatus={protocol.status}
        committee={committee}
        readOnly={scope === 'mine'}
        loading={false}
        isError={false}
        error={null}
        onRetry={() => undefined}
      />
    case 'CORRECTION':
    case 'EDIT':
      return <ProtocolChangeEntryDetail entry={entry.ref.change} />
    case 'DOCUMENT': {
      const file = entry.ref.file
      const title = file.kind === 'PROTOCOL' ? 'Protocolo' : documentNameUpperCase(file.documentName ?? file.originalName)
      return <ProtocolFileRow protocolId={protocol.id} scope={scope} file={file} status={protocol.status} title={title} showVersion />
    }
    default:
      return null
  }
}

function GeneralHistoryItem({ entry, protocol, reviews, submissions, reports, committee, scope }: {
  entry: GeneralHistoryEntry
  protocol: GeneralHistoryProtocol
  reviews: readonly GeneralHistoryReview[]
  submissions: CorrectionSubmission[]
  reports?: ReviewReportsContext
  committee: boolean
  scope: GeneralHistoryScope
}) {
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const contentId = useId()

  function toggle() {
    if (!open) setMounted(true)
    setOpen(!open)
  }

  return <li className="ex-protocolo-general-history__item">
    <h3 className="ex-protocolo-general-history__heading-title">
      <Button
        tone="plain"
        type="button"
        className="ex-protocolo-general-history__toggle"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={toggle}
      >
        <span className="ex-protocolo-general-history__heading">
          <span className="ex-protocolo-general-history__meta">
            <Badge tone="none" label={GENERAL_HISTORY_KIND_LABELS[entry.kind]} />
            <span className="ex-protocolo-general-history__title">{entry.title}</span>
            {entry.committee && <span className={cx('ex-protocolo-general-history__committee', COMMITTEE_COLOR_CLASSES[entry.committee])}>{entry.committee}</span>}
            <span className="ex-protocolo-status__meta">
              {formatReviewDate(entry.createdAt)}{entry.author && ` · ${entry.author}`}
            </span>
          </span>
          <span className="ex-protocolo-general-history__summary">{entry.summary}</span>
        </span>
        <span className={cx('ex-protocolo-general-history__chevron', open && 'ex-icon--flip')}>
          <Icon name="sh-chevron-down" size={16} />
        </span>
      </Button>
    </h3>
    <div id={contentId} hidden={!open} className="ex-protocolo-general-history__content">
      {mounted && <GeneralHistoryEntryDetail entry={entry} protocol={protocol} reviews={reviews} submissions={submissions} reports={reports} committee={committee} scope={scope} />}
    </div>
  </li>
}

/** Historial general del expediente: una entrada por evento, del más reciente al más antiguo. */
export function ProtocolGeneralHistory({ protocol, reviews, reviewsLoading, reviewsError, onRetryReviews,
  submissions, submissionsLoading, submissionsError, onRetrySubmissions, reports, committee, scope = 'staff' }: {
  protocol: GeneralHistoryProtocol
  reviews: readonly GeneralHistoryReview[]; reviewsLoading: boolean; reviewsError: boolean; onRetryReviews: () => void
  submissions: CorrectionSubmission[]; submissionsLoading: boolean; submissionsError: boolean; onRetrySubmissions: () => void
  reports?: ReviewReportsContext
  committee: boolean
  scope?: GeneralHistoryScope
}) {
  const filesQuery = useProtocolFiles(protocol.id, scope)
  const [filter, setFilter] = useState<GeneralHistoryFilter>('ALL')
  const entries = useMemo(
    () => buildGeneralHistory({ protocol, reviews, submissions, files: filesQuery.data ?? [] }),
    [protocol, reviews, submissions, filesQuery.data],
  )
  const counts = useMemo(() => countGeneralHistory(entries), [entries])
  const visible = useMemo(() => filterGeneralHistory(entries, filter), [entries, filter])

  if (reviewsLoading || submissionsLoading || filesQuery.isPending) {
    return <div role="status" aria-label="Cargando historial"><Skeleton height={120} width="100%" /></div>
  }

  return <div className="ex-protocolo-general-history">
    {reviewsError && <div data-slot="alert"><Alert tone="error"><span data-slot="alert-description">
      No se pudieron cargar los dictámenes del historial.
      <Button data-slot="button" type="button" tone="plain" className="ex-protocolo-general-history__retry" onClick={onRetryReviews}>Reintentar</Button>
    </span></Alert></div>}
    {submissionsError && <div data-slot="alert"><Alert tone="error"><span data-slot="alert-description">
      No se pudieron cargar las subsanaciones del historial.
      <Button data-slot="button" type="button" tone="plain" className="ex-protocolo-general-history__retry" onClick={onRetrySubmissions}>Reintentar</Button>
    </span></Alert></div>}
    {filesQuery.isError && <div data-slot="alert"><Alert tone="error"><span data-slot="alert-description">
      No se pudieron cargar los archivos del historial.
      <Button data-slot="button" type="button" tone="plain" className="ex-protocolo-general-history__retry" onClick={() => void filesQuery.refetch()}>Reintentar</Button>
    </span></Alert></div>}
    <SegmentedControl
      label="Filtrar historial por tipo"
      className="ex-protocolo-general-history__filters ex-protocolo-general-history__filters--desktop"
      value={filter}
      onChange={(next) => setFilter(next)}
      options={GENERAL_HISTORY_FILTERS.map(({ value, label }) => ({ value, label: `${label} (${counts[value]})` }))}
    />
    <div className="ex-protocolo-general-history__filters--mobile">
      <Input
        kind="select"
        label="Filtrar historial por tipo"
        value={filter}
        onChange={(event) => setFilter(event.target.value as GeneralHistoryFilter)}
        options={GENERAL_HISTORY_FILTERS.map(({ value, label }) => ({ value, label: `${label} (${counts[value]})` }))}
      />
    </div>
    {visible.length === 0
      ? <p className="ex-protocolo-general-history__empty">{entries.length === 0 ? GENERAL_HISTORY_EMPTY_TEXT : GENERAL_HISTORY_FILTER_EMPTY_TEXT}</p>
      : <>
        {/* hrl-nativo: la lista ordenada conserva el orden cronológico y los controles propios de cada entrada. */}
        <ol className="ex-protocolo-general-history__list">
          {visible.map((entry) => <GeneralHistoryItem
            key={entry.id}
            entry={entry}
            protocol={protocol}
            reviews={reviews}
            submissions={submissions}
            reports={reports}
            committee={committee}
            scope={scope}
          />)}
        </ol>
      </>}
  </div>
}
