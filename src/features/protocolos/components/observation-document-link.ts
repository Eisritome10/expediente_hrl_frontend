import type { ProtocolFile } from '../../../types/entities.ts'
import { documentNameKey } from './document-name-key.ts'
import { splitAddDocumentText } from './observation-merge.ts'
import { blockedNameMessage, blockedNameReason, type RequestedNameBlocklist } from './review-wizard-model.ts'

/** Modo del vínculo de una observación con un documento del protocolo. */
export type ObservationLinkMode = 'GENERAL' | 'EXISTING' | 'NEW'

/** Vínculo observación-documento: general, documento existente o documento nuevo. */
export type ObservationLink = { mode: ObservationLinkMode; fileId: string; documentName?: string }

export const GENERAL_LINK: ObservationLink = { mode: 'GENERAL', fileId: '' }

/** Nombre canónico del documento nuevo: trim, espacios colapsados y mayúsculas. */
function normalizeDocumentName(name: string): string {
  return name.trim().replace(/\s+/gu, ' ').toUpperCase()
}

/** Deriva el vínculo desde una observación existente. */
export function linkFromObservation(observation: {
  requiresNewDocument?: boolean
  document?: { fileId: string } | null
  requestedDocumentName?: string | null
  text?: string
}): ObservationLink {
  if (observation.document) return { mode: 'EXISTING', fileId: observation.document.fileId }
  if (observation.requiresNewDocument) {
    const documentName = (observation.requestedDocumentName ?? splitAddDocumentText(observation.text ?? '').documentName ?? '').trim()
    return documentName ? { mode: 'NEW', fileId: '', documentName } : { mode: 'NEW', fileId: '' }
  }
  return GENERAL_LINK
}

/**
 * Deja el vínculo en su forma canónica: EXISTING sin archivo pasa a GENERAL, los
 * demás modos no guardan fileId y solo NEW conserva el nombre normalizado.
 */
export function normalizeLink(link: ObservationLink): ObservationLink {
  if (link.mode === 'EXISTING') return link.fileId ? { mode: 'EXISTING', fileId: link.fileId } : GENERAL_LINK
  if (link.mode === 'NEW') {
    const documentName = normalizeDocumentName(link.documentName ?? '')
    return documentName ? { mode: 'NEW', fileId: '', documentName } : { mode: 'NEW', fileId: '' }
  }
  return GENERAL_LINK
}

/** Compara dos vínculos sobre su forma normalizada; en NEW compara también el nombre. */
export function linksEqual(a: ObservationLink, b: ObservationLink): boolean {
  const left = normalizeLink(a)
  const right = normalizeLink(b)
  if (left.mode !== right.mode) return false
  if (left.mode === 'NEW') return documentNameKey(left.documentName ?? '') === documentNameKey(right.documentName ?? '')
  return left.fileId === right.fileId
}

/** Campos de vínculo para crear un dictamen. */
export function linkToCreateFields(link: ObservationLink): { fileId?: string; requiresNewDocument?: boolean; requestedDocumentName?: string } {
  const normalized = normalizeLink(link)
  if (normalized.mode === 'EXISTING') return { fileId: normalized.fileId }
  if (normalized.mode === 'NEW') {
    return { requiresNewDocument: true, ...(normalized.documentName ? { requestedDocumentName: normalized.documentName } : {}) }
  }
  return {}
}

/** Campos de vínculo para actualizar un dictamen, incluyendo cómo quitar el vínculo anterior. */
export function linkToUpdateFields(link: ObservationLink): { fileId: string | null; requiresNewDocument: boolean; requestedDocumentName?: string } {
  const normalized = normalizeLink(link)
  if (normalized.mode === 'EXISTING') return { fileId: normalized.fileId, requiresNewDocument: false }
  if (normalized.mode === 'NEW') {
    return { fileId: null, requiresNewDocument: true, ...(normalized.documentName ? { requestedDocumentName: normalized.documentName } : {}) }
  }
  return { fileId: null, requiresNewDocument: false }
}

/**
 * Primer error del vínculo, o null si es válido. Un documento nuevo solo exige
 * nombre cuando su vínculo cambió; así se sigue editando el texto de
 * observaciones antiguas atascadas. El bloqueo compara nombres normalizados.
 */
export function validateLink(link: ObservationLink, original?: ObservationLink, blocklist?: RequestedNameBlocklist): string | null {
  if (link.mode === 'EXISTING' && !link.fileId) return 'Selecciona el documento relacionado.'
  if (link.mode === 'NEW' && (!original || !linksEqual(link, original))) {
    const documentName = normalizeLink(link).documentName ?? ''
    if (!documentName) return 'Indica el nombre del documento nuevo.'
    const reason = blocklist ? blockedNameReason(documentName, blocklist) : null
    if (reason) return blockedNameMessage(reason, documentName)
  }
  return null
}

type LinkableProtocolFile = Pick<ProtocolFile, 'id' | 'kind' | 'documentName' | 'version' | 'current'>

/** Documentos vigentes vinculables (protocolo y adjuntos), con el vínculo previo agregado al final si ya no está vigente. */
export function linkableDocuments(
  files: readonly LinkableProtocolFile[],
  keep?: { fileId: string; label: string } | null,
): { id: string; label: string }[] {
  const documents = files
    .filter((file) => file.current === true && (file.kind === 'PROTOCOL' || file.kind === 'ATTACHMENT'))
    .map((file) => ({
      id: file.id,
      kind: file.kind,
      label: `${file.documentName ?? 'Protocolo'} · v${file.version}`,
    }))
    .sort((a, b) => {
      const kindOrder = (a.kind === 'PROTOCOL' ? 0 : 1) - (b.kind === 'PROTOCOL' ? 0 : 1)
      return kindOrder !== 0 ? kindOrder : a.label.localeCompare(b.label, 'es')
    })
    .map(({ id, label }) => ({ id, label }))
  if (keep && !documents.some((document) => document.id === keep.fileId)) {
    documents.push({ id: keep.fileId, label: keep.label })
  }
  return documents
}

/** Etiqueta visible del vínculo de una observación, con su estado de reemplazo. */
export function observationDocumentLabel(
  observation: { requiresNewDocument?: boolean; document?: { documentName: string | null; version: number; superseded: boolean } | null },
): { text: string; superseded: boolean } | null {
  if (observation.document) {
    return {
      text: `Documento: ${observation.document.documentName ?? 'Protocolo'} (v${observation.document.version})`,
      superseded: observation.document.superseded,
    }
  }
  if (observation.requiresNewDocument) return { text: 'Requiere documento nuevo', superseded: false }
  return null
}
