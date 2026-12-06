type AssessmentScope = { required: string[]; optional: string[] }

export function splitAssessmentScope(observations: readonly {
  id: string
  document?: { fileId?: string } | null
  requiresNewDocument?: boolean
  editableFields?: readonly string[] | null
}[]): AssessmentScope {
  const required: string[] = []
  const optional: string[] = []
  for (const observation of observations) {
    const hasRequest = Boolean(observation.document?.fileId || observation.requiresNewDocument || observation.editableFields?.length)
    ;(hasRequest ? required : optional).push(observation.id)
  }
  return { required, optional }
}

export function buildAssessmentIds(split: AssessmentScope, selectedOptional: ReadonlySet<string>): string[] {
  return [...new Set([...split.required, ...split.optional.filter(id => selectedOptional.has(id))])]
}

export function isAssessmentComplete(pendingRequiredIds: readonly string[], chosenIds: readonly string[]): boolean {
  const chosen = new Set(chosenIds)
  return pendingRequiredIds.every(id => chosen.has(id))
}
