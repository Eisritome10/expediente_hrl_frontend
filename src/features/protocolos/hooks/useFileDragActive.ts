import { useEffect, useRef, useState } from 'react'
import { isFileDrag, nextDragDepth } from '../components/file-drag-state'

/** Indica si el usuario arrastra archivos sobre la ventana. */
export function useFileDragActive(enabled: boolean): boolean {
  const depth = useRef(0)
  const [dragging, setDragging] = useState(false)

  useEffect(() => {
    if (!enabled) {
      depth.current = 0
      setDragging(false)
      return
    }

    function handleDragEnter(event: DragEvent) {
      if (!isFileDrag(event.dataTransfer?.types)) return
      depth.current = nextDragDepth(depth.current, 'enter')
      setDragging(true)
    }

    function handleDragLeave() {
      depth.current = nextDragDepth(depth.current, 'leave')
      if (depth.current === 0) setDragging(false)
    }

    function handleDrop() {
      depth.current = nextDragDepth(depth.current, 'reset')
      setDragging(false)
    }

    function handleDragEnd() {
      depth.current = nextDragDepth(depth.current, 'reset')
      setDragging(false)
    }

    window.addEventListener('dragenter', handleDragEnter)
    window.addEventListener('dragleave', handleDragLeave)
    window.addEventListener('drop', handleDrop)
    window.addEventListener('dragend', handleDragEnd)
    return () => {
      window.removeEventListener('dragenter', handleDragEnter)
      window.removeEventListener('dragleave', handleDragLeave)
      window.removeEventListener('drop', handleDrop)
      window.removeEventListener('dragend', handleDragEnd)
    }
  }, [enabled])

  return dragging
}
