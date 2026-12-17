import type { ProtocolFile, SubmissionFile } from '@/types/entities'
import { submissionFileStatus, versionLabel } from './correction-submission-files.ts'
import { documentDisplayNames } from './document-labels.ts'
import { documentNameUpperCase } from './document-name.ts'

export type VersionScope = 'staff' | 'mine'

export interface DocumentVersionEntry {
  file: ProtocolFile
  version: number
  isCurrent: boolean
  label: 'Vigente' | 'Reemplazada'
  date: string
  uploadedByName: string | null
}

export interface DocumentVersionGroup {
  documentId: string
  title: string
  versions: DocumentVersionEntry[]
}

export type SubmissionStatusTone = 'pending' | 'success' | 'neutral' | 'muted'

export interface SubmissionItemView {
  actionLabel: string
  documentLabel: string
  versionText: string
  statusLabel: string
  statusTone: SubmissionStatusTone
  canViewCurrent: boolean
}

export interface SubmissionFileActions {
  viewNew: boolean
  downloadNew: boolean
  viewCurrent: boolean
  downloadCurrent: boolean
}

const ACTION_LABELS: Record<SubmissionFile['action'], string> = {
  REPLACE: 'Reemplaza',
  ADD: 'Agrega',
  LEGACY: 'Evidencia anterior',
}

const STATUS_LABELS: Record<SubmissionFile['state'], string> = {
  PENDING: 'Pendiente',
  PROMOTED: 'Promovido',
  NOT_APPLIED: 'No aplicado',
}

export function versionBadgeLabel(file: { current: boolean }): 'Vigente' | 'Reemplazada' {
  return file.current ? 'Vigente' : 'Reemplazada'
}

/** Etiqueta de la versión que reemplaza el intento: ya reemplazada si el intento fue promovido. */
export function replacedVersionLabel(entry: Pick<SubmissionFile, 'state' | 'replaces'>): string {
  const version = entry.replaces?.version ?? 1
  return `Versión ${entry.state === 'PROMOTED' ? 'reemplazada' : 'actual'} (v${version})`
}

/** Historial por documento (linaje) con sus versiones ordenadas de la más nueva a la más antigua. */
export function groupVersionsByDocument(
  files: readonly ProtocolFile[],
  scope: VersionScope,
): DocumentVersionGroup[] {
  const byDocument = new Map<string, ProtocolFile[]>()
  for (const file of files) {
    if (file.kind !== 'ATTACHMENT') continue
    if (file.documentId === null || file.documentId === undefined) continue
    const group = byDocument.get(file.documentId)
    if (group) group.push(file)
    else byDocument.set(file.documentId, [file])
  }

  const displayNames = documentDisplayNames(files.filter((file) => file.kind === 'ATTACHMENT' && file.documentId))
  const groups: DocumentVersionGroup[] = []
  for (const [documentId, documentFiles] of byDocument) {
    const sorted = [...documentFiles].sort((a, b) => b.version - a.version)
    const displayName = sorted[0]?.documentName
      ? displayNames.get(sorted[0].id) ?? sorted[0].documentName
      : 'Documento'
    groups.push({
      documentId,
      title: documentNameUpperCase(displayName),
      versions: sorted.map((file) => ({
        file,
        version: file.version,
        isCurrent: file.current,
        label: versionBadgeLabel(file),
        date: file.replacedAt ?? file.createdAt,
        uploadedByName: scope === 'mine' ? null : file.uploadedBy?.fullName ?? null,
      })),
    })
  }

  return groups.sort((a, b) => a.title.localeCompare(b.title, 'es'))
}

export function hasHistory(group: Pick<DocumentVersionGroup, 'versions'>): boolean {
  return group.versions.length > 1
}

/** Grupo de versiones del documento del archivo, o null si no tiene documentId, no es PROTOCOL/ATTACHMENT o tiene una sola versión. */
export function versionGroupForFile(
  files: readonly ProtocolFile[],
  file: ProtocolFile,
  scope: VersionScope,
): DocumentVersionGroup | null {
  if (file.documentId === null || file.documentId === undefined) return null
  const group = groupVersionsByDocument(files, scope).find((entry) => entry.documentId === file.documentId)
  return group && hasHistory(group) ? group : null
}

export function submissionItemView(entry: SubmissionFile): SubmissionItemView {
  const status = submissionFileStatus(entry)
  return {
    actionLabel: ACTION_LABELS[entry.action],
    documentLabel: documentNameUpperCase(
      entry.documentName
        ?? entry.replaces?.documentName
        ?? 'Documento',
    ),
    versionText: entry.action === 'REPLACE'
      ? versionLabel(entry.fromVersion, entry.toVersion)
      : entry.action === 'ADD'
        ? `Nuevo · v${entry.toVersion ?? 1}`
        : '',
    statusLabel: entry.action === 'LEGACY' ? 'Archivo de un envío anterior' : STATUS_LABELS[entry.state],
    statusTone: status.tone,
    canViewCurrent: entry.action === 'REPLACE' && entry.replaces !== null,
  }
}

export function submissionFileActions(
  _scope: VersionScope,
  entry: SubmissionFile,
): SubmissionFileActions {
  const canViewCurrent = submissionItemView(entry).canViewCurrent
  return {
    viewNew: true,
    downloadNew: true,
    viewCurrent: canViewCurrent,
    downloadCurrent: canViewCurrent,
  }
}

export function acceptanceNotice(files: readonly SubmissionFile[]): string | null {
  const pending = files.filter((file) => file.state === 'PENDING').length
  if (pending === 0) return null
  if (pending === 1) {
    return 'Al aceptar se promoverá el archivo de este intento como versión vigente de su documento. Al rechazar no se aplicará.'
  }
  return `Al aceptar se promoverán todos los archivos de este intento (${pending}) como versión vigente de sus documentos. Al rechazar no se aplicará ninguno.`
}
