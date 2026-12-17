/** Normaliza un texto para búsqueda: sin diacríticos, minúsculas y con los espacios internos colapsados y recortados. */
export function normalizeSearch(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()
}

/** Filtra opciones por etiqueta o metadato normalizados. Sin consulta devuelve una copia completa. */
export function filterOptions<T extends { label: string; meta?: string }>(
  options: readonly T[],
  query: string,
): T[] {
  const term = normalizeSearch(query)
  if (!term) return [...options]
  return options.filter((option) => (
    normalizeSearch(option.label).includes(term) || normalizeSearch(option.meta ?? '').includes(term)
  ))
}

/** Texto a ofrecer como opción «Agregar «texto»»: recortado y con espacios colapsados; null si está vacío o ya hay una opción con la misma etiqueta normalizada (sin tildes, sin distinguir mayúsculas). */
export function customOptionText(query: string, labels: readonly string[]): string | null {
  const text = query.replace(/\s+/g, ' ').trim()
  if (!text) return null
  const key = normalizeSearch(text)
  return labels.some((label) => normalizeSearch(label) === key) ? null : text
}

type NavigationKey = 'ArrowDown' | 'ArrowUp' | 'Home' | 'End'

/** Calcula el índice activo del listbox sin salir del rango válido; un listbox vacío devuelve -1. */
export function moveActiveIndex(key: NavigationKey, index: number, length: number): number {
  if (length <= 0) return -1
  if (key === 'Home') return 0
  if (key === 'End') return length - 1
  const current = Math.min(Math.max(index, -1), length - 1)
  if (key === 'ArrowDown') return current < 0 ? 0 : Math.min(current + 1, length - 1)
  return current <= 0 ? 0 : current - 1
}

/** Alterna un ID en selección múltiple o reemplaza la selección en modo único. */
export function toggleSelection(selected: readonly string[], id: string, multiple: boolean): string[] {
  if (!multiple) return [id]
  return selected.includes(id)
    ? selected.filter((item) => item !== id)
    : [...selected, id]
}
