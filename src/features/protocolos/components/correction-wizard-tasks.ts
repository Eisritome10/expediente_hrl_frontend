import type { ObservationDocument } from '../../../types/entities.ts'
import { mergeObservationGroups, splitAddDocumentText, type ReplaceDocument } from './observation-merge.ts'
import { normalizeDocumentName } from './protocol-file-rules.ts'
import { EDITABLE_FIELD_LABELS, editableFieldsLabel, unionEditableFields } from './protocol-editable-fields.ts'

/** Observación lista para mostrarse como tarea en el asistente de corrección. */
export type WizardObservation = {
  id: string
  groupId: string | null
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
    groupId?: string | null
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
        groupId: observation.groupId ?? null,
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

export type WizardTaskGroup = {
  id: string
  memberIds: string[]
  observations: WizardObservation[]
  committee: string
  reviewId: string
  typeName: string | null
  text: string
  editableFields: string[]
  replaceDocuments: ReplaceDocument[]
  addDocuments: string[]
  general: boolean
}

/** Fusiona las hijas por dictamen sin alterar el orden global de primera aparición. */
export function groupWizardObservations(observations: readonly WizardObservation[]): WizardTaskGroup[] {
  const byReview = new Map<string, { observation: WizardObservation; index: number }[]>()
  observations.forEach((observation, index) => {
    const members = byReview.get(observation.reviewId) ?? []
    members.push({ observation, index })
    byReview.set(observation.reviewId, members)
  })

  return [...byReview.values()]
    .flatMap((members) => mergeObservationGroups(members.map(({ observation, index }) => ({
      ...observation,
      resolvedAt: null,
      originalObservation: observation,
      index,
    }))))
    .sort((a, b) => a.index - b.index)
    .map((group) => ({
      id: group.id,
      memberIds: group.memberIds,
      observations: group.members.map((member) => member.originalObservation),
      committee: group.committee,
      reviewId: group.reviewId,
      typeName: group.typeName,
      text: group.baseText,
      editableFields: group.mergedEditableFields,
      replaceDocuments: group.replaceDocuments,
      addDocuments: group.addDocuments,
      general: group.mergedEditableFields.length === 0
        && group.replaceDocuments.length === 0
        && group.addDocuments.length === 0,
    }))
}

export type ChangeSection = {
  kind: 'FIELDS' | 'REPLACE' | 'ADD' | 'GENERAL'
  title: string
  items: string[]
}

export function wizardChangeSections(
  group: Pick<WizardTaskGroup, 'editableFields' | 'replaceDocuments' | 'addDocuments' | 'general'>,
): ChangeSection[] {
  const sections: ChangeSection[] = []
  const fields = unionEditableFields([group.editableFields])
  if (fields.length > 0) {
    sections.push({
      kind: 'FIELDS', title: 'Campos a completar',
      items: fields.map((field) => EDITABLE_FIELD_LABELS[field]),
    })
  }
  if (group.replaceDocuments.length > 0) {
    sections.push({
      kind: 'REPLACE', title: 'Archivos a corregir',
      items: group.replaceDocuments.map((document) => `${document.name} (v${document.version})`),
    })
  }
  if (group.addDocuments.length > 0) {
    sections.push({ kind: 'ADD', title: 'Archivos a agregar', items: [...group.addDocuments] })
  }
  if (sections.length === 0) {
    sections.push({ kind: 'GENERAL', title: 'Observación general', items: [GENERAL_OBSERVATION_COPY] })
  }
  return sections
}

export function countWizardGroups(observations: readonly WizardObservation[]): number {
  return groupWizardObservations(observations).length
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

export const GENERAL_OBSERVATION_COPY = 'Observación general: responde con el detalle de la corrección.'

/** Nombre explícito del pedido; las observaciones antiguas pueden no incluirlo. */
export function requestedDocumentName(o: { requiresNewDocument?: boolean; text?: string }): string | null {
  return o.requiresNewDocument ? splitAddDocumentText(o.text ?? '').documentName || null : null
}

/** Propone el primer pedido sin nombre ocupado, conservando uno que ya coincida. */
export function proposedDocumentName(
  observations: readonly { requiresNewDocument?: boolean; text?: string }[],
  existingNames: readonly string[],
  currentName: string | null = null,
): string | null {
  const occupied = new Set(existingNames.map(normalizeDocumentName))
  const available = observations.map(requestedDocumentName)
    .filter((name): name is string => name !== null && !occupied.has(normalizeDocumentName(name)))
  return available.find((name) => currentName !== null && normalizeDocumentName(name) === normalizeDocumentName(currentName))
    ?? available[0] ?? null
}

/** Cada alta consume un archivo; un destino compartido se reemplaza una sola vez. */
export function requiredFileCount(tasks: readonly (Pick<ObservationTask, 'kind'> & { targetFileId?: string | null })[]): number {
  const targets = new Set<string>()
  let count = 0
  for (const task of tasks) {
    if (task.kind === 'ADD') count += 1
    if (task.kind !== 'REPLACE') continue
    if (task.targetFileId != null) {
      if (targets.has(task.targetFileId)) continue
      targets.add(task.targetFileId)
    }
    count += 1
  }
  return count
}

/** Tareas que exige una observación, en el orden en que se resuelven. */
export function observationTasks(
  o: Pick<WizardObservation, 'editableFields' | 'requiresNewDocument' | 'document'> & { text?: string },
): ObservationTask[] {
  const tasks: ObservationTask[] = []
  if (unionEditableFields([o.editableFields]).length > 0) {
    tasks.push({ kind: 'DATA', label: `Editar: ${editableFieldsLabel(o.editableFields)}` })
  }
  if (o.document) {
    tasks.push({ kind: 'REPLACE', label: `Reemplazar «${o.document.documentName ?? 'Protocolo'}»` })
  }
  if (o.requiresNewDocument) {
    const name = requestedDocumentName(o)
    tasks.push({ kind: 'ADD', label: name ? `Agregar «${name}»` : 'Agregar un documento nuevo' })
  }
  if (tasks.length === 0) {
    tasks.push({ kind: 'GENERAL', label: GENERAL_OBSERVATION_COPY })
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

/** Una ranura por pedido; cada archivo solo puede ocupar una ranura. */
export function wizardDocumentSlots<T extends { id: string; action: 'REPLACE' | 'ADD'; targetFileId: string | null; documentName: string | null }>(
  groups: readonly Pick<WizardTaskGroup, 'id' | 'replaceDocuments' | 'addDocuments'>[],
  files: readonly T[],
) {
  const used = new Set<string>()
  const replace = groups.flatMap((group) => group.replaceDocuments.map((document, index) => {
    const file = files.find((item) => !used.has(item.id) && item.action === 'REPLACE' && item.targetFileId === document.fileId)
    if (file) used.add(file.id)
    return { key: `${group.id}-replace-${index}`, action: 'REPLACE' as const, document, file: file ?? null }
  }))
  const add = groups.flatMap((group) => group.addDocuments.map((name, index) => ({
    key: `${group.id}-add-${index}`, action: 'ADD' as const, name, file: null as T | null,
  })))
  // Asigna primero los nombres expl?citos, despu?s los pedidos gen?ricos.
  for (const slot of [...add.filter((slot) => slot.name !== 'Documento nuevo'), ...add.filter((slot) => slot.name === 'Documento nuevo')]) {
    const file = files.find((item) => !used.has(item.id) && item.action === 'ADD'
      && (slot.name === 'Documento nuevo' || normalizeDocumentName(item.documentName ?? '') === normalizeDocumentName(slot.name)))
    if (file) { used.add(file.id); slot.file = file }
  }
  return { replace, add, unassigned: files.filter((file) => !used.has(file.id)) }
}
