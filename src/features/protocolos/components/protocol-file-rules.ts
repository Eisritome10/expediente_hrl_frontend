import type { SessionUser } from '@/types/auth'
import type { CorrectionSubmission, ProtocolFile, ProtocolReview, ProtocolStatus, ResearcherProtocolReview } from '@/types/entities'

export const PROTOCOL_FILE_MAX_BYTES = 20 * 1024 * 1024
export const PROTOCOL_FILE_TOO_LARGE_MESSAGE = 'El archivo supera el máximo permitido de 20 MB.'
export const PROTOCOL_FILE_EMPTY_MESSAGE = 'El archivo está vacío. Selecciona un archivo con contenido.'
export const PROTOCOL_FILE_UNSUPPORTED_TYPE_MESSAGE = 'Selecciona un archivo JPG, PNG, WebP, PDF, DOCX o TXT UTF-8.'
export const PROTOCOL_FILE_INVALID_PROTOCOL_TYPE_MESSAGE = 'El archivo del protocolo debe ser PDF o DOCX'

export function validateProtocolFile(file: { name: string; size: number }, slot: 'protocol' | 'attachment'): string | null {
  if (file.size <= 0) return PROTOCOL_FILE_EMPTY_MESSAGE
  if (file.size > PROTOCOL_FILE_MAX_BYTES) return PROTOCOL_FILE_TOO_LARGE_MESSAGE
  if (slot === 'protocol' && !/\.(pdf|docx)$/i.test(file.name)) return PROTOCOL_FILE_INVALID_PROTOCOL_TYPE_MESSAGE
  if (!/\.(jpg|jpeg|png|webp|pdf|docx|txt)$/i.test(file.name)) return PROTOCOL_FILE_UNSUPPORTED_TYPE_MESSAGE
  return null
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

export function groupProtocolFiles(files: readonly ProtocolFile[]) {
  return { current: files.filter((file) => file.current), previous: files.filter((file) => !file.current) }
}

export function normalizeDocumentName(name: string) {
  return name.trim().toUpperCase()
}

export function matchProtocolAttachments(names: readonly string[], files: readonly ProtocolFile[]) {
  const unique = new Map<string, string>()
  names.forEach((name) => {
    const key = normalizeDocumentName(name)
    if (key && !unique.has(key)) unique.set(key, name.trim())
  })
  return [...unique].map(([key, documentName]) => ({
    documentName,
    file: files.find((file) => file.current && file.kind === 'ATTACHMENT' && normalizeDocumentName(file.documentName ?? '') === key),
  }))
}

export function canUploadReviewReport(
  scope: 'staff' | 'mine',
  status: ProtocolStatus,
  user: SessionUser | null,
  review: ProtocolReview | ResearcherProtocolReview,
  submissions: readonly CorrectionSubmission[],
): boolean {
  if (scope !== 'staff' || status === 'FINALIZED' || !user || review.outcome !== 'OBSERVED') return false
  const roles = [user.role, ...(user.roles ?? [])]
  const superAdmin = roles.includes('SUPERADMIN')
  if (!superAdmin && (!roles.some((role) => role === 'CIC' || role === 'CIEI') || !review.reviewer || !('id' in review.reviewer) || review.reviewer.id !== user.id)) return false
  if (!review.observations.some((observation) => observation.resolvedAt === null)) return false
  const ids = new Set(review.observations.map((observation) => observation.id).filter((id) => id !== null))
  return !submissions.some((submission) => submission.observations.some((observation) => ids.has(observation.id)))
}
