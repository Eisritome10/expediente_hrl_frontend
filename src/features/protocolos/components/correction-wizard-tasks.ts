import type { ObservationDocument } from '../../../types/entities.ts'
import { editableFieldsLabel, unionEditableFields } from './protocol-editable-fields.ts'

/** Observación lista para mostrarse como tarea en el asistente de corrección. */
export type WizardObservation = {
  id: string
  text: string
  committee: string
  reviewId: string
  typeName: string | null
  editableFields: string[]
  requiresNewDocument: boolean
  document: ObservationDocument | null
}

/** Forma mínima de un dictamen para extraer sus observaciones corregibles. */
type WizardReviewLike = {
  id: string
  committee: string
  observations: readonly {
    id: string | null
    resolvedAt: string | null
    type: { name: string } | null
    text: string
    requiresNewDocument: boolean
    editableFields: string[]
    document: ObservationDocument | null
  }[]
}

/** Observaciones pendientes y corregibles, en el orden de dictámenes y observaciones. */
export function wizardObservationsFromReviews(
  reviews: readonly WizardReviewLike[],
  correctableIds: ReadonlySet<string>,
): WizardObservation[] {
  const result: WizardObservation[] = []
  for (const review of reviews) {
    for (const observation of review.observations) {
      if (observation.id === null) continue
      if (observation.resolvedAt !== null) continue
      if (!correctableIds.has(observation.id)) continue
      result.push({
        id: observation.id,
        text: observation.text,
        committee: review.committee,
        reviewId: review.id,
        typeName: observation.type?.name ?? null,
        editableFields: [...(observation.editableFields ?? [])],
        requiresNewDocument: observation.requiresNewDocument,
        document: observation.document,
      })
    }
  }
  return result
}

/** Una observación es general cuando no pide editar datos ni tocar documentos. */
export function isGeneralObservation(
  o: Pick<WizardObservation, 'editableFields' | 'requiresNewDocument' | 'document'>,
): boolean {
  return unionEditableFields([o.editableFields]).length === 0
    && !o.document
    && !o.requiresNewDocument
}

export type ObservationTaskKind = 'DATA' | 'REPLACE' | 'ADD' | 'GENERAL'

export type ObservationTask = { kind: ObservationTaskKind; label: string }

/** Tareas que exige una observación, en el orden en que se resuelven. */
export function observationTasks(
  o: Pick<WizardObservation, 'editableFields' | 'requiresNewDocument' | 'document'>,
): ObservationTask[] {
  const tasks: ObservationTask[] = []
  if (unionEditableFields([o.editableFields]).length > 0) {
    tasks.push({ kind: 'DATA', label: `Editar: ${editableFieldsLabel(o.editableFields)}` })
  }
  if (o.document) {
    tasks.push({ kind: 'REPLACE', label: `Reemplazar «${o.document.documentName ?? 'Protocolo'}»` })
  }
  if (o.requiresNewDocument) {
    tasks.push({ kind: 'ADD', label: 'Agregar un documento nuevo' })
  }
  if (tasks.length === 0) {
    tasks.push({ kind: 'GENERAL', label: 'Responder con el detalle de la corrección' })
  }
  return tasks
}

/** Conteo de tareas por tipo sobre un conjunto de observaciones. */
export function summarizeTasks(
  observations: readonly Pick<WizardObservation, 'editableFields' | 'requiresNewDocument' | 'document'>[],
): { data: number; replace: number; add: number; general: number; total: number } {
  const counts = { data: 0, replace: 0, add: 0, general: 0 }
  for (const observation of observations) {
    for (const task of observationTasks(observation)) {
      if (task.kind === 'DATA') counts.data += 1
      else if (task.kind === 'REPLACE') counts.replace += 1
      else if (task.kind === 'ADD') counts.add += 1
      else counts.general += 1
    }
  }
  return {
    ...counts,
    total: counts.data + counts.replace + counts.add + counts.general,
  }
}
