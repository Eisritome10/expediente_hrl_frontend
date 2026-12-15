import { cx } from '@hrl/core-ui'
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ChangeEvent,
  type DragEvent as ReactDragEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import { fileDragCoordinator } from '@/features/protocolos/components/file-drag-coordinator'
import { isFileDrag, nextDragDepth } from '@/features/protocolos/components/file-drag-state'
import { filterDroppedFiles, hasFiles } from '@/features/protocolos/components/protocol-file-rules'

const ATTACHMENT_ACCEPT = '.jpg,.jpeg,.png,.webp,.pdf,.docx,.txt'

export interface UseFileDropZoneOptions {
  slot: 'attachment'
  remainingSlots: number
  disabled?: boolean
  uploading?: boolean
  pickerDisabled?: boolean
  pageDragging?: boolean
  limitMessage?: string
  onFiles: (files: File[]) => void
}

/**
 * Centraliza el estado de arrastre nativo, validación de archivos, prevención global
 * de apertura en el navegador y registro en el coordinador global de spotlight.
 */
export function useFileDropZone({
  slot,
  remainingSlots,
  disabled = false,
  uploading = false,
  pickerDisabled = false,
  pageDragging,
  limitMessage,
  onFiles,
}: UseFileDropZoneOptions) {
  const inputRef = useRef<HTMLInputElement>(null)
  const dragDepth = useRef(0)
  const [isDragging, setIsDragging] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  const [rejected, setRejected] = useState<{ name: string; message: string }[]>([])

  const isDisabled = disabled || uploading
  const canOpenPicker = !(isDisabled || pickerDisabled)
  const globalDragging = useSyncExternalStore(
    fileDragCoordinator.subscribe,
    fileDragCoordinator.getSnapshot,
    fileDragCoordinator.getServerSnapshot,
  )
  const participatesInSpotlight = !isDisabled && pageDragging !== false

  useEffect(() => {
    if (!participatesInSpotlight) return
    return fileDragCoordinator.registerDropZone()
  }, [participatesInSpotlight])

  // Evita que soltar un archivo fuera de la zona lo abra en el navegador.
  useEffect(() => {
    function handleWindowDrag(event: DragEvent) {
      if (hasFiles(event.dataTransfer?.types)) event.preventDefault()
    }
    window.addEventListener('dragover', handleWindowDrag)
    window.addEventListener('drop', handleWindowDrag)
    return () => {
      window.removeEventListener('dragover', handleWindowDrag)
      window.removeEventListener('drop', handleWindowDrag)
    }
  }, [])

  const activeDragging = isDragging && !isDisabled
  const effectivePageDragging = pageDragging ?? globalDragging
  const surfaceClass = effectivePageDragging && !isDisabled
    ? cx('ex-dropzone--pulse', activeDragging ? 'ex-protocolo-files__ring--active' : 'ex-protocolo-files__ring')
    : activeDragging
      ? 'ex-protocolo-files__dragging'
      : 'ex-protocolo-files__idle'

  function handleFiles(files: File[]) {
    if (isDisabled || files.length === 0) return
    const { accepted, rejected: rejectedFiles } = filterDroppedFiles(files, slot, remainingSlots, limitMessage)
    setRejected(rejectedFiles)
    const parts: string[] = []
    if (accepted.length > 0) parts.push(`${accepted.length} archivo(s) listo(s).`)
    if (rejectedFiles.length > 0) parts.push(`${rejectedFiles.length} archivo(s) rechazado(s).`)
    if (parts.length > 0) setAnnouncement(parts.join(' '))
    if (accepted.length > 0) onFiles(accepted)
  }

  function openFilePicker() {
    if (!canOpenPicker) return
    inputRef.current?.click()
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? [])
    // Limpiar el valor permite volver a elegir el mismo archivo.
    event.currentTarget.value = ''
    handleFiles(files)
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (!canOpenPicker) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      openFilePicker()
    }
  }

  function handleDragEnter(event: ReactDragEvent<HTMLDivElement>) {
    if (!isFileDrag(event.dataTransfer?.types)) return
    event.preventDefault()
    if (isDisabled) return
    dragDepth.current = nextDragDepth(dragDepth.current, 'enter')
    setIsDragging(true)
    setAnnouncement('Suelta los archivos para adjuntarlos')
  }

  function handleDragLeave() {
    dragDepth.current = nextDragDepth(dragDepth.current, 'leave')
    if (dragDepth.current === 0) {
      setIsDragging(false)
      setAnnouncement('')
    }
  }

  function handleDragEnd() {
    dragDepth.current = nextDragDepth(dragDepth.current, 'reset')
    setIsDragging(false)
    setAnnouncement('')
  }

  function handleDragOver(event: ReactDragEvent<HTMLDivElement>) {
    if (!isFileDrag(event.dataTransfer?.types)) return
    event.preventDefault()
    event.dataTransfer.dropEffect = isDisabled ? 'none' : 'copy'
  }

  function handleDrop(event: ReactDragEvent<HTMLDivElement>) {
    event.preventDefault()
    dragDepth.current = nextDragDepth(dragDepth.current, 'reset')
    setIsDragging(false)
    setAnnouncement('')
    if (isDisabled) return
    handleFiles(Array.from(event.dataTransfer.files))
  }

  return {
    accept: ATTACHMENT_ACCEPT,
    inputRef,
    isDisabled,
    isDragging: activeDragging,
    announcement,
    rejected,
    surfaceClass,
    openFilePicker,
    handleInputChange,
    handleKeyDown,
    handleDragEnter,
    handleDragLeave,
    handleDragEnd,
    handleDragOver,
    handleDrop,
  }
}
