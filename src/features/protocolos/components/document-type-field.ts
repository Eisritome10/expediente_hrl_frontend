/**
 * Lógica pura del «Tipo de documento» de los adjuntos: normalización y
 * construcción de opciones desde el catálogo CRUD `RequestableDocument`.
 * Sin imports de React ni alias `@/` para poder probarse con `node:test`.
 */

export const DOCUMENT_TYPE_MAX_LENGTH = 180

/**
 * Normaliza un tipo de documento como lo muestra la UI: espacios colapsados,
 * sin extremos y en MAYÚSCULAS de español del Perú (igual que
 * `documentNameUpperCase`). Devuelve `null` cuando queda vacío.
 */
export function normalizeDocumentType(value: string | null | undefined): string | null {
  if (value === null || value === undefined) return null
  const collapsed = value.replace(/\s+/g, ' ').trim()
  if (!collapsed) return null
  return collapsed.toLocaleUpperCase('es-PE')
}

/** `true` cuando el tipo tiene texto tras normalizar (trim incluido). */
export function hasDocumentType(value: string | null | undefined): boolean {
  return normalizeDocumentType(value) !== null
}

/**
 * Construye la lista normalizada y sin duplicados de tipos de documento para el
 * Combobox. Si existe un valor vigente que aún no figura en el catálogo (por
 * ejemplo un valor histórico o recién creado mientras recarga), se incluye para
 * no perder la selección visible.
 */
export function buildDocumentTypeOptions(
  catalogOptions: readonly string[],
  currentValue?: string | null,
): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  for (const option of catalogOptions) {
    const normalized = normalizeDocumentType(option)
    if (!normalized || seen.has(normalized)) continue
    seen.add(normalized)
    result.push(normalized)
  }
  const normalizedCurrent = normalizeDocumentType(currentValue)
  if (normalizedCurrent && !seen.has(normalizedCurrent)) {
    result.push(normalizedCurrent)
  }
  return result
}

/** Resuelve el valor seleccionado para el Combobox (`''` cuando está vacío). */
export function resolveDocumentTypeValue(value: string | null | undefined): string {
  return normalizeDocumentType(value) ?? ''
}

/**
 * Muestra el chip de «Tipo de documento» solo cuando aporta información nueva
 * distinta al nombre visible del documento (evita repetir el mismo texto).
 */
export function shouldShowDocumentTypeBadge(
  documentName: string | null | undefined,
  documentType: string | null | undefined,
): boolean {
  const normalizedType = normalizeDocumentType(documentType)
  if (!normalizedType) return false
  const baseName = (documentName ?? '').replace(/\.[^./\\]+$/, '')
  const normalizedName = normalizeDocumentType(baseName)
  return normalizedName !== normalizedType
}
