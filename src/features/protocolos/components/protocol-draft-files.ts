import type { ProtocolDraftFile } from '../../../types/entities.ts'
import { documentNameUpperCase } from './document-name.ts'
import { normalizeDocumentName, documentNameFromFile, splitFileName } from './protocol-file-rules.ts'

export type DocumentRow = { value: string }

export type WizardDraftFiles = {
  protocol: ProtocolDraftFile | null
  attachments: (ProtocolDraftFile | null)[]
}

const DEFAULT_DRAFT_FILE_NAME_MAX_LENGTH = 180

function truncateCodePoints(value: string, maxLength: number): string {
  const points = Array.from(value)
  return (points.length > maxLength ? points.slice(0, maxLength).join('') : value).trimEnd()
}

/** Adjuntos del borrador emparejados por nombre normalizado con las filas del paso. */
export function matchDraftAttachments(
  rows: readonly DocumentRow[],
  files: readonly ProtocolDraftFile[],
): (ProtocolDraftFile | null)[] {
  const attachments = files.filter((file) => file.kind === 'ATTACHMENT')
  const used = new Set<string>()
  return rows.map((row) => {
    const key = normalizeDocumentName(row.value)
    if (!key) return null
    const file = attachments.find((item) => !used.has(item.id) && normalizeDocumentName(item.documentName ?? '') === key)
    if (!file) return null
    used.add(file.id)
    return file
  })
}

export function buildWizardDraftFiles(
  rows: readonly DocumentRow[],
  files: readonly ProtocolDraftFile[],
): WizardDraftFiles {
  return {
    protocol: files.find((file) => file.kind === 'PROTOCOL') ?? null,
    attachments: matchDraftAttachments(rows, files),
  }
}

function createdAtTime(file: ProtocolDraftFile): number {
  const time = new Date(file.createdAt).getTime()
  return Number.isNaN(time) ? 0 : time
}

/** Adjuntos del borrador que ninguna fila del paso reclamó, del más antiguo al más nuevo. */
export function unadoptedDraftAttachments(
  rows: readonly DocumentRow[],
  files: readonly ProtocolDraftFile[],
): ProtocolDraftFile[] {
  const adopted = new Set(matchDraftAttachments(rows, files).flatMap((file) => (file ? [file.id] : [])))
  return files
    .filter((file) => file.kind === 'ATTACHMENT' && !adopted.has(file.id))
    .sort((left, right) => createdAtTime(left) - createdAtTime(right))
}

/** Filas sin nombre o sin archivo emparejado, incluidas las de archivos sin fila. */
export function incompleteWizardRows(files: WizardDraftFiles, rows: readonly DocumentRow[]): number[] {
  return Array.from({ length: Math.max(files.attachments.length, rows.length) }, (_, index) => index)
    .filter((index) => !rows[index]?.value.trim() || !files.attachments[index])
}

export function hasWizardDraftFiles(files: WizardDraftFiles): boolean {
  return files.protocol !== null || files.attachments.some((file) => file !== null)
}

export function defaultDraftFileName(
  slot: 'protocol' | 'attachment',
  fileName: string,
  existingNames: readonly string[],
): string {
  if (slot === 'protocol') {
    const base = documentNameUpperCase(splitFileName(fileName).base.trim())
    return truncateCodePoints(base || 'PROTOCOLO', DEFAULT_DRAFT_FILE_NAME_MAX_LENGTH)
  }

  const name = documentNameUpperCase(documentNameFromFile(fileName, existingNames))
  if (Array.from(name).length <= DEFAULT_DRAFT_FILE_NAME_MAX_LENGTH) return name

  const base = truncateCodePoints(
    documentNameUpperCase(fileName.replace(/\.[^.]*$/, '').trim() || 'DOCUMENTO'),
    DEFAULT_DRAFT_FILE_NAME_MAX_LENGTH,
  )
  const used = new Set(existingNames.map(normalizeDocumentName))
  let candidate = base
  let number = 2
  while (used.has(normalizeDocumentName(candidate))) {
    const suffix = ` (${number++})`
    candidate = `${truncateCodePoints(base, DEFAULT_DRAFT_FILE_NAME_MAX_LENGTH - suffix.length)}${suffix}`
  }
  return candidate
}

export function draftFileExtension(name: string): string {
  return splitFileName(name).extension.toLowerCase()
}
