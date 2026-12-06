import { useId, useState } from 'react'
import { ChevronDown, EllipsisVertical, Pencil } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { StatusBadge } from '@/components/shared/status-badge'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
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
  const canRegister = Boolean(onCorrect) && canCorrect && !resolved && merged.some((observation) => correctableObservationIds ? observation.memberIds.some((id) => correctableObservationIds.has(id)) : observation.id)
  const canEditReport = reports?.canEdit(review.id) ?? false

  return <section className={cn('relative grid min-w-0 gap-3 bg-muted py-3 pl-4 pr-3 before:absolute before:inset-y-0 before:left-0 before:w-[3px]',
    resolved ? 'before:bg-primary' : 'before:bg-destructive-hover')}>
    <h3 className="m-0">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((value) => !value)}
        className="grid min-h-11 w-full min-w-0 gap-2 text-left focus-visible:outline-2 focus-visible:outline-ring"
      >
        <span className="flex min-w-0 flex-wrap items-center gap-2 font-mono text-xs tabular-nums text-muted-foreground">
          <span className="flex flex-wrap items-center gap-2">
            <span>{formatReviewDate(review.createdAt)}</span>
            {(showCommittee || resolved || author) && <><span aria-hidden="true">·</span><span className="border border-border bg-background px-2 py-1 font-mono text-muted-foreground">{review.committee}</span></>}
            <span aria-hidden="true">·</span>
            <StatusBadge tone={resolved ? 'success' : 'warning'}>{resolved ? 'Resuelta' : audience === 'staff' ? 'Esperando al investigador' : 'Pendiente'}</StatusBadge>
          </span>
          {author && <><span aria-hidden="true">·</span><span className="min-w-0 [overflow-wrap:anywhere]">{author}</span></>}
          <span aria-hidden="true">·</span>
          <span>{observationCountLabel(merged.length)}</span>
          <ChevronDown aria-hidden="true" className={cn('ml-auto size-4 shrink-0 transition-transform motion-reduce:transition-none', open && 'rotate-180')} />
        </span>
        {!open && <span className="flex min-w-0 flex-wrap items-center gap-2">
          {types.map((type) => <Badge key={type} variant="outline" className="max-w-full rounded-none whitespace-normal [overflow-wrap:anywhere]">{type}</Badge>)}
        </span>}
        {!open && <span className="line-clamp-2 text-sm [overflow-wrap:anywhere]">{summary}</span>}
      </button>
    </h3>
    {canEditReport && <div className="flex flex-wrap justify-end gap-2"><Button type="button" variant="outline" className="min-h-11" onClick={() => reports?.edit(review.id)}><Pencil aria-hidden="true" />Editar dictamen</Button></div>}
    <div id={contentId} hidden={!open} className={!open ? 'hidden' : 'grid min-w-0 gap-3'}>
      <ReviewEditNote {...review} />
      {merged.map((observation, index) => {
        const itemId = `${itemIdPrefix}-${review.id}-${index}`
        return <div key={itemId} className="grid min-w-0 gap-4 md:grid-cols-12">
          <div className="grid min-w-0 content-start gap-2 md:col-span-5">
            <p className="m-0 text-xs font-semibold text-muted-foreground">Tipo de observación</p>
            <h4 id={`${itemId}-title`} className="min-w-0"><Badge variant="outline" className="max-w-full rounded-none bg-background whitespace-normal [overflow-wrap:anywhere]">{observation.type?.name ?? 'General'}</Badge></h4>
            <p className="m-0 text-xs font-semibold text-muted-foreground">Descripción</p>
            <div id={`${itemId}-text`}><TruncatedText text={observation.baseText} className="max-w-prose text-sm leading-relaxed text-foreground [overflow-wrap:anywhere]" /></div>
            {resolved && observation.resolvedAt && <p className="font-mono text-xs text-muted-foreground">Subsanada el {formatReviewDate(observation.resolvedAt)}</p>}
          </div>
          <ObservationChangeSummary audience={audience} expedientNumber={expedientNumber} merged={observation} className="content-start rounded-none border border-border bg-background p-3 md:col-span-7" />
        </div>
      })}
      {reports && <div className="grid min-w-0 gap-3">
        {reports.isPending ? <Skeleton role="status" aria-label="Cargando informes" className="h-16 w-full" />
          : reports.isError ? <Alert variant="destructive"><AlertDescription>{reports.errorMessage}<Button type="button" variant="ghost" onClick={() => reports.refetch()}>Reintentar</Button></AlertDescription></Alert>
            : report ? <div className="grid min-w-0 gap-2">
              <ProtocolFileRow protocolId={reports.protocolId} scope={reports.scope} file={report} status={reports.status} onEditReview={canEditReport ? () => reports.edit(review.id) : undefined} />
            </div>
              : !resolved && canEditReport ? <div className="flex w-full min-w-0 flex-col gap-3 bg-muted p-3 sm:flex-row sm:items-center">
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">Informe del comité</span>
                  <span className="block text-sm text-muted-foreground sm:text-xs">Sin informe adjunto</span>
                </span>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild><Button type="button" variant="outline" size="icon" className="min-h-11 min-w-11" aria-label="Más acciones del informe"><EllipsisVertical aria-hidden="true" /></Button></DropdownMenuTrigger>
                  <DropdownMenuContent align="end"><DropdownMenuItem className="min-h-11" onSelect={() => reports.edit(review.id)}><Pencil aria-hidden="true" />Editar</DropdownMenuItem></DropdownMenuContent>
                </DropdownMenu>
              </div>
                : null}
      </div>}
      {audience === 'researcher' && canRegister && <div className="grid gap-2 border-t border-border pt-3">
        <div className="flex flex-wrap justify-end gap-2">
        {merged.map((observation, index) => {
          const correctableId = correctableObservationIds
            ? observation.memberIds.find((id) => correctableObservationIds.has(id))
            : observation.id
          const itemId = `${itemIdPrefix}-${review.id}-${index}`
          return correctableId && <Button key={itemId} type="button" variant="default" className="h-auto min-h-11 w-full whitespace-normal sm:w-auto" aria-describedby={`${itemId}-title ${itemId}-text`} onClick={() => onCorrect?.(correctableId)}><Pencil aria-hidden="true" />Subsanar</Button>
        })}
        </div>
      </div>}
    </div>
  </section>
}
