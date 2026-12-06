import { useId, useState } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { formatReviewDate } from './protocol-review-labels'
import { pendingReviews } from './pending-reviews'
import { ProtocolHistoryCard } from './ProtocolHistoryCard'
import { ProtocolReviewTimeline, type TimelineReview, type TimelineCorrection } from './ProtocolReviewTimeline'
import { ObservationGroup } from './ObservationGroup'
import { countObservationGroups, groupObservationsByReview } from './observation-groups'
import type { ReviewReportsContext } from './ProtocolReviewReportsCard'
import type { Committee, ProtocolReviewObservation, ProtocolStatus } from '@/types/entities'

export function PendingObservationPanel({ reviews, corrections, status, currentCommittee, loading = false, error = false, emptyHistory, onCorrect, onRegisterCorrection, correctableObservationIds, reports }: {
  reviews: TimelineReview[]
  corrections: TimelineCorrection[]
  status: ProtocolStatus
  currentCommittee: Committee | null
  loading?: boolean
  error?: boolean
  emptyHistory: string
  onCorrect?: (observationId: string) => void
  onRegisterCorrection?: () => void
  correctableObservationIds?: ReadonlySet<string>
  reports?: ReviewReportsContext
}) {
  const titleId = useId()
  const [chosenTab, setChosenTab] = useState<string | null>(null)
  const correctableReviewIds = new Set(pendingReviews(status, reviews).map((review) => review.id))
  const pendingGroups = groupObservationsByReview(reviews.filter((review) => review.outcome === 'OBSERVED'), 'pending')
  const pendingCount = pendingGroups.reduce((total, group) => total + countObservationGroups(group.observations.map((item) => item.observation)), 0)
  const resolvedCount = reviews.filter((review) => review.outcome === 'OBSERVED').reduce((total, review) =>
    total + countObservationGroups(review.observations.filter((observation) => observation.resolvedAt !== null)), 0)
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
  const showPendingCommittee = pendingGroups.some((group) => group.review.committee !== currentCommittee)
    || new Set(pendingGroups.map((group) => group.review.committee)).size > 1
  const unavailable = error && reviews.length === 0
  const summary = loading || unavailable ? undefined
    : `${pendingCount} ${pendingCount === 1 ? 'pendiente' : 'pendientes'} · ${resolvedCount} ${resolvedCount === 1 ? 'resuelta' : 'resueltas'}`
  const timeline = <ProtocolReviewTimeline reviews={reviews} corrections={corrections} resolvedGroups={Array.from(groups.values())} />

  return <ProtocolHistoryCard title="Observaciones" summary={summary}>
    {error && <Alert variant="destructive"><AlertDescription>No se pudieron cargar los dictámenes. Actualiza la página para intentarlo nuevamente.</AlertDescription></Alert>}
    {loading ? <div aria-busy="true" aria-label="Cargando observaciones"><Skeleton className="h-24 w-full" /></div>
      : unavailable ? corrections.length > 0 && timeline
        : <Tabs value={chosenTab ?? (pendingCount > 0 ? 'pending' : 'history')} onValueChange={setChosenTab} className="min-w-0 gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <TabsList aria-label="Observaciones" className="h-auto max-w-full flex-wrap justify-start gap-1 p-1 group-data-[orientation=horizontal]/tabs:h-auto">
              <TabsTrigger value="pending" className="h-8 flex-none px-3 text-muted-foreground data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:font-semibold dark:data-[state=active]:bg-background dark:data-[state=active]:text-foreground">Pendientes</TabsTrigger>
              <TabsTrigger value="resolved" className="h-8 flex-none px-3 text-muted-foreground data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:font-semibold dark:data-[state=active]:bg-background dark:data-[state=active]:text-foreground">Resueltas</TabsTrigger>
              <TabsTrigger value="history" className="h-8 flex-none px-3 text-muted-foreground data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:font-semibold dark:data-[state=active]:bg-background dark:data-[state=active]:text-foreground">Todo el historial</TabsTrigger>
            </TabsList>
            {onRegisterCorrection && !loading && !error && <div className="flex min-w-0 flex-col gap-2 sm:items-end">
              <Button type="button" variant="outline" className="h-auto min-h-11 w-full whitespace-normal sm:w-auto" aria-label="Registrar subsanación recibida" aria-describedby={`${titleId}-register-help`} onClick={onRegisterCorrection}>Registrar subsanación recibida</Button>
              <p id={`${titleId}-register-help`} className="m-0 text-xs text-muted-foreground">Registra la subsanación que el investigador entregó por otro medio.</p>
            </div>}
          </div>
          <TabsContent value="pending" forceMount className="min-w-0 data-[state=inactive]:hidden">
            {pendingCount === 0 ? <p className="bg-muted p-4 text-sm text-muted-foreground">No hay observaciones pendientes.</p> : <ul className="m-0 grid list-none gap-3 p-0">
              {pendingGroups.map((group) => <li key={group.review.id}>
                <ObservationGroup
                  audience="staff"
                  review={group.review}
                  items={group.observations}
                  resolved={false}
                  defaultOpen
                  showCommittee={showPendingCommittee}
                  reports={reports}
                  canCorrect={correctableReviewIds.has(group.review.id)}
                  correctableObservationIds={correctableObservationIds}
                  onCorrect={onCorrect}
                  itemIdPrefix={titleId}
                />
              </li>)}
            </ul>}
          </TabsContent>
          <TabsContent value="resolved" forceMount className="min-w-0 data-[state=inactive]:hidden">
            {resolved.length === 0 ? <p className="bg-muted p-4 text-sm text-muted-foreground">Aún no hay observaciones resueltas.</p> : <ul className="m-0 grid list-none gap-3 p-0">
              {Array.from(groups, ([key, group]) => {
                // Se conserva la agrupación por corrección y dentro de ella cada dictamen
                // vuelve a ser un sub-colapsable con sus observaciones resueltas.
                const byReview = new Map<string, { review: TimelineReview; items: { observation: ProtocolReviewObservation; index: number }[] }>()
                for (const item of group.items) {
                  const entry = byReview.get(item.review.id) ?? { review: item.review, items: [] }
                  entry.items.push({ observation: item.observation, index: item.index })
                  byReview.set(item.review.id, entry)
                }
                return <li key={key} className="grid min-w-0 gap-3">
                  {Array.from(byReview.values(), ({ review, items }) => <ObservationGroup
                    audience="staff"
                    key={review.id}
                    review={review}
                    items={items}
                    resolved
                    defaultOpen={false}
                    showCommittee={false}
                    reports={reports}
                    canCorrect={false}
                    onCorrect={onCorrect}
                    itemIdPrefix={`${titleId}-resolved-${key}`}
                  />)}
                  {group.correction && <div className="grid min-w-0 gap-2 bg-muted p-3">
                    <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{group.correction.comment.trim() ? group.correction.comment : 'Sin comentario.'}</p>
                    <p className="font-mono text-xs">{formatReviewDate(group.correction.createdAt)}</p>
                  </div>}
                </li>
              })}
            </ul>}
          </TabsContent>
          <TabsContent value="history" forceMount className="min-w-0 data-[state=inactive]:hidden">
            {reviews.length > 0 || corrections.length > 0 ? timeline : <p className="bg-muted p-4 text-sm text-muted-foreground">{emptyHistory}</p>}
          </TabsContent>
        </Tabs>}
  </ProtocolHistoryCard>
}
