import { documentNameUpperCase } from './document-name.ts'
import { normalizeDocumentType } from './document-type-field.ts'

export const GENERIC_ADD_DOCUMENT_NAME = 'Documento nuevo'

/**
 * Convierte títulos en mayúsculas sostenidas a *Sentence case* en español para su
 * visualización, sin alterar los valores enviados al backend ni el emparejamiento.
 */
export function formatSentenceCase(value: string): string {
  const trimmed = value.trim()
  if (!trimmed) return ''
  const lower = trimmed.toLocaleLowerCase('es')
  return `${lower.charAt(0).toLocaleUpperCase('es')}${lower.slice(1)}`
}

export interface AddChecklistSlotLike {
  name: string
  file: unknown | null
}

/**
 * Calcula los tipos de documento solicitados aún pendientes para el paso de agregar
 * documentos. En edición incluye `currentDocument` para conservar la selección actual.
 * Cuando todas las ranuras son genéricas («Documento nuevo»), devuelve `options: undefined`
 * para habilitar el catálogo completo de tipos.
 */
export function pendingRequestedDocumentTypes(
  addSlots: readonly AddChecklistSlotLike[],
  currentDocument?: string | null,
): { options: string[] | undefined; hasNamedSlots: boolean } {
  const seen = new Set<string>()
  const options: string[] = []
  let hasNamedSlots = false

  for (const slot of addSlots) {
    if (slot.name === GENERIC_ADD_DOCUMENT_NAME) continue
    hasNamedSlots = true
    if (slot.file !== null) continue
    const normalized = normalizeDocumentType(slot.name)
    if (!normalized || seen.has(normalized)) continue
    seen.add(normalized)
    options.push(normalized)
  }

  const normalizedCurrent = normalizeDocumentType(currentDocument)
  if (
    normalizedCurrent &&
    currentDocument?.trim() !== GENERIC_ADD_DOCUMENT_NAME &&
    normalizedCurrent !== normalizeDocumentType(GENERIC_ADD_DOCUMENT_NAME) &&
    !seen.has(normalizedCurrent)
  ) {
    seen.add(normalizedCurrent)
    options.push(normalizedCurrent)
  }

  if (options.length > 0 || hasNamedSlots) {
    return { options, hasNamedSlots: true }
  }
  return { options: undefined, hasNamedSlots: false }
}

/**
 * Resuelve `documentName` y `documentType` para subir o actualizar un archivo `ADD`.
 * Cuando hay ranuras nombradas, `documentName` toma el `documentType` elegido para
 * que `wizardDocumentSlots` lo empareje automáticamente con su ranura.
 */
export function resolveAddSubmissionMeta({
  baseName,
  documentType,
  hasNamedSlots,
}: {
  baseName: string
  documentType: string | null
  hasNamedSlots: boolean
}): { documentName: string; documentType: string | null } {
  const normalizedType = normalizeDocumentType(documentType)
  const documentName = hasNamedSlots && normalizedType
    ? normalizedType
    : documentNameUpperCase(baseName.trim())
  return { documentName, documentType: normalizedType }
}
