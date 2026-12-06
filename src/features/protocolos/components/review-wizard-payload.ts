import type { ReviewDraftObservation, ReviewDraftPayload, ReviewDraftStep } from '../../../types/entities.ts'
import { newReviewObservation } from './review-wizard-model.ts'
import { clampReviewStep, REVIEW_STEP_ORDER } from './review-wizard-steps.ts'

function copyObservation(obs: ReviewDraftObservation): ReviewDraftObservation {
  return {
    key: obs.key, typeId: obs.typeId, text: obs.text,
    modifyDocuments: obs.modifyDocuments, fileIds: [...obs.fileIds],
    addDocuments: obs.addDocuments, requestedDocuments: [...obs.requestedDocuments],
    enableFields: obs.enableFields, editableFields: [...obs.editableFields],
  }
}

/** Conserva incluso listas de toggles apagados y texto sin terminar para el autoguardado. */
export function buildReviewDraftPayload(input: {
  observations: readonly ReviewDraftObservation[]
  step: ReviewDraftStep
  maxStep: ReviewDraftStep
}): ReviewDraftPayload {
  const step = clampReviewStep(input.step)
  const maxStep = clampReviewStep(input.maxStep)
  return {
    observations: input.observations.map(copyObservation), step,
    maxStep: REVIEW_STEP_ORDER.indexOf(maxStep) < REVIEW_STEP_ORDER.indexOf(step) ? step : maxStep,
  }
}

/** Compara el contenido persistido, independientemente del orden de las propiedades del objeto. */
export function reviewPayloadsEqual(a: ReviewDraftPayload, b: ReviewDraftPayload): boolean {
  if (a.step !== b.step || a.maxStep !== b.maxStep) return false
  return JSON.stringify(a.observations.map(copyObservation)) === JSON.stringify(b.observations.map(copyObservation))
}

export function restoreReviewDraft(payload: ReviewDraftPayload, context: {
  typeIds: readonly string[] | null
  fileIds: readonly string[]
}): ReviewDraftPayload & { dropped: boolean } {
  const types = context.typeIds === null ? null : new Set(context.typeIds)
  const files = new Set(context.fileIds)
  let dropped = payload.observations.length > 1
  const observations = payload.observations.slice(0, 1).map((obs) => {
    const next = copyObservation(obs)
    next.fileIds = next.fileIds.filter((id) => files.has(id))
    if (next.fileIds.length !== obs.fileIds.length) dropped = true
    if (next.typeId && types !== null && !types.has(next.typeId)) {
      next.typeId = ''
      dropped = true
    }
    return next
  })
  if (observations.length === 0) observations.push(newReviewObservation('review-observation-1'))
  return { ...buildReviewDraftPayload({ ...payload, observations }), dropped }
}
