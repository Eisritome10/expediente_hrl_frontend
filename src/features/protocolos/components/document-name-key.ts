/** Clave de comparación de nombres de documento; idéntica al `documentNameKey` del backend. */
export function documentNameKey(name: string): string {
  return name.trim().replace(/\s+/gu, ' ').toUpperCase().normalize('NFD').replace(/\p{M}/gu, '')
}
