import { Upload } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ChangeEvent, type DragEvent as ReactDragEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { cn } from '@/lib/utils'
import { filterDroppedFiles, hasFiles } from './protocol-file-rules'

const DEFAULT_DESCRIPTION = 'Arrastra archivos aquí o haz clic para seleccionar'

/** Zona de carga con arrastre HTML5 nativo, validación y avisos accesibles. */
export function FileDropZone({ slot, multiple, remainingSlots, disabled = false, pageDragging = false, label, description, prompt = DEFAULT_DESCRIPTION, limitMessage, onFiles }: {
  slot: 'protocol' | 'attachment'
  multiple: boolean
  remainingSlots: number
  disabled?: boolean
  pageDragging?: boolean
  label?: string
  prompt?: string
  description?: string
  limitMessage?: string
  onFiles: (files: File[]) => void
}) {
  const id = useId()
  const textId = `${id}-text`
  const descriptionId = `${id}-description`
  const inputRef = useRef<HTMLInputElement>(null)
  const dragDepth = useRef(0)
  const [isDragging, setIsDragging] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  const [rejected, setRejected] = useState<{ name: string; message: string }[]>([])
  const describedBy = description ? descriptionId : textId
  const accept = slot === 'protocol' ? '.pdf,.docx' : '.jpg,.jpeg,.png,.webp,.pdf,.docx,.txt'
  const surface = pageDragging && !disabled
    ? `relative z-50 border-primary bg-background ring-primary dropzone-pulse ${isDragging ? 'ring-4' : 'ring-2'}`
    : isDragging
      ? 'border-primary bg-primary/5'
      : 'border-border bg-muted/40'

  function handleFiles(files: File[]) {
    if (disabled || files.length === 0) return
    const { accepted, rejected: rejectedFiles } = filterDroppedFiles(files, slot, remainingSlots, limitMessage)
    setRejected(rejectedFiles)
    const parts: string[] = []
    if (accepted.length > 0) parts.push(`${accepted.length} archivo(s) listo(s).`)
    if (rejectedFiles.length > 0) parts.push(`${rejectedFiles.length} archivo(s) rechazado(s).`)
    if (parts.length > 0) setAnnouncement(parts.join(' '))
    if (accepted.length > 0) onFiles(accepted)
  }

  function openFilePicker() {
    if (disabled) return
    inputRef.current?.click()
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? [])
    // Limpiar el valor permite volver a elegir el mismo archivo.
    event.currentTarget.value = ''
    handleFiles(files)
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (disabled) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      openFilePicker()
    }
  }

  function handleDragEnter(event: ReactDragEvent<HTMLDivElement>) {
    if (!hasFiles(event.dataTransfer?.types)) return
    event.preventDefault()
    if (disabled) return
    dragDepth.current += 1
    setIsDragging(true)
    setAnnouncement('Suelta los archivos para adjuntarlos')
  }

  function handleDragLeave() {
    dragDepth.current = Math.max(0, dragDepth.current - 1)
    if (dragDepth.current === 0) {
      setIsDragging(false)
      setAnnouncement('')
    }
  }

  function handleDragEnd() {
    dragDepth.current = 0
    setIsDragging(false)
    setAnnouncement('')
  }

  function handleDragOver(event: ReactDragEvent<HTMLDivElement>) {
    if (!hasFiles(event.dataTransfer?.types)) return
    event.preventDefault()
    event.dataTransfer.dropEffect = disabled ? 'none' : 'copy'
  }

  function handleDrop(event: ReactDragEvent<HTMLDivElement>) {
    event.preventDefault()
    dragDepth.current = 0
    setIsDragging(false)
    setAnnouncement('')
    if (disabled) return
    handleFiles(Array.from(event.dataTransfer.files))
  }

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

  return (
    <div className="grid gap-2">
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label={label ?? (multiple ? 'Seleccionar archivos' : 'Seleccionar archivo')}
        aria-describedby={describedBy}
        aria-disabled={disabled}
        onClick={(event) => {
          if (event.target === inputRef.current) return
          openFilePicker()
        }}
        onKeyDown={handleKeyDown}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragEnd={handleDragEnd}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        className={cn(
          'flex min-h-11 cursor-pointer items-center gap-3 border-2 border-dashed p-4 text-sm',
          'motion-safe:transition-colors motion-reduce:transition-none',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
          surface,
          disabled && 'cursor-not-allowed opacity-60',
        )}
      >
        <Upload aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
        <div className="min-w-0">
          <p id={textId} className="font-medium">{prompt}</p>
          {description && <p id={descriptionId} className="text-xs text-muted-foreground">{description}</p>}
        </div>
        <input
          ref={inputRef}
          type="file"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          multiple={multiple}
          accept={accept}
          disabled={disabled}
          onChange={handleInputChange}
        />
      </div>
      <div
        role="status"
        aria-live="polite"
        className={rejected.length > 0 ? 'space-y-1 text-xs text-danger-foreground' : 'sr-only'}
      >
        {announcement && <p>{announcement}</p>}
        {rejected.length > 0 && (
          <ul role="alert" className="space-y-1">
            {rejected.map((item, index) => (
              <li key={`${item.name}-${index}`}>{item.name}: {item.message}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
