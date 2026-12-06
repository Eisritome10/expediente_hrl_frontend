import type { ReviewDraftObservation } from '../../../types/entities.ts'
import { mergeObservationGroups } from './observation-merge.ts'
import { GENERAL_LINK, validateLink } from './observation-document-link.ts'
import { changedObservationGroups, pendingObservationGroups, validateEditNote, type EditableObservationGroup, type EditableReview } from './protocol-review-edit.ts'
import { REVIEW_TEXT_MAX_LENGTH } from './review-wizard-model.ts'
import type { ReviewStepId } from './review-wizard-steps.ts'

export function initialReviewEditModel(review: EditableReview) {
  return { observations: pendingObservationGroups(review), editNote: '' }
}

/** Conserva los ids emitidos; los documentos de un grupo se muestran sin expandirlos de nuevo. */
export function editObservationDraft(observation: EditableObservationGroup, review: EditableReview): ReviewDraftObservation {
  const members = review.observations.filter((item) => item.id !== null && observation.memberIds.includes(item.id))
  const merged = mergeObservationGroups(members)
  const fileIds = observation.grouped ? merged.flatMap((group) => group.replaceDocuments.flatMap((document) => document.fileId ? [document.fileId] : [])) : observation.link?.mode === 'EXISTING' ? [observation.link.fileId] : []
  const requestedDocuments = merged.flatMap((group) => group.addDocuments)
  return {
    key: observation.id, typeId: observation.typeId, text: observation.text,
    modifyDocuments: fileIds.length > 0, fileIds,
    addDocuments: observation.grouped ? requestedDocuments.length > 0 : observation.link?.mode === 'NEW', requestedDocuments,
    enableFields: false, editableFields: [],
  }
}

export function reviewEditHasChanges(initial: EditableObservationGroup[], current: EditableObservationGroup[], file: unknown): boolean {
  return Boolean(file) || changedObservationGroups(initial, current).length > 0
}

export function reviewEditStepError(step: ReviewStepId, observations: EditableObservationGroup[], editNote: string): string | null {
  if (step === 'observations' || step === 'summary') {
    if (!observations.length) return 'No hay observaciones pendientes.'
    for (const observation of observations) {
      if (!observation.typeId.trim()) return 'Selecciona el tipo de observación.'
      if (!observation.text.trim() || observation.text.trim().length > REVIEW_TEXT_MAX_LENGTH) return `Escribe la observación (máximo ${REVIEW_TEXT_MAX_LENGTH} caracteres).`
    }
  }
  if (step === 'requests' || step === 'summary') {
    for (const observation of observations) {
      if (observation.grouped) continue
      const error = validateLink(observation.link ?? GENERAL_LINK)
      if (error) return error
    }
  }
  return step === 'summary' ? validateEditNote(editNote) : null
}
