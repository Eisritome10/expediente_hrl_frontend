import type { ProtocolFile } from '../../../types/entities.ts'
import {
  ATTACHED_DOCUMENTS_MAX,
  type CorrectionEntry,
  type CorrectionReservations,
} from './correction-submission-files.ts'
import { documentDisplayNames } from './document-labels.ts'

export type EntryDraftAction = 'REPLACE' | 'ADD' | ''

/** Borrador editable de una fila del campo de archivos de la subsanación. */
export type EntryDraft = {
  key: string
  file: File | null
  action: EntryDraftAction
  targetFileId: string
  documentName: string
}

export type SuggestedAction = {
  action: 'REPLACE' | 'ADD'
  targetFileId: string
}

export type CorrectionCurrentFileLike = Pick<ProtocolFile, 'id' | 'kind' | 'documentName' | 'current' | 'version' | 'documentId'> & {
  createdAt?: string
}

function currentFileDisplayNames(files: readonly CorrectionCurrentFileLike[]): Map<string, string> {
  return documentDisplayNames(files.map((file) => ({
    id: file.id,
    documentId: file.documentId ?? null,
    documentName: file.documentName,
    createdAt: file.createdAt ?? '',
  })))
}

export type ReplaceableDocument = {
  id: string
  kind: 'PROTOCOL' | 'ATTACHMENT'
  label: string
}

export type ObservationDocumentRef = {
  fileId: string
  documentId: string | null
  documentName: string | null
  kind: 'PROTOCOL' | 'ATTACHMENT'
  removed?: boolean
}

export type ObservationWithDocument = {
  id: string
  requiresNewDocument?: boolean
  document?: ObservationDocumentRef | null
}

export type ObservationDocumentHint = {
  observationId: string
  kind: 'REPLACE' | 'ADD'
  targetFileId: string | null
  label: string
}

let draftKeyCounter = 0

export function newDraftKey(): string {
  draftKeyCounter += 1
  return `draft-${draftKeyCounter}`
}

export function emptyDraft(key: string): EntryDraft {
  return { key, file: null, action: '', targetFileId: '', documentName: '' }
}

/** Documentos vigentes que se pueden reemplazar, sin los reservados por otros intentos. */
export function replaceableDocuments(
  currentFiles: readonly CorrectionCurrentFileLike[],
  reservations: CorrectionReservations,
  keepIds: readonly string[] = [],
): ReplaceableDocument[] {
  const reserved = new Set(reservations.targetFileIds.filter((id) => !keepIds.includes(id)))
  const displayNames = currentFileDisplayNames(currentFiles)
  const documents: ReplaceableDocument[] = []
  for (const file of currentFiles) {
    if (file.current !== true) continue
    if (file.kind !== 'ATTACHMENT') continue
    if (reserved.has(file.id)) continue
    documents.push({
      id: file.id,
      kind: file.kind,
      label: `${file.documentName ? displayNames.get(file.id) ?? file.documentName : 'Documento'} · v${file.version}`,
    })
  }
  return documents.sort((a, b) => a.label.localeCompare(b.label, 'es'))
}

/** Documentos que las observaciones seleccionadas piden reemplazar o agregar. */
export function observationDocumentHints(
  observations: readonly ObservationWithDocument[],
  currentFiles: readonly CorrectionCurrentFileLike[],
): ObservationDocumentHint[] {
  const displayNames = currentFileDisplayNames(currentFiles)
  const hints: ObservationDocumentHint[] = []
  for (const observation of observations) {
    const document = observation.document
    if (document?.removed) {
      // El documento original fue retirado: se cubre con un documento nuevo.
      const label = document.documentName ?? 'Documento'
      hints.push({
        observationId: observation.id,
        kind: 'ADD',
        targetFileId: null,
        label: `Agregar «${label}»`,
      })
    } else if (document) {
      const current = currentFiles.find((file) => file.current === true
        && (document.documentId !== null
          ? file.documentId === document.documentId
          : file.id === document.fileId))
      const label = current?.documentName
        ? displayNames.get(current.id) ?? current.documentName
        : document.documentName ?? 'Documento'
      hints.push({
        observationId: observation.id,
        kind: 'REPLACE',
        targetFileId: current?.id ?? null,
        label: `Reemplazar «${label}»`,
      })
    }
    if (observation.requiresNewDocument === true) {
      hints.push({
        observationId: observation.id,
        kind: 'ADD',
        targetFileId: null,
        label: 'Agregar un documento nuevo',
      })
    }
  }
  return hints
}

/** Acción y documento sugeridos cuando las observaciones apuntan a un único destino. */
export function suggestedAction(hints: readonly ObservationDocumentHint[]): SuggestedAction | null {
  if (hints.length !== 1) return null
  const [hint] = hints
  if (hint.kind === 'REPLACE' && hint.targetFileId !== null) {
    return { action: 'REPLACE', targetFileId: hint.targetFileId }
  }
  if (hint.kind === 'ADD') return { action: 'ADD', targetFileId: '' }
  return null
}

/** Entradas enviables: solo filas con archivo y acción completa. */
export function draftsToEntries(drafts: readonly EntryDraft[]): CorrectionEntry[] {
  const entries: CorrectionEntry[] = []
  for (const draft of drafts) {
    if (draft.file === null) continue
    if (draft.action === 'REPLACE' && draft.targetFileId !== '') {
      entries.push({ file: draft.file, item: { action: 'REPLACE', targetFileId: draft.targetFileId } })
    } else if (draft.action === 'ADD') {
      entries.push({ file: draft.file, item: { action: 'ADD', documentName: draft.documentName } })
    }
  }
  return entries
}

/** Primera fila incompleta del borrador, en el orden en que se corrige. */
export function validateDrafts(drafts: readonly EntryDraft[]): string | null {
  for (const draft of drafts) {
    if (draft.file === null) return 'Cada fila necesita un archivo.'
    if (draft.action === '') return 'Elige qué hacer con cada archivo: reemplazar un documento o agregar uno nuevo.'
    if (draft.action === 'REPLACE' && draft.targetFileId === '') return 'Elige el documento que reemplaza cada archivo.'
  }
  return null
}

/** Documentos adicionales usados y su máximo, contando altas de este intento y reservas. */
export function attachmentCounter({ attachedDocuments, reservations, drafts }: {
  attachedDocuments: readonly string[]
  reservations: CorrectionReservations
  drafts: readonly EntryDraft[]
}): { used: number; max: number } {
  const used = attachedDocuments.length
    + reservations.documentNames.length
    + drafts.filter((draft) => draft.action === 'ADD').length
  return { used, max: ATTACHED_DOCUMENTS_MAX }
}
