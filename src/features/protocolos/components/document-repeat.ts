import { documentNameKey } from './document-name-key.ts'

/** Segundos que la confirmación de un documento repetido permanece deshabilitada. */
export const REPEATED_CONFIRM_DELAY_SECONDS = 3

export interface RepeatableDocument {
  name?: string | null
  type?: string | null
}

export type RepeatedDocumentSource = 'file' | 'request'

function comparableKey(value: string | null | undefined): string | null {
  const trimmed = value?.trim()
  return trimmed ? documentNameKey(trimmed) : null
}

function comparableKeys(document: RepeatableDocument): string[] {
  const keys = [comparableKey(document.name), comparableKey(document.type)]
  return keys.filter((key): key is string => key !== null)
}

function documentLabel(document: RepeatableDocument): string | null {
  const name = document.name?.trim()
  if (name) return name
  const type = document.type?.trim()
  return type || null
}

/**
 * Compara el nombre y el tipo del candidato contra el nombre y el tipo de los documentos
 * existentes (misma clave que el backend, sin acentos ni mayúsculas). Devuelve el nombre
 * (o el tipo) del existente que coincide, o null si no hay repetición.
 */
export function findRepeatedDocument(
  candidate: RepeatableDocument,
  existing: readonly RepeatableDocument[],
): string | null {
  const candidateKeys = comparableKeys(candidate)
  if (candidateKeys.length === 0) return null
  for (const document of existing) {
    const matches = comparableKeys(document).some((key) => candidateKeys.includes(key))
    if (!matches) continue
    const label = documentLabel(document)
    if (label) return label
  }
  return null
}

/** Pregunta de confirmación para un documento cuyo nombre o tipo ya figura en el protocolo. */
export function repeatedDocumentMessage(label: string, source: RepeatedDocumentSource): string {
  return source === 'request'
    ? `Ya se solicitó el documento «${label}» en este protocolo. ¿Desea añadirlo nuevamente?`
    : `Este protocolo ya cuenta con el archivo «${label}». ¿Desea añadirlo nuevamente?`
}
