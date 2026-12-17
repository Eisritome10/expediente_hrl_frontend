import { unionEditableFields, editableFieldsLabel } from './protocol-editable-fields.ts'

export { editableFieldsLabel }

export const ADD_DOCUMENT_MARKER = '\n\nDOCUMENTO A AGREGAR: '

export interface MergeableObservation {
  id: string | null
  text: string
  resolvedAt: string | null
  groupId?: string | null
  requiresNewDocument?: boolean
  requestedDocumentName?: string | null
  editableFields?: readonly string[] | null
  document?: {
    fileId?: string
    documentName: string | null
    version: number
    superseded?: boolean
    removed?: boolean
  } | null
}

export interface ReplaceDocument {
  fileId: string | null
  name: string
  version: number
  superseded: boolean
}

export type MergedObservation<O extends MergeableObservation> = O & {
  id: string | null
  memberIds: string[]
  members: O[]
  baseText: string
  replaceDocuments: ReplaceDocument[]
  addDocuments: string[]
  mergedEditableFields: string[]
  resolvedAt: string | null
}

export function splitAddDocumentText(text: string): { base: string; documentName: string | null } {
  const markerIndex = text.search(new RegExp(ADD_DOCUMENT_MARKER, 'i'))
  if (markerIndex === -1) return { base: text, documentName: null }

  return {
    base: text.slice(0, markerIndex).trim(),
    documentName: text.slice(markerIndex + ADD_DOCUMENT_MARKER.length).trim(),
  }
}

/** Texto base sin el sufijo legado «DOCUMENTO A AGREGAR: …»; solo compatibilidad con datos antiguos. */
export function stripAddDocumentSuffix(text: string): string {
  return splitAddDocumentText(text).base
}

export function mergeObservationGroups<O extends MergeableObservation>(
  observations: readonly O[],
): MergedObservation<O>[] {
  const groups: O[][] = []
  const byGroupId = new Map<string, O[]>()

  for (const observation of observations) {
    if (observation.groupId == null) {
      groups.push([observation])
      continue
    }
    const existing = byGroupId.get(observation.groupId)
    if (existing) existing.push(observation)
    else {
      const members = [observation]
      byGroupId.set(observation.groupId, members)
      groups.push(members)
    }
  }

  return groups.map((members) => {
    const first = members[0]
    const bases = new Set<string>()
    const addDocuments: string[] = []
    const replaceDocuments: ReplaceDocument[] = []
    const fileIds = new Set<string | null>()
    let resolvedAt: string | null = null

    for (const member of members) {
      const { base, documentName } = splitAddDocumentText(member.text)
      bases.add(base)
      if (member.requiresNewDocument) {
        addDocuments.push(member.requestedDocumentName?.trim() || documentName || 'Documento nuevo')
      }
      if (member.document) {
        if (member.document.removed) {
          // Sin versión vigente: se subsana como documento nuevo.
          addDocuments.push(member.document.documentName?.trim() || 'Documento nuevo')
        } else {
          const fileId = member.document.fileId ?? null
          if (!fileIds.has(fileId)) {
            fileIds.add(fileId)
            replaceDocuments.push({
              fileId,
              name: member.document.documentName ?? 'Documento',
              version: member.document.version,
              superseded: member.document.superseded ?? false,
            })
          }
        }
      }
      if (member.resolvedAt !== null &&
        (resolvedAt === null || Date.parse(member.resolvedAt) > Date.parse(resolvedAt))) {
        resolvedAt = member.resolvedAt
      }
    }

    const baseText = [...bases].join('\n\n')
    const mergedEditableFields = unionEditableFields(members.map((member) => member.editableFields))

    return {
      ...first,
      ...(members.length > 1 ? {
        text: baseText,
        requiresNewDocument: members.some((member) => member.requiresNewDocument),
        document: members.find((member) => member.document)?.document ?? null,
        editableFields: mergedEditableFields,
      } : {}),
      memberIds: members.flatMap((member) => member.id === null ? [] : [member.id]),
      members,
      baseText,
      replaceDocuments,
      addDocuments,
      mergedEditableFields,
      resolvedAt: members.every((member) => member.resolvedAt !== null) ? resolvedAt : null,
    }
  })
}
