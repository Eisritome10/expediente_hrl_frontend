import type { Committee, CreateProtocolReviewInput, ProtocolStatus, ReviewDraftObservation, ReviewOutcome } from '../../../types/entities.ts'
import type { UserRole } from '../../../types/auth.ts'
import { documentNameKey } from './document-name-key.ts'
import { findRepeatedDocument, type RepeatedDocumentSource, type RepeatableDocument } from './document-repeat.ts'
import { splitAddDocumentText } from './observation-merge.ts'

export const REVIEW_TEXT_MAX_LENGTH = 1700
export const REVIEW_MAX_OBSERVATIONS = 20
export const REQUESTED_DOCUMENT_MAX_LENGTH = 200
export const REQUESTED_DOCUMENTS_MAX = 10
/** Tope total de adjuntos (vigentes + pedidos pendientes + nuevos) al dictar o editar. */
export const PROTOCOL_DOCUMENTS_MAX = 10
/** Motivo visible cuando ya hay observaciones sin resolver: no se puede dictar otro OBSERVED. */
export const OBSERVE_BLOCK_MESSAGE = 'No puedes registrar un nuevo dictamen observado mientras haya observaciones sin resolver. Edita el dictamen o evalúa la subsanación pendiente.'

/**
 * Bloqueo de «Observar» con observaciones sin resolver (misma regla del backend).
 * Devuelve el motivo exacto si algún dictamen conserva una observación con `resolvedAt: null`.
 */
export function observeBlockMessage(reviews: readonly { observations: readonly { resolvedAt: string | null }[] }[]): string | null {
  const pending = reviews.some((review) => review.observations.some((observation) => observation.resolvedAt === null))
  return pending ? OBSERVE_BLOCK_MESSAGE : null
}

export type DocumentCapacity = { used: number; max: number; remaining: number; exceeds: boolean }

/**
 * Cuenta adjuntos vigentes + documentos ya pedidos por observaciones pendientes + los
 * que este dictamen pide ahora. La regla es la misma del backend: nunca más de 10.
 */
export function requestedDocumentsCapacity({
  existing,
  pending,
  requested,
  max = PROTOCOL_DOCUMENTS_MAX,
}: { existing: number; pending: number; requested: number; max?: number }): DocumentCapacity {
  const used = Math.max(0, existing) + Math.max(0, pending) + Math.max(0, requested)
  return { used, max, remaining: max - used, exceeds: used > max }
}

export function requestedDocumentsCapacityMessage(capacity: DocumentCapacity): string {
  if (capacity.exceeds) {
    return `Los adjuntos superan el máximo de ${capacity.max}. Hay ${capacity.used} entre documentos vigentes, pedidos pendientes y los nuevos de esta observación.`
  }
  return `${capacity.used} de ${capacity.max} adjuntos entre documentos vigentes, pedidos pendientes y los nuevos de esta observación.`
}

export function newReviewObservation(key: string): ReviewDraftObservation {
  return {
    key, typeId: '', text: '', modifyDocuments: false, fileIds: [],
    addDocuments: false, requestedDocuments: [], enableFields: false, editableFields: [],
  }
}

export function normalizeRequestedName(name: string): string {
  return name.trim().replace(/\s+/gu, ' ').toUpperCase()
}

export type PendingRequestedName = { observationId: string; name: string }
export type RequestedNameBlocklist = { existing: readonly string[]; pending: readonly string[] }
export const EMPTY_BLOCKLIST: RequestedNameBlocklist = { existing: [], pending: [] }
export type BlockedNameReason = 'EXISTS' | 'PENDING'

/** Clave de comparación de nombres; delega en la clave compartida con el backend. */
export function requestedNameKey(name: string): string {
  return documentNameKey(name)
}

export function blockedNameReason(name: string, blocklist: RequestedNameBlocklist): BlockedNameReason | null {
  const key = documentNameKey(name)
  if (blocklist.existing.some((item) => documentNameKey(item) === key)) return 'EXISTS'
  if (blocklist.pending.some((item) => documentNameKey(item) === key)) return 'PENDING'
  return null
}

export function blockedNameMessage(reason: BlockedNameReason, name: string): string {
  const normalized = normalizeRequestedName(name)
  return reason === 'EXISTS'
    ? `«${normalized}» ya existe como documento vigente del protocolo. Pídelo en «Modificar documentos existentes» en lugar de agregarlo.`
    : `«${normalized}» ya está pedido en otra observación pendiente.`
}

export function buildBlocklist(
  existing: readonly (string | null | undefined)[],
  pending: readonly PendingRequestedName[],
  exceptObservationIds: readonly string[] = [],
): RequestedNameBlocklist {
  return {
    existing: existing.filter((name): name is string => Boolean(name && name.trim())),
    pending: pending
      .filter((item) => !exceptObservationIds.includes(item.observationId))
      .map((item) => item.name),
  }
}

export type RepeatedRequestCandidate = { label: string; source: RepeatedDocumentSource } | null

/**
 * Documento repetido del nombre candidato: `file` si coincide con un documento vigente
 * del protocolo y `request` si coincide con un pedido pendiente de otra observación.
 * Pedir un repetido es posible: solo se confirma en el diálogo antes de agregarlo.
 */
export function repeatedRequestCandidate(
  name: string,
  existing: readonly RepeatableDocument[],
  pendingNames: readonly string[],
): RepeatedRequestCandidate {
  const existingLabel = findRepeatedDocument({ name }, existing)
  if (existingLabel) return { label: existingLabel, source: 'file' }
  const pendingLabel = findRepeatedDocument({ name }, pendingNames.map((pending) => ({ name: pending })))
  return pendingLabel ? { label: pendingLabel, source: 'request' } : null
}

/** Documentos vigentes del protocolo (nombre y tipo) para detectar un repetido. */
export function currentDocuments(
  files: readonly { kind: string; documentName: string | null; documentType?: string | null; current?: boolean }[],
  attachedDocuments: readonly string[] = [],
): RepeatableDocument[] {
  const documents: RepeatableDocument[] = files
    .filter((file) => file.kind === 'ATTACHMENT' && file.current === true && Boolean(file.documentName?.trim()))
    .map((file) => ({ name: file.documentName, type: file.documentType ?? null }))
  for (const name of attachedDocuments) {
    if (name.trim()) documents.push({ name })
  }
  return documents
}

export function pendingRequestedNames(
  reviews: readonly { observations: readonly { id: string | null; resolvedAt: string | null; requiresNewDocument: boolean; requestedDocumentName?: string | null; text: string }[] }[],
): PendingRequestedName[] {
  const result: PendingRequestedName[] = []
  for (const review of reviews) {
    for (const observation of review.observations) {
      if (!observation.id || observation.resolvedAt !== null || !observation.requiresNewDocument) continue
      const name = observation.requestedDocumentName ?? splitAddDocumentText(observation.text).documentName
      const trimmed = name?.trim()
      if (!trimmed) continue
      result.push({ observationId: observation.id, name: trimmed })
    }
  }
  return result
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

export function addRequestedName(list: readonly string[], name: string, max: number = REQUESTED_DOCUMENTS_MAX): RequestedNameResult {
  const normalized = normalizeRequestedName(name)
  const error = requestedNameError(list, normalized, -1)
    ?? (list.length >= max ? `Puedes solicitar como máximo ${max} ${max === 1 ? 'documento' : 'documentos'} por observación.` : null)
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

export type ObservationIssue = 'TYPE' | 'TEXT' | 'DOCUMENTS' | 'REQUESTED' | 'BLOCKED'

export function observationIssues(obs: ReviewDraftObservation, blocklist?: RequestedNameBlocklist): ObservationIssue[] {
  const issues: ObservationIssue[] = []
  if (!obs.typeId.trim()) issues.push('TYPE')
  if (!obs.text.trim() || obs.text.trim().length > REVIEW_TEXT_MAX_LENGTH) issues.push('TEXT')
  if (obs.modifyDocuments && obs.fileIds.length === 0) issues.push('DOCUMENTS')
  if (obs.addDocuments && obs.requestedDocuments.length === 0) issues.push('REQUESTED')
  if (blocklist && obs.addDocuments && obs.requestedDocuments.some((name) => blockedNameReason(name, blocklist) !== null)) issues.push('BLOCKED')
  return issues
}

export function basicIssues(obs: ReviewDraftObservation): ObservationIssue[] {
  return observationIssues(obs).filter((issue) => issue === 'TYPE' || issue === 'TEXT')
}

export function requestIssues(obs: ReviewDraftObservation, blocklist?: RequestedNameBlocklist): ObservationIssue[] {
  return observationIssues(obs, blocklist).filter((issue) => issue === 'DOCUMENTS' || issue === 'REQUESTED' || issue === 'BLOCKED')
}

export function observationIssueMessage(issue: ObservationIssue): string {
  const messages: Record<ObservationIssue, string> = {
    TYPE: 'Selecciona el tipo de observación.',
    TEXT: 'Escribe la observación.',
    DOCUMENTS: 'Selecciona al menos un documento a modificar.',
    REQUESTED: 'Agrega al menos un documento solicitado.',
    BLOCKED: 'Quita o reemplaza los documentos solicitados que ya existen o que ya fueron pedidos.',
  }
  return messages[issue]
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
      children.push({ ...base, requiresNewDocument: true, requestedDocumentName: normalizeRequestedName(name) })
    }
  }
  if (children.length === 0) children.push({ ...base })
  return children
}

export function expandObservations(observations: readonly ReviewDraftObservation[], makeGroupId: () => string = () => crypto.randomUUID()): ExpandedReviewObservation[] {
  return observations.flatMap((observation) => expandObservation(observation, makeGroupId()))
}

export function expandedObservationCount(observations: readonly ReviewDraftObservation[]): number {
  return expandObservations(observations).length
}

export function validateWizardObservations(observations: readonly ReviewDraftObservation[], blocklist?: RequestedNameBlocklist): string | null {
  if (observations.length === 0) return 'Agrega al menos una observación.'
  for (const [index, obs] of observations.entries()) {
    const issue = observationIssues(obs, blocklist)[0]
    if (issue) return `Observación ${index + 1}: ${observationIssueMessage(issue)}`
  }
  return stepObservationsError(observations, blocklist)
}

/**
 * Requisitos del envío que no pertenecen a un campo concreto.
 * El detalle por observación se muestra bajo su campo, así que nunca entra al banner del paso.
 */
export function stepObservationsError(observations: readonly ReviewDraftObservation[], blocklist?: RequestedNameBlocklist): string | null {
  if (observations.length === 0) return 'Agrega al menos una observación.'
  const blocked = blocklist && observations.some((obs) =>
    obs.addDocuments && obs.requestedDocuments.some((name) => blockedNameReason(name, blocklist) !== null))
  if (blocked) return observationIssueMessage('BLOCKED')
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
  return lines
}
