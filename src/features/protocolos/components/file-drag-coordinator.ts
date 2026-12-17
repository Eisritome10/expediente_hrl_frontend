import { isFileDrag, nextDragDepth } from './file-drag-state.ts'

export interface DragEventLike {
  dataTransfer?: { types?: ArrayLike<string> | null } | null
  preventDefault: () => void
}

export interface DragEventTarget {
  addEventListener: (type: string, listener: (event: DragEventLike) => void) => void
  removeEventListener: (type: string, listener: (event: DragEventLike) => void) => void
}

export interface FileDragCoordinator {
  subscribe: (listener: () => void) => () => void
  getSnapshot: () => boolean
  getServerSnapshot: () => boolean
  registerDropZone: () => () => void
}

/**
 * Coordina el spotlight global de arrastre de archivos. Solo activa el estado
 * cuando existen zonas activas registradas y el usuario arrastra archivos sobre
 * la ventana, evitando listeners globales innecesarios fuera de pantallas con carga.
 */
export function createFileDragCoordinator(
  target: DragEventTarget | undefined = typeof window !== 'undefined'
    ? (window as unknown as DragEventTarget)
    : undefined,
): FileDragCoordinator {
  let activeDropZones = 0
  let dragDepth = 0
  let windowDragging = false
  let spotlightActive = false
  let attached = false
  const listeners = new Set<() => void>()

  function notify() {
    const next = windowDragging && activeDropZones > 0
    if (next === spotlightActive) return
    spotlightActive = next
    listeners.forEach((listener) => listener())
  }

  function handleDragEnter(event: DragEventLike) {
    if (!isFileDrag(event.dataTransfer?.types)) return
    dragDepth = nextDragDepth(dragDepth, 'enter')
    windowDragging = dragDepth > 0
    notify()
  }

  function handleDragLeave() {
    dragDepth = nextDragDepth(dragDepth, 'leave')
    if (dragDepth === 0) {
      windowDragging = false
      notify()
    }
  }

  function handleDragOver(event: DragEventLike) {
    if (isFileDrag(event.dataTransfer?.types)) event.preventDefault()
  }

  function handleDrop(event: DragEventLike) {
    if (isFileDrag(event.dataTransfer?.types)) event.preventDefault()
    dragDepth = nextDragDepth(dragDepth, 'reset')
    windowDragging = false
    notify()
  }

  function handleDragEnd() {
    dragDepth = nextDragDepth(dragDepth, 'reset')
    windowDragging = false
    notify()
  }

  function attach() {
    if (attached || !target) return
    attached = true
    target.addEventListener('dragenter', handleDragEnter)
    target.addEventListener('dragleave', handleDragLeave)
    target.addEventListener('dragover', handleDragOver)
    target.addEventListener('drop', handleDrop)
    target.addEventListener('dragend', handleDragEnd)
  }

  function detach() {
    if (!attached || !target) return
    attached = false
    target.removeEventListener('dragenter', handleDragEnter)
    target.removeEventListener('dragleave', handleDragLeave)
    target.removeEventListener('dragover', handleDragOver)
    target.removeEventListener('drop', handleDrop)
    target.removeEventListener('dragend', handleDragEnd)
  }

  return {
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    getSnapshot: () => spotlightActive,
    getServerSnapshot: () => false,
    registerDropZone() {
      let released = false
      activeDropZones += 1
      if (activeDropZones === 1) attach()
      notify()
      return () => {
        if (released) return
        released = true
        activeDropZones = Math.max(0, activeDropZones - 1)
        if (activeDropZones === 0) {
          detach()
          dragDepth = 0
          windowDragging = false
        }
        notify()
      }
    },
  }
}

export const fileDragCoordinator = createFileDragCoordinator()
