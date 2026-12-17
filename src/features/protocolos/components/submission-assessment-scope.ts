type AssessmentScope = { required: string[]; optional: string[] }

export type ReviewObservationScopeSource = {
  id: string | null
  document?: { fileId?: string } | null
  requiresNewDocument?: boolean
  editableFields?: readonly string[] | null
}

export function splitAssessmentScope(observations: readonly {
  id: string
  document?: { fileId?: string } | null
  requiresNewDocument?: boolean
  editableFields?: readonly string[] | null
}[]): AssessmentScope {
  const required: string[] = []
  const optional: string[] = []
  for (const observation of observations) {
    const hasRequest = Boolean(observation.document?.fileId || observation.requiresNewDocument)
    ;(hasRequest ? required : optional).push(observation.id)
  }
  return { required, optional }
}

/** Calcula los campos obligatorios y opcionales de evaluación para un envío de subsanación. */
export function assessmentScopeForSubmission(
  observations: readonly { id: string }[],
  reviews: readonly { observations: readonly ReviewObservationScopeSource[] }[],
) {
  const byId = new Map(reviews.flatMap((review) => review.observations).map((observation) => [observation.id, observation]))
  return splitAssessmentScope(observations.map((observation) => {
    const reviewObservation = byId.get(observation.id)
    return reviewObservation ? { ...reviewObservation, id: observation.id } : { id: observation.id, requiresNewDocument: true }
  }))
}

export function buildAssessmentIds(split: AssessmentScope, selectedOptional: ReadonlySet<string>): string[] {
  return [...new Set([...split.required, ...split.optional.filter(id => selectedOptional.has(id))])]
}

export function isAssessmentComplete(pendingRequiredIds: readonly string[], chosenIds: readonly string[]): boolean {
  const chosen = new Set(chosenIds)
  return pendingRequiredIds.every(id => chosen.has(id))
}
