import { hasFiles } from './protocol-file-rules.ts'

export type FileDragDepthEvent = 'enter' | 'leave' | 'reset'

/** Indica si el arrastre trae archivos (y no texto o enlaces). */
export function isFileDrag(types: ArrayLike<string> | null | undefined): boolean {
  return hasFiles(types)
}

/** Contador de profundidad del arrastre: entra +1, sale -1 sin bajar de 0, reset a 0. */
export function nextDragDepth(depth: number, event: FileDragDepthEvent): number {
  if (event === 'reset') return 0
  const next = depth + (event === 'enter' ? 1 : -1)
  return Math.max(0, next)
}
