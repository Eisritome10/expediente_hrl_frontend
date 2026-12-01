import { useId, useState } from 'react'
import { Pencil } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { COMMITTEE_COLOR_CLASSES } from './committee-colors'
import { formatReviewDate } from './protocol-review-labels'
import { pendingReviews } from './pending-reviews'
import { ProtocolHistoryCard } from './ProtocolHistoryCard'
import { ProtocolReviewTimeline, type TimelineReview, type TimelineCorrection } from './ProtocolReviewTimeline'
import type { Committee, ProtocolReviewObservation, ProtocolStatus } from '@/types/entities'

/** Forma mínima compartida con el modal de subsanación. */
export interface PendingObservation {
  observationId?: string | null
  committee: Committee
  observations: ProtocolReviewObservation[]
  createdAt: string
  reviewer?: { fullName?: string; username?: string } | null
}

export function PendingObservationPanel({ reviews, corrections, status, currentCommittee, loading = false, error = false, emptyHistory, onCorrect, expedientNumber }: {
  reviews: TimelineReview[]
  corrections: TimelineCorrection[]
  status: ProtocolStatus
  currentCommittee: Committee | null
  loading?: boolean
  error?: boolean
  emptyHistory: string
  onCorrect?: (observationId: string) => void
  expedientNumber?: string
}) {
  const titleId = useId()
  const [chosenTab, setChosenTab] = useState<string | null>(null)
  const correctableReviewIds = new Set(pendingReviews(status, reviews).map((review) => review.id))
  const pending = reviews.filter((review) => review.outcome === 'OBSERVED')
    .map((review) => ({ ...review, observations: review.observations.filter((observation) => !observation.resolvedAt) }))
    .filter((review) => review.observations.length > 0)
  const pendingCount = pending.reduce((total, review) => total + review.observations.length, 0)
  const resolved = reviews.filter((review) => review.outcome === 'OBSERVED').flatMap((review) =>
    review.observations.flatMap((observation, index) => observation.resolvedAt ? [{ review, observation, index }] : []),
  ).sort((a, b) => new Date(b.observation.resolvedAt!).getTime() - new Date(a.observation.resolvedAt!).getTime())
  const groups = new Map<string, { items: typeof resolved; correction?: TimelineCorrection }>()
  for (const item of resolved) {
    const resolvedTime = new Date(item.observation.resolvedAt!).getTime()
    const correction = corrections.reduce<TimelineCorrection | undefined>((closest, candidate) => {
      const distance = Math.abs(new Date(candidate.createdAt).getTime() - resolvedTime)
      return distance <= 5000 && (!closest || distance < Math.abs(new Date(closest.createdAt).getTime() - resolvedTime)) ? candidate : closest
    }, undefined)
    const key = correction ? `correction-${correction.id}` : `resolved-${item.review.committee}-${resolvedTime}`
    const group = groups.get(key) ?? { items: [], correction }
    group.items.push(item)
    groups.set(key, group)
  }
  const showPendingCommittee = pending.some((review) => review.committee !== currentCommittee)
    || new Set(pending.map((review) => review.committee)).size > 1
  const unavailable = error && reviews.length === 0
  const summary = loading || unavailable ? undefined
    : `${pendingCount} ${pendingCount === 1 ? 'pendiente' : 'pendientes'} · ${resolved.length} ${resolved.length === 1 ? 'resuelta' : 'resueltas'}`
  const timeline = <ProtocolReviewTimeline reviews={reviews} corrections={corrections} resolvedGroups={Array.from(groups.values())} />

  return <ProtocolHistoryCard title="Observaciones" summary={summary}>
    {error && <Alert variant="destructive"><AlertDescription>No se pudieron cargar los dictámenes. Actualiza la página para intentarlo nuevamente.</AlertDescription></Alert>}
    {loading ? <div aria-busy="true" aria-label="Cargando observaciones"><Skeleton className="h-24 w-full" /></div>
      : unavailable ? corrections.length > 0 && timeline
        : <Tabs value={chosenTab ?? (pendingCount > 0 ? 'pending' : 'history')} onValueChange={setChosenTab} className="min-w-0 gap-4">
          <TabsList aria-label="Observaciones" className="h-auto max-w-full flex-wrap justify-start group-data-[orientation=horizontal]/tabs:h-auto">
            <TabsTrigger value="pending" className="h-auto flex-none whitespace-normal">Pendientes</TabsTrigger>
            <TabsTrigger value="resolved" className="h-auto flex-none whitespace-normal">Resueltas</TabsTrigger>
            <TabsTrigger value="history" className="h-auto flex-none whitespace-normal">Todo el historial</TabsTrigger>
          </TabsList>
          <TabsContent value="pending" forceMount className="min-w-0 data-[state=inactive]:hidden">
            {pendingCount > 0 && expedientNumber && <section aria-label="Envío de correcciones" className="mb-5 grid min-w-0 gap-2 bg-info-soft p-4 text-sm text-info-foreground">
              <h3 className="font-semibold">Cómo enviar tus correcciones</h3>
              <p>Envía las correcciones a ambos correos: <a className="underline [overflow-wrap:anywhere]" href="mailto:ciei@hrloreto.gob.pe">ciei@hrloreto.gob.pe</a> y <a className="underline [overflow-wrap:anywhere]" href="mailto:cieihrloreto@gmail.com">cieihrloreto@gmail.com</a>.</p>
              <p><strong>Asunto:</strong> Corrección de observaciones - Protocolo N.° {expedientNumber}</p>
              <p><strong>Mensaje:</strong> Indica tu nombre, el número de protocolo y explica qué observaciones corregiste.</p>
              <p><strong>Adjuntos:</strong> Adjunta los archivos corregidos e identifica a qué observación corresponde cada archivo.</p>
            </section>}
            {pendingCount === 0 ? <p>No hay observaciones pendientes.</p> : <ul className="m-0 grid list-none gap-5 p-0">
              {pending.flatMap((review) => review.observations.map((observation, index) => {
                const itemId = `${titleId}-${review.id}-${index}`
                const author = review.reviewer?.fullName || review.reviewer?.username
                return <li key={`${review.id}-${index}`} className="relative grid min-w-0 gap-3 pl-4 before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:bg-destructive-hover sm:grid-cols-[minmax(0,1fr)_auto]">
                  <div className="grid min-w-0 gap-2">
                    <h3 id={`${itemId}-title`} className="font-semibold">{observation.type?.name ?? 'General'}</h3>
                    <p id={`${itemId}-text`} className="whitespace-pre-wrap text-sm [overflow-wrap:anywhere]">{observation.text}</p>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {showPendingCommittee && <span className={`${COMMITTEE_COLOR_CLASSES[review.committee]} px-2 py-1 font-mono`}>{review.committee}</span>}
                      <span className="[overflow-wrap:anywhere]"><span className="font-mono">{formatReviewDate(review.createdAt)}</span>{author && ` · ${author}`}</span>
                    </div>
                  </div>
                  {onCorrect && observation.id && correctableReviewIds.has(review.id) && <Button type="button" className="justify-self-end" aria-describedby={`${itemId}-title ${itemId}-text`} onClick={() => onCorrect(observation.id!)}><Pencil aria-hidden="true" />Subsanar</Button>}
                </li>
              }))}
            </ul>}
          </TabsContent>
          <TabsContent value="resolved" forceMount className="min-w-0 data-[state=inactive]:hidden">
            {resolved.length === 0 ? <p>Aún no hay observaciones resueltas.</p> : <ul className="m-0 grid list-none gap-6 p-0">
              {Array.from(groups, ([key, group]) => <li key={key} className="grid min-w-0 gap-3">
                {group.items.map(({ review, observation, index }) => <div key={`${review.id}-${index}`} className="grid min-w-0 gap-2">
                  <h3 className="font-semibold">{observation.type?.name ?? 'General'}</h3>
                  <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{observation.text}</p>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className={`${COMMITTEE_COLOR_CLASSES[review.committee]} px-2 py-1 font-mono`}>{review.committee}</span>
                    <span className="[overflow-wrap:anywhere]">{formatReviewDate(review.createdAt)}{(review.reviewer?.fullName || review.reviewer?.username) && ` · ${review.reviewer?.fullName || review.reviewer?.username}`}</span>
                  </div>
                  <p className="font-mono text-xs">Subsanada el {formatReviewDate(observation.resolvedAt!)}</p>
                </div>)}
                {group.correction && <div className="grid min-w-0 gap-2 bg-muted p-3">
                  <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{group.correction.comment.trim() ? group.correction.comment : 'Sin comentario.'}</p>
                  <p className="font-mono text-xs">{formatReviewDate(group.correction.createdAt)}</p>
                </div>}
              </li>)}
            </ul>}
          </TabsContent>
          <TabsContent value="history" forceMount className="min-w-0 data-[state=inactive]:hidden">
            {reviews.length > 0 || corrections.length > 0 ? timeline : <p className="bg-muted p-4 text-sm font-medium [overflow-wrap:anywhere]">{emptyHistory}</p>}
          </TabsContent>
        </Tabs>}
  </ProtocolHistoryCard>
}
