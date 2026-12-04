import { useId, useState } from 'react'
import { ChevronDown, Pencil } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { ProtocolFileRow } from '@/features/protocolos/components/ProtocolFileRow'
import { protocolFileTitle, type ReviewReportsContext } from '@/features/protocolos/components/ProtocolReviewReportsCard'
import { COMMITTEE_COLOR_CLASSES } from './committee-colors'
import { formatReviewDate } from './protocol-review-labels'
import { observationCountLabel, observationEditableFieldsLabel, summarizeObservationTypes, type GroupableObservation } from './observation-groups'
import { observationDocumentLabel } from './observation-document-link'
import type { Committee, ProtocolReviewObservation } from '@/types/entities'

interface ObservationGroupReview<O extends GroupableObservation> {
  id: string
  committee: Committee
  createdAt: string
  observations: O[]
  reviewer?: { fullName?: string; username?: string } | null
}

/** Sub-colapsable de un dictamen: agrupa sus observaciones visibles y su informe. */
export function ObservationGroup<O extends GroupableObservation>({
  review,
  items,
  resolved,
  defaultOpen,
  showCommittee,
  reports,
  canCorrect,
  onCorrect,
  itemIdPrefix,
}: {
  review: ObservationGroupReview<O>
  items: { observation: O; index: number }[]
  resolved: boolean
  defaultOpen: boolean
  showCommittee: boolean
  reports?: ReviewReportsContext
  canCorrect: boolean
  onCorrect?: (observationId: string) => void
  itemIdPrefix: string
}) {
  const contentId = useId()
  const [open, setOpen] = useState(defaultOpen)
  const types = summarizeObservationTypes({ observations: items })
  const author = review.reviewer?.fullName || review.reviewer?.username
  const summary = items.length > 1
    ? `${items.map(({ observation }) => observation.text).join(' · ')} (${observationCountLabel(items.length)})`
    : items[0]?.observation.text ?? ''
  const report = reports?.reportFor(review.id)
  const canEditReport = reports?.canEdit(review.id) ?? false

  return <section className={cn('relative grid min-w-0 gap-3 bg-muted py-3 pl-4 pr-3 before:absolute before:inset-y-0 before:left-0 before:w-[3px]',
    resolved ? 'before:bg-primary' : 'before:bg-destructive-hover')}>
    <h3 className="m-0">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((value) => !value)}
        className="grid min-h-11 w-full min-w-0 gap-2 text-left focus-visible:outline-2 focus-visible:outline-ring sm:min-h-9"
      >
        <span className={cn('flex min-w-0 flex-wrap items-center gap-2', open ? 'justify-end' : 'justify-between')}>
          {!open && <span className="flex min-w-0 flex-wrap items-center gap-2">
            {types.map((type) => <span key={type} className="bg-background px-2 py-1 text-xs font-semibold">{type}</span>)}
          </span>}
          <ChevronDown aria-hidden="true" className={cn('size-4 shrink-0 transition-transform motion-reduce:transition-none', open && 'rotate-180')} />
        </span>
        {!open && <span className="line-clamp-2 text-sm [overflow-wrap:anywhere]">{summary}</span>}
        <span className="flex min-w-0 flex-wrap items-center gap-2 font-mono text-xs tabular-nums text-muted-foreground">
          {(showCommittee || resolved) && <span className={cn(COMMITTEE_COLOR_CLASSES[review.committee], 'px-2 py-1 font-mono')}>{review.committee}</span>}
          <span className="[overflow-wrap:anywhere]"><span className="font-mono">{formatReviewDate(review.createdAt)}</span>{author && ` · ${author}`}</span>
          <span aria-hidden="true">·</span>
          <span>{observationCountLabel(items.length)}</span>
          <span aria-hidden="true">·</span>
          <span>{resolved ? 'Resuelta' : 'Pendiente'}</span>
        </span>
      </button>
    </h3>
    <div id={contentId} hidden={!open} className={!open ? 'hidden' : 'grid min-w-0 gap-3'}>
      {items.map(({ observation, index }) => {
        const itemId = `${itemIdPrefix}-${review.id}-${index}`
        const documentLabel = observationDocumentLabel(observation as O & Partial<Pick<ProtocolReviewObservation, 'requiresNewDocument' | 'document'>>)
        const editableFields = observationEditableFieldsLabel(observation)
        return <div key={itemId} className="grid min-w-0 gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div className="grid min-w-0 gap-2">
            <p className="m-0 text-xs font-semibold text-muted-foreground">Tipo de observación</p>
            <h4 id={`${itemId}-title`} className="w-fit bg-background px-2 py-1 text-xs font-semibold">{observation.type?.name ?? 'General'}</h4>
            <p className="m-0 text-xs font-semibold text-muted-foreground">Descripción</p>
            <p id={`${itemId}-text`} className="whitespace-pre-wrap text-sm [overflow-wrap:anywhere]">{observation.text}</p>
            {documentLabel && <p className="m-0 w-fit bg-background px-2 py-1 text-xs font-medium [overflow-wrap:anywhere]">
              {documentLabel.text}
              {documentLabel.superseded && <span className="ml-2 bg-muted px-1.5">Reemplazado</span>}
            </p>}
            {editableFields && <p className="m-0 w-fit bg-background px-2 py-1 text-xs font-medium [overflow-wrap:anywhere]">Campos habilitados: {editableFields}</p>}
            {resolved && observation.resolvedAt && <p className="font-mono text-xs text-muted-foreground">Subsanada el {formatReviewDate(observation.resolvedAt)}</p>}
          </div>
          {onCorrect && observation.id && canCorrect && !resolved && <Button type="button" className="w-full sm:w-auto sm:self-center" aria-describedby={`${itemId}-title ${itemId}-text`} onClick={() => onCorrect(observation.id!)}><Pencil aria-hidden="true" />Subsanar</Button>}
        </div>
      })}
      {reports && <div className="grid min-w-0 gap-3">
        {reports.isPending ? <Skeleton role="status" aria-label="Cargando informes" className="h-16 w-full" />
          : reports.isError ? <Alert variant="destructive"><AlertDescription>{reports.errorMessage}<Button type="button" variant="ghost" onClick={() => reports.refetch()}>Reintentar</Button></AlertDescription></Alert>
            : report ? <div className="grid min-w-0 gap-2">
              <p className="m-0 text-xs font-semibold text-muted-foreground">Archivo adjunto</p>
              <ProtocolFileRow protocolId={reports.protocolId} scope={reports.scope} file={report} status={reports.status} title={protocolFileTitle(report)} onEditReview={canEditReport ? () => reports.edit(review.id) : undefined} />
            </div>
              : !resolved && canEditReport ? <div className="flex w-full min-w-0 flex-col gap-3 bg-muted p-3 sm:flex-row sm:items-center">
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">Dictamen {review.committee} del {new Date(review.createdAt).toLocaleDateString('es-PE')}</span>
                  <span className="block text-sm text-muted-foreground sm:text-xs">Sin informe adjunto</span>
                </span>
                <Button type="button" variant="warning" className="min-h-11" aria-label={`Editar dictamen ${review.committee}`} onClick={() => reports.edit(review.id)}><Pencil aria-hidden="true" />Editar</Button>
              </div>
                : null}
      </div>}
    </div>
  </section>
}
