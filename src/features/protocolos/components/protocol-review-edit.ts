import type { SessionUser, UserRole } from '../../../types/auth.ts'
import type { ProtocolReview, ProtocolStatus, UpdateProtocolReviewInput } from '../../../types/entities.ts'
import { GENERAL_LINK, linkFromObservation, linksEqual, linkToUpdateFields, type ObservationLink } from './observation-document-link.ts'
import { ADD_DOCUMENT_MARKER, mergeObservationGroups } from './observation-merge.ts'

export type EditableReview = Pick<ProtocolReview, 'id' | 'committee' | 'outcome' | 'observations' | 'createdAt'>

/** Observación editable con su vínculo opcional a un documento. */
export type EditableObservation = {
  id: string
  typeId: string
  text: string
  link?: ObservationLink
  editableFields?: string[]
}

export type EditableObservationGroup = EditableObservation & {
  memberIds: string[]
  members: { id: string; text: string }[]
  grouped: boolean
}

/** Observación del diff enviable al PATCH, con campos de vínculo solo cuando cambió. */
export type ReviewObservationUpdate = {
  id: string
  typeId: string
  text: string
  fileId?: string | null
  requiresNewDocument?: boolean
  editableFields?: string[]
}

/**
 * Solo se editan dictámenes observados con observaciones pendientes en
 * protocolos no finalizados, por staff y por un administrador o el comité autor.
 */
export function canEditReview(scope: 'staff' | 'mine', status: ProtocolStatus, user: SessionUser | null, review: EditableReview): boolean {
  if (scope !== 'staff' || status === 'FINALIZED' || !user || review.outcome !== 'OBSERVED') return false
  if (!review.observations.some((observation) => observation.resolvedAt === null && observation.id !== null)) return false
  const roles = [user.role, ...(user.roles ?? [])].filter((role): role is UserRole => role !== null)
  return roles.includes('SUPERADMIN') || roles.includes('ADMIN') || roles.includes(review.committee)
}

/** Observaciones aún editables del dictamen, con el `typeId` vacío cuando no tienen tipo y el vínculo precargado. */
export function pendingObservations(review: EditableReview): Required<EditableObservation>[] {
  const pending: Required<EditableObservation>[] = []
  for (const observation of review.observations) {
    if (observation.resolvedAt === null && observation.id !== null) {
      pending.push({
        id: observation.id,
        typeId: observation.type?.id ?? '',
        text: observation.text,
        link: linkFromObservation(observation),
        editableFields: [...(observation.editableFields ?? [])],
      })
    }
  }
  return pending
}

export function pendingObservationGroups(review: EditableReview): EditableObservationGroup[] {
  const pending = review.observations.filter((observation) => observation.resolvedAt === null && observation.id !== null)
  return mergeObservationGroups(pending).map((group) => {
    const first = group.members[0]
    const grouped = group.memberIds.length > 1
    return {
      id: group.memberIds[0],
      typeId: first.type?.id ?? '',
      text: grouped ? group.baseText : first.text,
      link: linkFromObservation(first),
      editableFields: [...(first.editableFields ?? [])],
      members: group.members.flatMap((member) => member.id === null ? [] : [{ id: member.id, text: member.text }]),
      memberIds: group.memberIds,
      grouped,
    }
  })
}

/** Indica si el vínculo cambió; la ausencia se interpreta como vínculo general. */
function linkChanged(initial: ObservationLink | undefined, current: ObservationLink | undefined): boolean {
  if (initial === undefined && current === undefined) return false
  return !linksEqual(initial ?? GENERAL_LINK, current ?? GENERAL_LINK)
}

/** Compara los campos habilitados como conjuntos: el orden y los duplicados no cuentan. */
function editableFieldsChanged(initial: string[] | undefined, current: string[] | undefined): boolean {
  const initialSet = new Set(initial ?? [])
  const currentSet = new Set(current ?? [])
  if (initialSet.size !== currentSet.size) return true
  for (const field of currentSet) {
    if (!initialSet.has(field)) return true
  }
  return false
}

/**
 * Observaciones de `current` cuyo tipo, texto (comparado sin espacios extremos),
 * vínculo o campos habilitados cambió respecto de `initial`. Los campos de vínculo
 * solo se envían si cambiaron.
 */
export function changedObservations(
  initial: EditableObservation[],
  current: EditableObservation[],
): ReviewObservationUpdate[] {
  const byId = new Map(initial.map((observation) => [observation.id, observation]))
  const changed: ReviewObservationUpdate[] = []
  for (const observation of current) {
    const original = byId.get(observation.id)
    const linkDidChange = linkChanged(original?.link, observation.link)
    const typeDidChange = !original || original.typeId !== observation.typeId
    const textDidChange = !original || original.text.trim() !== observation.text.trim()
    const fieldsDidChange = editableFieldsChanged(original?.editableFields, observation.editableFields)
    if (!typeDidChange && !textDidChange && !linkDidChange && !fieldsDidChange) continue
    const next: ReviewObservationUpdate = {
      id: observation.id,
      typeId: observation.typeId,
      text: observation.text.trim(),
    }
    if (linkDidChange) Object.assign(next, linkToUpdateFields(observation.link ?? GENERAL_LINK))
    if (fieldsDidChange) next.editableFields = [...(observation.editableFields ?? [])]
    changed.push(next)
  }
  return changed
}

export function changedObservationGroups(
  initial: EditableObservationGroup[],
  current: EditableObservationGroup[],
): ReviewObservationUpdate[] {
  const byId = new Map(initial.map((observation) => [observation.id, observation]))
  return current.flatMap((observation) => {
    const original = byId.get(observation.id)
    if (!observation.grouped) return changedObservations(original ? [original] : [], [observation])
    if (original && original.typeId === observation.typeId && original.text.trim() === observation.text.trim()) return []
    return (original ?? observation).members.map((member) => {
      const markerIndex = member.text.search(new RegExp(ADD_DOCUMENT_MARKER, 'i'))
      const suffix = markerIndex === -1 ? '' : member.text.slice(markerIndex)
      return { id: member.id, typeId: observation.typeId, text: observation.text.trim() + suffix }
    })
  })
}

export function validateEditNote(note: string | null | undefined): string | null {
  const trimmed = note?.trim() ?? ''
  if (!trimmed) return 'Indica el motivo del cambio.'
  if (trimmed.length > 500) return 'El motivo no puede superar los 500 caracteres.'
  return null
}

/** Sin archivo se reenvía el mismo JSON; con archivo, el PATCH va como multipart con las observaciones. */
export function buildReviewUpdateRequestBody(payload: UpdateProtocolReviewInput, file: File | null): UpdateProtocolReviewInput | FormData {
  if (!file) return payload
  const body = new FormData()
  body.set('observations', JSON.stringify(payload.observations))
  body.set('editNote', payload.editNote)
  body.set('file', file)
  return body
}
