import type { SessionUser } from '../../../types/auth.ts'
import type { Committee, ProtocolFile, ProtocolStatus } from '../../../types/entities.ts'

export const PROTOCOL_FILE_MAX_BYTES = 20 * 1024 * 1024
export const PROTOCOL_FILE_TOO_LARGE_MESSAGE = 'El archivo supera el máximo permitido de 20 MB.'
export const PROTOCOL_FILE_EMPTY_MESSAGE = 'El archivo está vacío. Selecciona un archivo con contenido.'
export const PROTOCOL_FILE_UNSUPPORTED_TYPE_MESSAGE = 'Selecciona un archivo JPG, PNG, WebP, PDF, DOCX o TXT UTF-8.'
export const PROTOCOL_FILE_NAME_EMPTY_MESSAGE = 'El nombre del archivo no puede estar vacío.'
export const PROTOCOL_FILE_NAME_TOO_LONG_MESSAGE = 'El nombre del archivo admite hasta 180 caracteres.'
export const PROTOCOL_FILE_NAME_INVALID_CHARS_MESSAGE = 'El nombre del archivo contiene caracteres no permitidos.'
export const PROTOCOL_FILE_LIMIT_MESSAGE = 'Se alcanzó el máximo de documentos adicionales.'

const PROTOCOL_FILE_FORBIDDEN_CHARACTERS = '/\\<>:"|?*'
const PROTOCOL_FILE_NAME_MAX_LENGTH = 180

function hasInvalidFileNameCharacter(value: string): boolean {
  return Array.from(value).some((character) => {
    const code = character.codePointAt(0) ?? 0
    return code <= 0x1f || code === 0x7f || PROTOCOL_FILE_FORBIDDEN_CHARACTERS.includes(character)
  })
}

export type ProtocolFileViewerKind = 'image' | 'pdf' | 'text' | 'docx'

/**
 * Clase del contenedor DOCX. Durante el render (y en error) se mantiene en el
 * layout para que docx-preview mida el ancho, pero invisible y sin alto; los
 * demás tipos no lo necesitan y quedan fuera del layout.
 */
export function docxContainerClassName(kind: ProtocolFileViewerKind | null, loading: boolean, error: boolean): string {
  if (kind !== 'docx') return 'hidden'
  return loading || error ? 'invisible h-0 overflow-hidden' : 'min-w-0 overflow-auto'
}

export function viewerKind(name: string): ProtocolFileViewerKind | null {
  const extension = /\.([^.]+)$/.exec(name)?.[1].toLowerCase()
  switch (extension) {
    case 'jpg':
    case 'jpeg':
    case 'png':
    case 'webp': return 'image'
    case 'pdf': return 'pdf'
    case 'txt': return 'text'
    case 'docx': return 'docx'
    default: return null
  }
}

export function fileTypeLabel(name: string): string {
  const extension = /\.([^.]+)$/.exec(name)?.[1].toLowerCase()
  switch (extension) {
    case 'pdf': return 'PDF'
    case 'docx': return 'Word'
    case 'jpg':
    case 'jpeg': return 'Imagen JPG'
    case 'png': return 'Imagen PNG'
    case 'webp': return 'Imagen WebP'
    case 'txt': return 'Texto'
    default: return 'Archivo'
  }
}

export function splitFileName(name: string): { base: string; extension: string } {
  const index = name.lastIndexOf('.')
  if (index <= 0 || index === name.length - 1) return { base: name, extension: '' }
  return { base: name.slice(0, index), extension: name.slice(index) }
}

/**
 * Devuelve el cuerpo del PATCH de renombrado con el nombre base únicamente.
 * El backend conserva la extensión original y la agrega al guardar.
 */
export function buildRenameBody(trimmedName: string, extension: string): { name: string } {
  // La extensión se recibe por contrato, pero el backend la conserva y agrega por su cuenta.
  void extension
  return { name: trimmedName }
}

export function validateFileBaseName(base: string): string | null {
  const trimmed = base.trim()
  if (!trimmed) return PROTOCOL_FILE_NAME_EMPTY_MESSAGE
  if (Array.from(trimmed).length > PROTOCOL_FILE_NAME_MAX_LENGTH) return PROTOCOL_FILE_NAME_TOO_LONG_MESSAGE
  if (hasInvalidFileNameCharacter(trimmed)) return PROTOCOL_FILE_NAME_INVALID_CHARS_MESSAGE
  return null
}

function formatSizeValue(value: number): string {
  const rounded = Math.round(value * 10) / 10
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B'
  if (bytes < 1024) return `${Math.round(bytes)} B`
  if (bytes < 1024 * 1024) return `${formatSizeValue(bytes / 1024)} KB`
  return `${formatSizeValue(bytes / (1024 * 1024))} MB`
}

export function canManageProtocolFiles(user: SessionUser | null, status: ProtocolStatus): boolean {
  if (!user || status === 'FINALIZED') return false
  const roles = [user.role, ...(user.roles ?? [])]
  return roles.includes('SUPERADMIN') || roles.includes('ADMIN')
}

/**
 * Cargar archivos del protocolo (nueva versión o documento nuevo): administración y
 * comités dentro de su alcance de escritura, espejo del alcance `list` del backend.
 */
export function canUploadProtocolFiles(
  user: SessionUser | null,
  status: ProtocolStatus,
  currentCommittee: Committee | null,
): boolean {
  if (!user || status === 'FINALIZED') return false
  const roles = [user.role, ...(user.roles ?? [])]
  if (roles.includes('SUPERADMIN') || roles.includes('ADMIN')) return true
  const isCic = roles.includes('CIC')
  const isCiei = roles.includes('CIEI')
  if (isCic && isCiei) return true
  if (isCic) return currentCommittee === 'CIC'
  if (isCiei) return currentCommittee === 'CIEI'
  return false
}

export function deleteLabelFor(removal: ProtocolFile['removal']): { title: string; description: string } | null {
  if (removal === 'DELETE') return { title: 'Eliminar archivo', description: 'El archivo se eliminará de forma definitiva. Esta acción no se puede deshacer.' }
  if (removal === 'ARCHIVE') return { title: 'Eliminar archivo', description: 'El archivo ya fue considerado en una evaluación, por lo que se archivará en el historial en lugar de borrarse.' }
  return null
}

export type ProtocolFileRowAction = 'edit' | 'version' | 'view' | 'download' | 'delete'

export function fileRowActions({ editable, viewable, removal, versionable = false }: { editable: boolean; viewable: boolean; removal: ProtocolFile['removal']; versionable?: boolean }): ProtocolFileRowAction[] {
  return [
    ...(editable ? ['edit' as const] : []),
    ...(versionable ? ['version' as const] : []),
    ...(viewable ? ['view' as const] : []),
    'download' as const,
    ...(editable && removal !== null && removal !== undefined ? ['delete' as const] : []),
  ]
}

export function filterDroppedFiles<T extends { name: string; size: number }>(
  files: readonly T[],
  slot: 'attachment',
  remainingSlots: number,
  limitMessage: string = PROTOCOL_FILE_LIMIT_MESSAGE,
): { accepted: T[]; rejected: { name: string; message: string }[] } {
  // Solo existe la ranura de adjunto; el parámetro se conserva por contrato.
  void slot
  const available = Math.max(0, remainingSlots)
  const accepted: T[] = []
  const rejected: { name: string; message: string }[] = []
  for (const file of files) {
    const message = validateProtocolFile(file, 'attachment')
    if (message) rejected.push({ name: file.name, message })
    else if (accepted.length < available) accepted.push(file)
    else rejected.push({ name: file.name, message: limitMessage })
  }
  return { accepted, rejected }
}

export function hasFiles(types: ArrayLike<string> | null | undefined): boolean {
  if (!types) return false
  for (let index = 0; index < types.length; index += 1) {
    if (types[index] === 'Files') return true
  }
  return false
}

export function validateProtocolFile(file: { name: string; size: number }, slot: 'attachment'): string | null {
  // Solo existe la ranura de adjunto; el parámetro se conserva por contrato.
  void slot
  if (file.size <= 0) return PROTOCOL_FILE_EMPTY_MESSAGE
  if (file.size > PROTOCOL_FILE_MAX_BYTES) return PROTOCOL_FILE_TOO_LARGE_MESSAGE
  if (!/\.(jpg|jpeg|png|webp|pdf|docx|txt)$/i.test(file.name)) return PROTOCOL_FILE_UNSUPPORTED_TYPE_MESSAGE
  return null
}

export function describeAcceptedTypes(target: 'attachment' | 'report'): string {
  void target
  return 'JPG, PNG, WebP, PDF, DOCX o TXT'
}

export function viewableMimeType(name: string): string | null {
  const extension = /\.([^.]+)$/.exec(name)?.[1].toLowerCase()
  switch (extension) {
    case 'pdf': return 'application/pdf'
    case 'jpg':
    case 'jpeg': return 'image/jpeg'
    case 'png': return 'image/png'
    case 'webp': return 'image/webp'
    case 'txt': return 'text/plain'
    default: return null
  }
}

export function documentNameFromFile(name: string, existing: readonly string[]): string {
  const base = name.replace(/\.[^.]*$/, '').trim().slice(0, 200).trim() || 'DOCUMENTO'
  const used = new Set(existing.map(normalizeDocumentName))
  let candidate = base
  let number = 2
  while (used.has(normalizeDocumentName(candidate))) {
    const suffix = ` (${number++})`
    candidate = `${base.slice(0, 200 - suffix.length).trimEnd()}${suffix}`
  }
  return candidate
}

export function isVigenteFile(file: ProtocolFile): boolean {
  return file.kind === 'ATTACHMENT'
    && (file.current === true || file.current === undefined)
    && file.replacedAt == null
}

export function groupProtocolFiles(files: readonly ProtocolFile[]) {
  return { current: files.filter((file) => file.current), previous: files.filter((file) => !file.current) }
}

export function normalizeDocumentName(name: string) {
  return name.trim().toUpperCase()
}

export interface ProtocolAttachmentMatch {
  /** Clave única de React: el id del archivo o `nombre#índice` cuando falta el archivo. */
  key: string
  documentName: string
  file?: ProtocolFile
}

function createdAtTime(file: ProtocolFile): number {
  const parsed = Date.parse(file.createdAt)
  return Number.isNaN(parsed) ? 0 : parsed
}

/**
 * Empareja cada nombre declarado con un archivo vigente distinto, de forma uno a uno y
 * del más antiguo al más reciente por `createdAt`. Así dos documentos con el mismo
 * nombre se muestran como dos filas separadas en lugar de ocultarse entre sí. Las
 * apariciones sin archivo quedan como huecos con una clave propia.
 */
export function matchProtocolAttachments(
  names: readonly string[],
  files: readonly ProtocolFile[],
): ProtocolAttachmentMatch[] {
  const available = files
    .filter((file) => file.kind === 'ATTACHMENT' && file.current !== false)
    .map((file, index) => ({ file, index }))
    .sort((a, b) => createdAtTime(a.file) - createdAtTime(b.file) || a.index - b.index)
    .map((entry) => entry.file)
  const used = new Set<string>()
  const matches: ProtocolAttachmentMatch[] = []
  names.forEach((rawName, index) => {
    const documentName = rawName.trim()
    if (!documentName) return
    const key = normalizeDocumentName(documentName)
    const file = available.find(
      (candidate) => !used.has(candidate.id) && normalizeDocumentName(candidate.documentName ?? '') === key,
    )
    if (file) used.add(file.id)
    matches.push({ key: file?.id ?? `${documentName}#${index}`, documentName, file })
  })
  return matches
}
