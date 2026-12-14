import { Alert, Badge, Button, DropdownMenu, Icon, IconButton, Skeleton, Stack, cx } from '@hrl/core-ui'
import { useId, useState } from 'react'
import { StatusBadge } from '@/components/shared/status-badge'
import { ProtocolFileRow } from '@/features/protocolos/components/ProtocolFileRow'
import type { ReviewReportsContext } from '@/features/protocolos/components/ProtocolReviewReportsCard'
import { formatReviewDate } from './protocol-review-labels'
import { observationCountLabel, summarizeObservationTypes, type GroupableObservation } from './observation-groups'
import { mergeObservationGroups, type MergeableObservation } from './observation-merge'
import { ObservationChangeSummary } from './ObservationChangeSummary'
import type { ObservationAudience } from './observation-change-labels'
import { ReviewEditNote, type ReviewEditMetadata } from './ReviewEditNote'
import { TruncatedText } from './TruncatedText'
import type { Committee } from '@/types/entities'

interface ObservationGroupReview<O extends GroupableObservation> extends ReviewEditMetadata {
  id: string
  committee: Committee
  createdAt: string
  observations: O[]
  reviewer?: { fullName?: string; username?: string } | null
}

/** Sub-colapsable de un dictamen: agrupa sus observaciones visibles y su informe. */
export function ObservationGroup<O extends GroupableObservation & MergeableObservation>({
  review,
  audience,
  expedientNumber,
  items,
  resolved,
  defaultOpen,
  showCommittee,
  reports,
  canCorrect,
  showEmail = true,
  correctableObservationIds,
  onCorrect,
  itemIdPrefix,
}: {
  audience: ObservationAudience
  expedientNumber?: string
  review: ObservationGroupReview<O>
  items: { observation: O; index: number }[]
  resolved: boolean
  defaultOpen: boolean
  showCommittee: boolean
  reports?: ReviewReportsContext
  canCorrect: boolean
  showEmail?: boolean
  correctableObservationIds?: ReadonlySet<string>
  onCorrect?: (observationId: string) => void
  itemIdPrefix: string
}) {
  const contentId = useId()
  const [open, setOpen] = useState(defaultOpen)
  const merged = mergeObservationGroups(items.map((item) => item.observation))
  const types = summarizeObservationTypes({ observations: items })
  const author = review.reviewer?.fullName || review.reviewer?.username
  const summary = merged.length > 1
    ? `${merged.map((observation) => observation.baseText).join(' · ')} (${observationCountLabel(merged.length)})`
    : merged[0]?.baseText ?? ''
  const report = reports?.reportFor(review.id)
  const affectedDocuments = [...new Set(merged.flatMap((observation) => observation.document?.documentName ? [observation.document.documentName] : []))]
  const canRegister = Boolean(onCorrect) && canCorrect && !resolved && merged.some((observation) => correctableObservationIds ? observation.memberIds.some((id) => correctableObservationIds.has(id)) : observation.id)
  const canEditReport = reports?.canEdit(review.id) ?? false

  return <section className={cx('ex-protocolo-observations__group',
    resolved && 'ex-protocolo-observations__group--resolved')}>
    <h3 className="ex-protocolo-observations__heading">
      <Button tone="plain"
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((value) => !value)}
        className="ex-protocolo-observations__group-toggle"
      >
        <span className="ex-protocolo-observations__metadata">
          <span className="ex-protocolo-observations__chips">
            <span>{formatReviewDate(review.createdAt)}</span>
            {(showCommittee || resolved || author) && <><span aria-hidden="true">·</span><span className="ex-protocolo-observations__committee">{review.committee}</span></>}
            <span aria-hidden="true">·</span>
            <StatusBadge tone={resolved ? 'success' : 'warning'}>{resolved ? 'Resuelta' : audience === 'staff' ? 'Esperando al investigador' : 'Pendiente'}</StatusBadge>
          </span>
          {author && <><span aria-hidden="true">·</span><span className="ex-protocolo-observations__author">{author}</span></>}
          <span aria-hidden="true">·</span>
          <span>{observationCountLabel(merged.length)}</span>
          <Icon name="sh-chevron-down" className={cx('ex-protocolo-observations__chevron', open && 'ex-protocolo-observations__chevron--open')} />
        </span>
        {!open && <span className="ex-protocolo-observations__chips">
          {types.map((type) => <Badge key={type} tone="none" label={type} />)}
        </span>}
        {!open && <span className="ex-protocolo-observations__preview">{summary}</span>}
        {!open && affectedDocuments.length > 0 && <span className="ex-protocolo-observations__closed-document">Documento: {affectedDocuments.join(', ')}</span>}
      </Button>
    </h3>
    {canEditReport && <Stack className="ex-protocolo-observations__actions"><Button type="button" tone="ghost" className="ex-protocolo-observations__action" onClick={() => reports?.edit(review.id)}><Icon name="sh-pencil" />Editar dictamen</Button></Stack>}
    <div id={contentId} hidden={!open} className="ex-protocolo-observations__section">
      <ReviewEditNote {...review} />
      {merged.map((observation, index) => {
        const itemId = `${itemIdPrefix}-${review.id}-${index}`
        return <div key={itemId} className="ex-protocolo-observations__group-item">
          <Stack className="ex-protocolo-observations__description">
            <p className="ex-protocolo-observations__field-label">Tipo de observación</p>
            <h4 id={`${itemId}-title`} className="ex-protocolo-observations__content"><Badge tone="none" label={observation.type?.name ?? 'General'} /></h4>
            <p className="ex-protocolo-observations__field-label">Descripción</p>
            <div id={`${itemId}-text`}><TruncatedText text={observation.baseText} className="ex-protocolo-observations__description-text" /></div>
            {resolved && observation.resolvedAt && <p className="ex-protocolo-observations__date">Subsanada el {formatReviewDate(observation.resolvedAt)}</p>}
          </Stack>
          <ObservationChangeSummary audience={audience} showEmail={showEmail} expedientNumber={expedientNumber} merged={observation} className="ex-protocolo-observations__changes" />
        </div>
      })}
      {reports && <Stack className="ex-protocolo-observations__section">
        {reports.isPending ? <div role="status" aria-label="Cargando informes"><Skeleton height={64} /></div>
          : reports.isError ? <Alert tone="error">{reports.errorMessage}<Button type="button" tone="plain" className="ex-protocolo-observations__action" onClick={() => reports.refetch()}>Reintentar</Button></Alert>
            : report ? <Stack className="ex-protocolo-observations__fields">
              <ProtocolFileRow protocolId={reports.protocolId} scope={reports.scope} file={report} status={reports.status} onEditReview={canEditReport ? () => reports.edit(review.id) : undefined} />
            </Stack>
              : !resolved && canEditReport ? <Stack className="ex-protocolo-observations__missing-report">
                <span className="ex-protocolo-observations__report-caption">
                  <span className="ex-protocolo-observations__report-title">Informe del comité</span>
                  <span className="ex-protocolo-observations__report-empty">Sin informe adjunto</span>
                </span>
                <DropdownMenu trigger={<IconButton icon="sh-more" className="ex-protocolo-observations__icon-action" aria-label="Más acciones del informe" />}
                  items={[{ id: 'edit', label: 'Editar', icon: 'sh-pencil', onSelect: () => reports.edit(review.id) }]} />
              </Stack>
                : null}
      </Stack>}
      {audience === 'researcher' && canRegister && <Stack className="ex-protocolo-observations__response">
        <Stack className="ex-protocolo-observations__actions">
        {merged.map((observation, index) => {
          const correctableId = correctableObservationIds
            ? observation.memberIds.find((id) => correctableObservationIds.has(id))
            : observation.id
          const itemId = `${itemIdPrefix}-${review.id}-${index}`
          return correctableId && <Button key={itemId} type="button" tone="cta" className="ex-protocolo-observations__responsive-action" aria-describedby={`${itemId}-title ${itemId}-text`} onClick={() => onCorrect?.(correctableId)}><Icon name="sh-pencil" />Subsanar</Button>
        })}
        </Stack>
      </Stack>}
    </div>
  </section>
}
