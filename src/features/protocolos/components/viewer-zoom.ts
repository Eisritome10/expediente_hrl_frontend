/** Lógica pura del zoom del visor de archivos, sin dependencias de React. */

export const ZOOM_MIN = 50
export const ZOOM_MAX = 300
export const ZOOM_STEP = 25
export const ZOOM_DEFAULT = 100

/** Acota el porcentaje al rango admitido por el visor. */
export function clampZoom(percent: number): number {
  if (!Number.isFinite(percent)) return ZOOM_DEFAULT
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, percent))
}

export function zoomIn(percent: number): number {
  return clampZoom(percent + ZOOM_STEP)
}

export function zoomOut(percent: number): number {
  return clampZoom(percent - ZOOM_STEP)
}

/** Texto visible del porcentaje, por ejemplo «Zoom 125%». */
export function formatZoom(percent: number): string {
  return `Zoom ${Math.round(clampZoom(percent))}%`
}
