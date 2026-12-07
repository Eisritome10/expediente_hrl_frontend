import { Alert, Button, Skeleton, Stack, Tabs } from '@hrl/core-ui'
import { useId, useState } from 'react'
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
  const activeTab = chosenTab ?? (pendingCount > 0 ? 'pending' : 'history')
  const tabKeys = ['pending', 'resolved', 'history']
  const timeline = <ProtocolReviewTimeline reviews={reviews} corrections={corrections} resolvedGroups={Array.from(groups.values())} />

  return <ProtocolHistoryCard title="Observaciones" summary={summary}>
    {error && <Alert tone="error">No se pudieron cargar los dictámenes. Actualiza la página para intentarlo nuevamente.</Alert>}
    {loading ? <div aria-busy="true" aria-label="Cargando observaciones"><Skeleton height={96} /></div>
      : unavailable ? corrections.length > 0 && timeline
        : <Stack gap={4} className="ex-protocolo-observations__tabs-content">
          <Stack className="ex-protocolo-observations__toolbar">
            <div className="ex-protocolo-observations__tabs" ref={(element) => {
              const list = element?.querySelector('.hrl-tabs')
              if (!list) return
              list.setAttribute('role', 'tablist')
              list.setAttribute('aria-label', 'Observaciones')
              const buttons = Array.from(list.querySelectorAll<HTMLButtonElement>('button'))
              buttons.forEach((button, index) => {
                const key = tabKeys[index]
                button.setAttribute('role', 'tab')
                button.setAttribute('aria-selected', String(key === activeTab))
                button.setAttribute('aria-controls', `${titleId}-panel-${key}`)
                button.id = `${titleId}-tab-${key}`
                button.tabIndex = key === activeTab ? 0 : -1
                button.onkeydown = (event) => {
                  const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1
                    : event.key === 'ArrowRight' ? (index + 1) % buttons.length
                    : event.key === 'ArrowLeft' ? (index + buttons.length - 1) % buttons.length : null
                  if (next === null) return
                  event.preventDefault()
                  buttons[next].click()
                  buttons[next].focus()
                }
              })
            }}>
              <Tabs active={activeTab} onChange={setChosenTab} tabs={[
                { key: 'pending', label: 'Pendientes' },
                { key: 'resolved', label: 'Resueltas' },
                { key: 'history', label: 'Todo el historial' },
              ]} />
            </div>
            {onRegisterCorrection && !loading && !error && <Stack className="ex-protocolo-observations__register">
              <Button type="button" tone="ghost" className="ex-protocolo-observations__responsive-action" aria-label="Registrar subsanación recibida" aria-describedby={`${titleId}-register-help`} onClick={onRegisterCorrection}>Registrar subsanación recibida</Button>
              <p id={`${titleId}-register-help`} className="ex-protocolo-observations__hint">Registra la subsanación que el investigador entregó por otro medio.</p>
            </Stack>}
          </Stack>
          <div role="tabpanel" tabIndex={0} id={`${titleId}-panel-pending`} aria-labelledby={`${titleId}-tab-pending`} hidden={activeTab !== 'pending'} className="ex-protocolo-observations__panel">
            {pendingCount === 0 ? <p className="ex-protocolo-observations__empty">No hay observaciones pendientes.</p> : <ul className="ex-protocolo-observations__groups">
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
          </div>
          <div role="tabpanel" tabIndex={0} id={`${titleId}-panel-resolved`} aria-labelledby={`${titleId}-tab-resolved`} hidden={activeTab !== 'resolved'} className="ex-protocolo-observations__panel">
            {resolved.length === 0 ? <p className="ex-protocolo-observations__empty">Aún no hay observaciones resueltas.</p> : <ul className="ex-protocolo-observations__groups">
              {Array.from(groups, ([key, group]) => {
                // Se conserva la agrupación por corrección y dentro de ella cada dictamen
                // vuelve a ser un sub-colapsable con sus observaciones resueltas.
                const byReview = new Map<string, { review: TimelineReview; items: { observation: ProtocolReviewObservation; index: number }[] }>()
                for (const item of group.items) {
                  const entry = byReview.get(item.review.id) ?? { review: item.review, items: [] }
                  entry.items.push({ observation: item.observation, index: item.index })
                  byReview.set(item.review.id, entry)
                }
                return <li key={key} className="ex-protocolo-observations__section">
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
                  {group.correction && <Stack className="ex-protocolo-observations__correction">
                    <p className="ex-protocolo-observations__text">{group.correction.comment.trim() ? group.correction.comment : 'Sin comentario.'}</p>
                    <p className="ex-protocolo-observations__timestamp">{formatReviewDate(group.correction.createdAt)}</p>
                  </Stack>}
                </li>
              })}
            </ul>}
          </div>
          <div role="tabpanel" tabIndex={0} id={`${titleId}-panel-history`} aria-labelledby={`${titleId}-tab-history`} hidden={activeTab !== 'history'} className="ex-protocolo-observations__panel">
            {reviews.length > 0 || corrections.length > 0 ? timeline : <p className="ex-protocolo-observations__empty">{emptyHistory}</p>}
          </div>
        </Stack>}
  </ProtocolHistoryCard>
}
