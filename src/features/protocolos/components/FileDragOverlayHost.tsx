import { useSyncExternalStore } from 'react'
import { fileDragCoordinator } from './file-drag-coordinator'

/** Renderiza una sola vez el velo global cuando hay arrastre de archivos sobre zonas activas. */
export function FileDragOverlayHost() {
  const active = useSyncExternalStore(
    fileDragCoordinator.subscribe,
    fileDragCoordinator.getSnapshot,
    fileDragCoordinator.getServerSnapshot,
  )

  if (!active) return null

  return <div aria-hidden="true" className="ex-wizard-drag-overlay" />
}
