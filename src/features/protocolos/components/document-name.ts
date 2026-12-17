/** Presenta el nombre de un documento como lo normaliza el backend: MAYÚSCULAS en español del Perú. */
export function documentNameUpperCase(name: string): string {
  return name.toLocaleUpperCase('es-PE')
}
