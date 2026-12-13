import type { ReviewDraftObservation } from '../../../types/entities.ts'
import { documentNameKey } from './document-name-key.ts'
import { mergeObservationGroups } from './observation-merge.ts'
import { GENERAL_LINK, linksEqual, validateLink } from './observation-document-link.ts'
import { changedObservationGroups, pendingObservationGroups, validateEditNote, type EditableObservationGroup, type EditableReview } from './protocol-review-edit.ts'
import { REVIEW_TEXT_MAX_LENGTH, blockedNameMessage, blockedNameReason, type RequestedNameBlocklist } from './review-wizard-model.ts'
import type { ReviewStepId } from './review-wizard-steps.ts'

export type ReviewEditValidationContext = {
  initial: readonly EditableObservationGroup[]
  blocklist?: RequestedNameBlocklist
}

export function initialReviewEditModel(review: EditableReview) {
  return { observations: pendingObservationGroups(review), editNote: '' }
}

/** Conserva los ids emitidos; los documentos de un grupo se muestran sin expandirlos de nuevo. */
export function editObservationDraft(observation: EditableObservationGroup, review: EditableReview): ReviewDraftObservation {
  const members = review.observations.filter((item) => item.id !== null && observation.memberIds.includes(item.id))
  const merged = mergeObservationGroups(members)
  const fileIds = observation.grouped ? merged.flatMap((group) => group.replaceDocuments.flatMap((document) => document.fileId ? [document.fileId] : [])) : observation.link?.mode === 'EXISTING' ? [observation.link.fileId] : []
  const requestedDocuments = observation.grouped
    ? merged.flatMap((group) => group.addDocuments)
    : observation.link?.mode === 'NEW' && observation.link.documentName ? [observation.link.documentName] : []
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

export function reviewEditStepError(
  step: ReviewStepId,
  observations: EditableObservationGroup[],
  editNote: string,
  context?: ReviewEditValidationContext,
): string | null {
  if (step === 'observations' || step === 'summary') {
    if (!observations.length) return 'No hay observaciones pendientes.'
    for (const observation of observations) {
      if (!observation.typeId.trim()) return 'Selecciona el tipo de observación.'
      if (!observation.text.trim() || observation.text.trim().length > REVIEW_TEXT_MAX_LENGTH) return `Escribe la observación (máximo ${REVIEW_TEXT_MAX_LENGTH} caracteres).`
    }
  }
  if (step === 'requests' || step === 'summary') {
    const initialById = new Map((context?.initial ?? []).map((observation) => [observation.id, observation]))
    for (const observation of observations) {
      if (observation.grouped) continue
      const link = observation.link ?? GENERAL_LINK
      const original = initialById.get(observation.id)?.link
      // La edición aplica la misma blocklist que el asistente de observación:
      // los nombres vigentes o ya pedidos en otra observación pendiente se bloquean.
      if (context?.blocklist && link.mode === 'NEW' && !(original && linksEqual(link, original))) {
        const reason = blockedNameReason(link.documentName ?? '', context.blocklist)
        if (reason) return blockedNameMessage(reason, link.documentName ?? '')
      }
      const error = context
        ? validateLink(link, original)
        : validateLink(link, link)
      if (error) return error
    }
    if (context) {
      // Solo los vínculos NEW cambiados participan del choque entre sí: las observaciones
      // antiguas sin cambios pueden repetir nombre y el backend no las revalida.
      const newLinks = observations
        .filter((observation) => !observation.grouped)
        .map((observation) => ({ id: observation.id, link: observation.link ?? GENERAL_LINK }))
        .filter((item) => item.link.mode === 'NEW')
        .map((item) => ({ id: item.id, link: item.link, key: documentNameKey(item.link.documentName ?? '') }))
        .filter((item) => item.key.length > 0)
      const changedDuplicate = newLinks.some((item) =>
        !linksEqual(item.link, initialById.get(item.id)?.link ?? GENERAL_LINK)
        && newLinks.some((other) => other.id !== item.id && other.key === item.key),
      )
      if (changedDuplicate) return 'Ya solicitaste un documento con ese nombre.'
    }
  }
  return step === 'summary' ? validateEditNote(editNote) : null
}
