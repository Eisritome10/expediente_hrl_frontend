import type { ProtocolFile } from '../../../types/entities.ts'

/** Modo del vínculo de una observación con un documento del protocolo. */
export type ObservationLinkMode = 'GENERAL' | 'EXISTING' | 'NEW'

/** Vínculo observación-documento: general, documento existente o documento nuevo. */
export type ObservationLink = { mode: ObservationLinkMode; fileId: string }

export const GENERAL_LINK: ObservationLink = { mode: 'GENERAL', fileId: '' }

/** Deriva el vínculo desde una observación existente. */
export function linkFromObservation(observation: { requiresNewDocument?: boolean; document?: { fileId: string } | null }): ObservationLink {
  if (observation.document) return { mode: 'EXISTING', fileId: observation.document.fileId }
  if (observation.requiresNewDocument) return { mode: 'NEW', fileId: '' }
  return GENERAL_LINK
}

/** Deja el vínculo en su forma canónica: EXISTING sin archivo pasa a GENERAL y los demás modos no guardan fileId. */
export function normalizeLink(link: ObservationLink): ObservationLink {
  if (link.mode === 'EXISTING') return link.fileId ? link : GENERAL_LINK
  return link.fileId ? { mode: link.mode, fileId: '' } : link
}

/** Compara dos vínculos sobre su forma normalizada. */
export function linksEqual(a: ObservationLink, b: ObservationLink): boolean {
  const left = normalizeLink(a)
  const right = normalizeLink(b)
  return left.mode === right.mode && left.fileId === right.fileId
}

/** Campos de vínculo para crear un dictamen. */
export function linkToCreateFields(link: ObservationLink): { fileId?: string; requiresNewDocument?: boolean } {
  const normalized = normalizeLink(link)
  if (normalized.mode === 'EXISTING') return { fileId: normalized.fileId }
  if (normalized.mode === 'NEW') return { requiresNewDocument: true }
  return {}
}

/** Campos de vínculo para actualizar un dictamen, incluyendo cómo quitar el vínculo anterior. */
export function linkToUpdateFields(link: ObservationLink): { fileId: string | null; requiresNewDocument: boolean } {
  const normalized = normalizeLink(link)
  if (normalized.mode === 'EXISTING') return { fileId: normalized.fileId, requiresNewDocument: false }
  if (normalized.mode === 'NEW') return { fileId: null, requiresNewDocument: true }
  return { fileId: null, requiresNewDocument: false }
}

/** Primer error del vínculo, o null si es válido. */
export function validateLink(link: ObservationLink): string | null {
  if (link.mode === 'EXISTING' && !link.fileId) return 'Selecciona el documento relacionado.'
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
