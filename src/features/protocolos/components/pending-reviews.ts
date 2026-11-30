/** Devuelve cada dictamen de la etapa activa con solo sus observaciones pendientes. */
export function pendingReviews<T extends { committee: string; outcome: string; observations: { resolvedAt: string | null }[] }>(status: string | undefined, reviews: T[]): T[] {
  const committee = status === 'CIC_OBSERVED' ? 'CIC' : status === 'CIEI_OBSERVED' ? 'CIEI' : null
  if (!committee) return []
  return reviews.filter((review) => review.committee === committee && review.outcome === 'OBSERVED')
    .map((review) => ({ ...review, observations: review.observations.filter((observation) => !observation.resolvedAt) }))
    .filter((review) => review.observations.length > 0)
}
