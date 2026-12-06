import type { Committee, CreateProtocolReviewInput, ProtocolStatus, ReviewDraftObservation, ReviewOutcome } from '../../../types/entities.ts'
import type { UserRole } from '../../../types/auth.ts'
import { EDITABLE_FIELD_LABELS, unionEditableFields } from './protocol-editable-fields.ts'

export const REVIEW_TEXT_MAX_LENGTH = 1700
export const REVIEW_MAX_OBSERVATIONS = 20
export const REQUESTED_DOCUMENT_MAX_LENGTH = 200
export const REQUESTED_DOCUMENTS_MAX = 10

export function newReviewObservation(key: string): ReviewDraftObservation {
  return {
    key, typeId: '', text: '', modifyDocuments: false, fileIds: [],
    addDocuments: false, requestedDocuments: [], enableFields: false, editableFields: [],
  }
}

export function normalizeRequestedName(name: string): string {
  return name.trim().replace(/\s+/gu, ' ').toUpperCase()
}

function requestedNameKey(name: string): string {
  return normalizeRequestedName(name).normalize('NFD').replace(/\p{M}/gu, '')
}

type RequestedNameResult = { list: string[]; error: string | null }

function requestedNameError(list: readonly string[], name: string, exceptIndex = -1): string | null {
  if (!name) return 'Ingresa el nombre del documento.'
  if (name.length > REQUESTED_DOCUMENT_MAX_LENGTH) return `El nombre admite como máximo ${REQUESTED_DOCUMENT_MAX_LENGTH} caracteres.`
  if (list.some((item, index) => index !== exceptIndex && requestedNameKey(item) === requestedNameKey(name))) {
    return 'Ya solicitaste un documento con ese nombre.'
  }
  return null
}

export function addRequestedName(list: readonly string[], name: string): RequestedNameResult {
  const normalized = normalizeRequestedName(name)
  const error = requestedNameError(list, normalized)
    ?? (list.length >= REQUESTED_DOCUMENTS_MAX ? `Puedes solicitar como máximo ${REQUESTED_DOCUMENTS_MAX} documentos por observación.` : null)
  return { list: error ? [...list] : [...list, normalized], error }
}

/** Renombra por posición para permitir editar un nombre sin marcarlo como duplicado de sí mismo. */
export function renameRequestedName(list: readonly string[], index: number, name: string): RequestedNameResult {
  if (!Number.isInteger(index) || index < 0 || index >= list.length) return { list: [...list], error: 'El documento solicitado ya no existe.' }
  const normalized = normalizeRequestedName(name)
  const error = requestedNameError(list, normalized, index)
  return { list: error ? [...list] : list.map((item, position) => position === index ? normalized : item), error }
}

export function removeRequestedName(list: readonly string[], index: number): RequestedNameResult {
  if (!Number.isInteger(index) || index < 0 || index >= list.length) return { list: [...list], error: 'El documento solicitado ya no existe.' }
  return { list: list.filter((_, position) => position !== index), error: null }
}

export type ObservationIssue = 'TYPE' | 'TEXT' | 'DOCUMENTS' | 'REQUESTED' | 'FIELDS'

export function observationIssues(obs: ReviewDraftObservation): ObservationIssue[] {
  const issues: ObservationIssue[] = []
  if (!obs.typeId.trim()) issues.push('TYPE')
  if (!obs.text.trim() || obs.text.trim().length > REVIEW_TEXT_MAX_LENGTH) issues.push('TEXT')
  if (obs.modifyDocuments && obs.fileIds.length === 0) issues.push('DOCUMENTS')
  if (obs.addDocuments && obs.requestedDocuments.length === 0) issues.push('REQUESTED')
  if (obs.enableFields && unionEditableFields([obs.editableFields]).length === 0) issues.push('FIELDS')
  return issues
}

export function basicIssues(obs: ReviewDraftObservation): ObservationIssue[] {
  return observationIssues(obs).filter((issue) => issue === 'TYPE' || issue === 'TEXT')
}

export function requestIssues(obs: ReviewDraftObservation): ObservationIssue[] {
  return observationIssues(obs).filter((issue) => issue === 'DOCUMENTS' || issue === 'REQUESTED' || issue === 'FIELDS')
}

export function observationIssueMessage(issue: ObservationIssue): string {
  const messages: Record<ObservationIssue, string> = {
    TYPE: 'Selecciona el tipo de observación.',
    TEXT: `Escribe la observación (máximo ${REVIEW_TEXT_MAX_LENGTH} caracteres).`,
    DOCUMENTS: 'Selecciona al menos un documento a modificar.',
    REQUESTED: 'Agrega al menos un documento solicitado.',
    FIELDS: 'Selecciona al menos un campo editable.',
  }
  return messages[issue]
}

export function addedDocumentSuffix(name: string): string {
  return `\n\nDOCUMENTO A AGREGAR: ${normalizeRequestedName(name)}`
}

export type ExpandedReviewObservation = NonNullable<CreateProtocolReviewInput['observations']>[number]

export function expandObservation(obs: ReviewDraftObservation, groupId: string = crypto.randomUUID()): ExpandedReviewObservation[] {
  const base = { typeId: obs.typeId, text: obs.text.trim(), groupId }
  const children: ExpandedReviewObservation[] = []
  if (obs.modifyDocuments) {
    for (const fileId of new Set(obs.fileIds)) children.push({ ...base, fileId })
  }
  if (obs.addDocuments) {
    for (const name of obs.requestedDocuments) {
      children.push({ ...base, text: base.text + addedDocumentSuffix(name), requiresNewDocument: true })
    }
  }
  if (children.length === 0) children.push({ ...base })
  const editableFields = obs.enableFields ? unionEditableFields([obs.editableFields]) : []
  if (editableFields.length > 0) children[0].editableFields = editableFields
  return children
}

export function expandObservations(observations: readonly ReviewDraftObservation[], makeGroupId: () => string = () => crypto.randomUUID()): ExpandedReviewObservation[] {
  return observations.flatMap((observation) => expandObservation(observation, makeGroupId()))
}

export function expandedObservationCount(observations: readonly ReviewDraftObservation[]): number {
  return expandObservations(observations).length
}

export function validateWizardObservations(observations: readonly ReviewDraftObservation[]): string | null {
  if (observations.length === 0) return 'Agrega al menos una observación.'
  for (const [index, obs] of observations.entries()) {
    const issue = observationIssues(obs)[0]
    if (issue) return `Observación ${index + 1}: ${observationIssueMessage(issue)}`
  }
  const expanded = expandObservations(observations)
  if (expanded.filter((obs) => obs.requiresNewDocument).length > REQUESTED_DOCUMENTS_MAX) {
    return `La solicitud admite como máximo ${REQUESTED_DOCUMENTS_MAX} documentos nuevos.`
  }
  const count = expanded.length
  return count > REVIEW_MAX_OBSERVATIONS
    ? `Las observaciones generan ${count} observaciones al enviar; el máximo es ${REVIEW_MAX_OBSERVATIONS}.`
    : null
}

export function canObserveProtocol(roles: readonly UserRole[], cicClosed: boolean): boolean {
  return roles.includes('SUPERADMIN') || roles.includes(reviewCommitteeFor(cicClosed))
}

export function reviewCommitteeFor(cicClosed: boolean): Committee {
  return cicClosed ? 'CIEI' : 'CIC'
}

/** Misma regla de la cabecera de ProtocolDetailPage; el último dictamen se obtiene allí por comité. */
export function isCicClosed(status: ProtocolStatus | null | undefined, lastCicOutcome: ReviewOutcome | null | undefined): boolean {
  return status === 'CIEI_OBSERVED' || status === 'CIEI_CORRECTED' || status === 'FINALIZED' || lastCicOutcome === 'APPROVED'
}

export function observationSummaryLines(obs: ReviewDraftObservation, { documentLabel }: { documentLabel: (id: string) => string }): string[] {
  const lines: string[] = []
  if (obs.modifyDocuments) {
    for (const id of new Set(obs.fileIds)) lines.push(`Documento a modificar: ${documentLabel(id)}`)
  }
  if (obs.addDocuments) {
    for (const name of obs.requestedDocuments) lines.push(`Documento a agregar: ${normalizeRequestedName(name)}`)
  }
  if (obs.enableFields) {
    for (const field of unionEditableFields([obs.editableFields])) lines.push(`Campo editable: ${EDITABLE_FIELD_LABELS[field]}`)
  }
  return lines
}
