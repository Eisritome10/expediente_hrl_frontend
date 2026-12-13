import { documentNameKey } from './document-name-key.ts'

export interface DisplayNameFile {
  id: string
  documentId: string | null
  documentName: string | null
  createdAt: string
}

interface DisplayGroup {
  key: string
  files: DisplayNameFile[]
  earliest: number
  name: string
}

const FALLBACK_DOCUMENT_NAME = 'Documento'

function timeOf(value: string): number {
  const parsed = Date.parse(value)
  return Number.isNaN(parsed) ? 0 : parsed
}

function baseName(file: DisplayNameFile): string {
  const name = file.documentName?.trim()
  return name || FALLBACK_DOCUMENT_NAME
}

/**
 * Asigna a cada archivo el nombre que se muestra cuando hay repetidos: el documento más
 * antiguo conserva su nombre y los siguientes añaden «(2)», «(3)»… sin persistirse.
 * Agrupa las versiones por `documentId ?? id` y ordena los grupos por su primera versión.
 */
export function documentDisplayNames(files: readonly DisplayNameFile[]): Map<string, string> {
  const groups = new Map<string, DisplayNameFile[]>()
  for (const file of files) {
    const key = file.documentId ?? file.id
    const group = groups.get(key)
    if (group) group.push(file)
    else groups.set(key, [file])
  }

  const ordered: DisplayGroup[] = [...groups.entries()].map(([key, groupFiles]) => {
    const sorted = [...groupFiles].sort((a, b) => timeOf(a.createdAt) - timeOf(b.createdAt)
      || a.id.localeCompare(b.id))
    return { key, files: sorted, earliest: timeOf(sorted[0].createdAt), name: baseName(sorted[0]) }
  }).sort((a, b) => a.earliest - b.earliest || a.key.localeCompare(b.key))

  const counts = new Map<string, number>()
  const baseNames = new Map<string, string>()
  const names = new Map<string, string>()
  for (const group of ordered) {
    const nameKey = documentNameKey(group.name)
    const firstDisplayName = baseNames.get(nameKey) ?? group.name
    baseNames.set(nameKey, firstDisplayName)
    const count = (counts.get(nameKey) ?? 0) + 1
    counts.set(nameKey, count)
    const label = count === 1 ? firstDisplayName : `${firstDisplayName} (${count})`
    for (const file of group.files) names.set(file.id, label)
  }
  return names
}
