interface ObservationReview {
  outcome: string
  observations: readonly { resolvedAt: string | null }[]
}

export function pendingObservations(reviews: readonly ObservationReview[]) {
  const count = reviews.reduce((total, review) => review.outcome === 'OBSERVED'
    ? total + review.observations.filter((observation) => !observation.resolvedAt).length
    : total, 0)
  const hasObservations = reviews.some((review) => review.outcome === 'OBSERVED' && review.observations.length > 0)
  return { count, hasObservations }
}
