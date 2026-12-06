import type { CorrectionSubmission, ProtocolFile, SubmissionFile } from '../../../types/entities.ts'
import {
  PROTOCOL_FILE_EMPTY_MESSAGE,
  PROTOCOL_FILE_INVALID_PROTOCOL_TYPE_MESSAGE,
  PROTOCOL_FILE_TOO_LARGE_MESSAGE,
  normalizeDocumentName,
  validateFileBaseName,
  validateProtocolFile,
} from './protocol-file-rules.ts'

export const CORRECTION_MAX_FILES = 11
export const CORRECTION_FILE_MAX_BYTES = 20 * 1024 * 1024
export const CORRECTION_TOTAL_MAX_BYTES = 100 * 1024 * 1024
export const ATTACHED_DOCUMENTS_MAX = 10

/** Anticipa si el pedido cabe; el tamaño solo se conoce al elegir los archivos. */
export function fitsInOneSubmission(fileCount: number, totalBytes = 0): boolean {
  return fileCount <= CORRECTION_MAX_FILES && totalBytes <= CORRECTION_TOTAL_MAX_BYTES
}

export type CorrectionItem =
  | { action: 'REPLACE'; targetFileId: string }
  | { action: 'ADD'; documentName: string }

export type CorrectionEntry<F extends { name: string; size: number } = File> = {
  file: F
  item: CorrectionItem
}

export type CorrectionReservations = {
  targetFileIds: string[]
  documentNames: string[]
}

export type CorrectionCurrentFile = Pick<ProtocolFile, 'id' | 'kind' | 'documentName' | 'current'>

/** El destino se resuelve antes de elegir los tipos admitidos del ítem. */
export function acceptFor(item: { action: 'REPLACE' | 'ADD'; target?: Pick<ProtocolFile, 'kind'> | null }): string {
  return item.action === 'REPLACE' && item.target?.kind === 'PROTOCOL'
    ? '.pdf,.docx'
    : '.jpg,.jpeg,.png,.webp,.pdf,.docx,.txt'
}

/** Busca por identidad del documento, independientemente de la versión observada. */
export function resolveCurrentTarget<T extends Pick<ProtocolFile, 'documentId' | 'kind' | 'replacedAt' | 'current'>>(
  documentId: string | null | undefined,
  files: readonly T[],
): T | null {
  if (documentId == null) return null
  return files.find((file) => file.documentId === documentId
    && (file.kind === 'PROTOCOL' || file.kind === 'ATTACHMENT')
    && file.current !== false && file.replacedAt == null) ?? null
}

const REPLACE_MESSAGES = {
  stale: 'El documento a reemplazar ya no está vigente. Actualiza la página.',
  repeated: 'No puedes reemplazar el mismo documento más de una vez.',
  busy: 'El documento está siendo reemplazado por otra subsanación en revisión.',
}

const ADD_MESSAGES = {
  duplicate: 'Ya existe un documento con ese nombre en el protocolo o se repite en este envío.',
  busy: 'Ese nombre de documento está reservado por otra subsanación en revisión.',
}

/** Ítems de la subsanación en el mismo orden que los archivos, con el nombre ADD recortado. */
export function buildCorrectionItems<F extends { name: string; size: number }>(entries: readonly CorrectionEntry<F>[]): CorrectionItem[] {
  return entries.map((entry) => entry.item.action === 'ADD'
    ? { action: 'ADD', documentName: entry.item.documentName.trim() }
    : { action: 'REPLACE', targetFileId: entry.item.targetFileId })
}

/** Cuerpo multipart de la subsanación; `items` siempre viaja, aunque no haya archivos. */
export function buildCorrectionFormData<F extends { name: string; size: number }>({
  detail,
  observationIds,
  resolution,
  entries,
  proposedData,
}: {
  detail: string
  observationIds: readonly string[]
  resolution?: 'IN_REVIEW' | 'ACCEPTED'
  entries: readonly CorrectionEntry<F>[]
  proposedData?: Record<string, string | boolean>
}): FormData {
  const body = new FormData()
  body.append('detail', detail)
  observationIds.forEach((observationId) => body.append('observationIds', observationId))
  if (resolution !== undefined) body.append('resolution', resolution)
  entries.forEach((entry) => body.append('files', entry.file as unknown as Blob))
  body.append('items', JSON.stringify(buildCorrectionItems(entries)))
  if (proposedData !== undefined && Object.keys(proposedData).length > 0) {
    body.append('proposedData', JSON.stringify(proposedData))
  }
  return body
}

/** Las observaciones seleccionadas exigen adjuntar al menos un archivo. */
export function requiresCorrectionFiles(
  observations: readonly { requiresNewDocument?: boolean; document?: { fileId: string } | null }[],
): boolean {
  return observations.some((observation) => observation.requiresNewDocument === true || observation.document !== null && observation.document !== undefined)
}

/** Documentos y nombres reservados por los archivos aún pendientes de evaluación. */
export function pendingReservations(submissions: readonly CorrectionSubmission[]): CorrectionReservations {
  const targetFileIds: string[] = []
  const documentNames: string[] = []
  for (const submission of submissions) {
    for (const entry of submission.files) {
      if (entry.state !== 'PENDING') continue
      if (entry.action === 'REPLACE') {
        if (entry.replaces) targetFileIds.push(entry.replaces.id)
      } else if (entry.action === 'ADD' && entry.documentName !== null) {
        documentNames.push(entry.documentName)
      }
    }
  }
  return { targetFileIds, documentNames }
}

/** Primera regla incumplida de la subsanación, en el orden del contrato del backend. */
export function validateCorrectionEntries({
  entries,
  requiresFiles,
  currentFiles,
  attachedDocuments,
  reservations,
}: {
  entries: readonly CorrectionEntry<{ name: string; size: number }>[]
  requiresFiles: boolean
  currentFiles: readonly CorrectionCurrentFile[]
  attachedDocuments: readonly string[]
  reservations: CorrectionReservations
}): string | null {
  if (entries.length > CORRECTION_MAX_FILES) return `Se permiten como máximo ${CORRECTION_MAX_FILES} archivos por subsanación.`
  if (requiresFiles && entries.length === 0) return 'Adjunta al menos un archivo: una de las observaciones seleccionadas exige un documento.'

  let totalBytes = 0
  for (const entry of entries) {
    const file = entry.file
    if (file.size <= 0) return PROTOCOL_FILE_EMPTY_MESSAGE
    if (file.size > CORRECTION_FILE_MAX_BYTES) return PROTOCOL_FILE_TOO_LARGE_MESSAGE
    const typeMessage = validateProtocolFile(file, 'attachment')
    if (typeMessage !== null) return typeMessage
    totalBytes += file.size
  }
  if (totalBytes > CORRECTION_TOTAL_MAX_BYTES) return 'Los archivos superan el máximo total de 100 MB por subsanación.'

  const managed = currentFiles.filter((file) => file.current === true && (file.kind === 'PROTOCOL' || file.kind === 'ATTACHMENT'))
  const replacedIds = new Set<string>()
  for (const entry of entries) {
    const item = entry.item
    if (item.action !== 'REPLACE') continue
    const target = managed.find((file) => file.id === item.targetFileId)
    if (!target) return REPLACE_MESSAGES.stale
    if (replacedIds.has(item.targetFileId)) return REPLACE_MESSAGES.repeated
    replacedIds.add(item.targetFileId)
    if (reservations.targetFileIds.includes(item.targetFileId)) return REPLACE_MESSAGES.busy
    if (target.kind === 'PROTOCOL' && !/\.(pdf|docx)$/i.test(entry.file.name)) return PROTOCOL_FILE_INVALID_PROTOCOL_TYPE_MESSAGE
  }

  const attachedNames = new Set(attachedDocuments.map(normalizeDocumentName))
  const addedNames = new Set<string>()
  for (const entry of entries) {
    const item = entry.item
    if (item.action !== 'ADD') continue
    const nameMessage = validateFileBaseName(item.documentName)
    if (nameMessage !== null) return nameMessage
    const normalized = normalizeDocumentName(item.documentName)
    if (attachedNames.has(normalized) || addedNames.has(normalized)) return ADD_MESSAGES.duplicate
    addedNames.add(normalized)
    if (reservations.documentNames.some((name) => normalizeDocumentName(name) === normalized)) return ADD_MESSAGES.busy
  }

  const addedCount = entries.filter((entry) => entry.item.action === 'ADD').length
  if (attachedDocuments.length + reservations.documentNames.length + addedCount > ATTACHED_DOCUMENTS_MAX) {
    return `Se alcanzó el máximo de ${ATTACHED_DOCUMENTS_MAX} documentos adicionales del protocolo.`
  }
  return null
}

/** Etiqueta de versión: 'v1 → v2', 'v2' para un alta o 'v1' cuando no hay destino. */
export function versionLabel(fromVersion: number | null, toVersion: number | null): string {
  if (fromVersion !== null && toVersion !== null) return `v${fromVersion} → v${toVersion}`
  if (toVersion !== null) return `v${toVersion}`
  if (fromVersion !== null) return `v${fromVersion}`
  return ''
}

export function submissionFileStatus(
  entry: Pick<SubmissionFile, 'action' | 'state'>,
): { label: string; tone: 'pending' | 'success' | 'neutral' | 'muted' } {
  if (entry.action === 'LEGACY') return { label: 'Evidencia anterior', tone: 'muted' }
  if (entry.state === 'PENDING') return { label: 'Pendiente de evaluación', tone: 'pending' }
  if (entry.state === 'PROMOTED') return entry.action === 'REPLACE'
    ? { label: 'Reemplazó el documento vigente', tone: 'success' }
    : { label: 'Agregado a los documentos', tone: 'success' }
  return { label: 'No aplicado', tone: 'neutral' }
}

export function submissionFileTitle(entry: Pick<SubmissionFile, 'documentName' | 'fromVersion' | 'toVersion'>): string {
  const label = versionLabel(entry.fromVersion, entry.toVersion)
  return label === '' ? entry.documentName ?? 'Documento' : `${entry.documentName ?? 'Documento'} (${label})`
}

export function oadiContingencyNote(fullName?: string | null): string {
  return fullName
    ? `Registrado por OADI (${fullName}) en representación del investigador`
    : 'Registrado por OADI en representación del investigador'
}

export function submissionContingencyNote(
  submission: Pick<CorrectionSubmission, 'isOadiContingency' | 'submittedBy' | 'files'>,
): string | null {
  if (!submission.isOadiContingency) return null
  const contingencyName = submission.files
    .map((entry) => entry.file.oadiContingency?.fullName)
    .find((name) => Boolean(name))
  return oadiContingencyNote(contingencyName ?? submission.submittedBy?.fullName)
}

export function correctionErrorMessage(code: string | undefined): string | null {
  switch (code) {
    case 'CORRECTION_SUBMISSION_INCOMPLETE':
      return 'La subsanación está incompleta: falta adjuntar los documentos que pidió el comité. Revisa cada observación y sube lo solicitado.'
    case 'CORRECTION_SUBMISSION_ASSESSMENT_INCOMPLETE':
      return 'La evaluación está incompleta: debes decidir todas las observaciones con pedido de este envío antes de registrar la evaluación.'
    case 'CORRECTION_SUBMISSION_FILES_INVALID':
      return 'Los archivos de la subsanación no son válidos. Revisa que cada archivo tenga su acción y que no excedan los límites.'
    case 'CORRECTION_SUBMISSION_DOCUMENT_BUSY':
      return 'Otro intento en revisión ya reserva ese documento o nombre. Espera a su evaluación o elige otro documento.'
    case 'CORRECTION_SUBMISSION_FILE_STALE':
      return 'Uno de los documentos a reemplazar ya no está vigente. Actualiza la página y vuelve a elegirlo.'
    case 'CORRECTION_SUBMISSION_FILES_PENDING':
      return 'Hay archivos de una subsanación pendientes de evaluación. Evalúa la subsanación antes de modificar los documentos.'
    case 'PROTOCOL_REVIEW_OBSERVATION_DOCUMENT_INVALID':
      return 'El documento vinculado a la observación ya no está vigente o no es válido. Elige otro documento o marca que se requiere un documento nuevo.'
    case 'CORRECTION_SUBMISSION_DATA_INVALID':
      return 'Los datos propuestos no son válidos. Revisa que solo cambies los campos habilitados y que respeten las reglas del protocolo.'
    case 'CORRECTION_SUBMISSION_DATA_STALE':
      return 'Los campos habilitados cambiaron antes de aceptar la subsanación. Actualiza la página y revisa los datos propuestos.'
    case 'CORRECTION_DRAFT_FILE_NOT_FOUND':
      return 'El archivo del borrador de subsanación ya no existe. Vuelve a subirlo.'
    case 'CORRECTION_DRAFT_FILE_MISSING':
      return 'Uno de los archivos del borrador ya no estaba disponible. Vuelve a subirlo antes de enviar la subsanación.'
    case 'PROTOCOL_DRAFT_QUOTA_EXCEEDED':
      return 'Superaste el espacio disponible para borradores. Quita archivos de borradores antiguos e intenta de nuevo.'
    default:
      return null
  }
}
