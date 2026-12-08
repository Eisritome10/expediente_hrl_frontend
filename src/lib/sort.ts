const spanishCollator = new Intl.Collator('es', {
  sensitivity: 'base',
  numeric: true,
})

/** Compara textos usando orden alfabético en español (sin distinguir tildes ni mayúsculas). */
export function compareAlphabetical(a: string, b: string): number {
  return spanishCollator.compare(a, b)
}

/** Devuelve una copia ordenada alfabéticamente por su propiedad `label`. */
export function sortByLabel<T extends { label: string }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => compareAlphabetical(a.label, b.label))
}

/** Devuelve una copia ordenada alfabéticamente de un arreglo de textos. */
export function sortAlphabetical(items: readonly string[]): string[] {
  return [...items].sort(compareAlphabetical)
}
