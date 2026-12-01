export type CorrectionMode = 'single' | 'multiple'

/** No enviar ids obsoletos, duplicados ni varios en el modo individual. */
export function correctionSelection(mode: CorrectionMode, selected: readonly string[], available: ReadonlySet<string>): string[] {
  const valid = [...new Set(selected)].filter((id) => available.has(id))
  return mode === 'single' ? valid.slice(0, 1) : valid
}

export function correctionSelectionError(mode: CorrectionMode, ids: readonly string[]): string | null {
  if (!ids.length) return 'Selecciona al menos una observación.'
  if (mode === 'multiple' && ids.length < 2) return 'Selecciona al menos dos observaciones para usar un documento para varias.'
  return null
}
