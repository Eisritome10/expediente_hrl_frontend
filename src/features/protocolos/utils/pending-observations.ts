interface ObservationReview {
  outcome: string
  observations: readonly { resolvedAt: string | null; groupId?: string | null }[]
}

export function pendingObservations(reviews: readonly ObservationReview[]) {
  const count = reviews.reduce((total, review) => {
    if (review.outcome !== 'OBSERVED') return total
    const groups = new Set<string>()
    let pending = 0
    for (const observation of review.observations) {
      if (observation.resolvedAt) continue
      if (observation.groupId == null) pending++
      else groups.add(observation.groupId)
    }
    return total + pending + groups.size
  }, 0)
  const hasObservations = reviews.some((review) => review.outcome === 'OBSERVED' && review.observations.length > 0)
  return { count, hasObservations }
}
