import { Upload, X } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ChangeEvent, type DragEvent as ReactDragEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { FileVisual } from '@/components/shared/FileVisual'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { filterDroppedFiles, formatFileSize, hasFiles } from './protocol-file-rules'

const ATTACHMENT_ACCEPT = '.jpg,.jpeg,.png,.webp,.pdf,.docx,.txt'

/** Galería de adjuntos del borrador con barra de herramientas y arrastre nativo. */
export function AttachmentFilePicker<T extends { id: string; originalName: string; sizeBytes: number }>({ files, max, disabled = false, pageDragging = false, busy = false, description, onFiles, onOpen, onRemove }: {
  files: { file: T; documentName: string }[]
  max: number
  disabled?: boolean
  pageDragging?: boolean
  busy?: boolean
  description: string
  onFiles: (files: File[]) => void
  onOpen: (file: T) => void
  onRemove: (file: T) => void
}) {
  const id = useId()
  const descriptionId = `${id}-description`
  const inputRef = useRef<HTMLInputElement>(null)
  const dragDepth = useRef(0)
  const [isDragging, setIsDragging] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  const [rejected, setRejected] = useState<{ name: string; message: string }[]>([])
  const full = files.length >= max
  const surface = pageDragging && !disabled
    ? `relative z-50 border-primary bg-background ring-primary dropzone-pulse ${isDragging ? 'ring-4' : 'ring-2'}`
    : isDragging
      ? 'border-primary bg-primary/5'
      : 'border-border bg-muted/40'

  function handleFiles(selected: File[]) {
    if (disabled || selected.length === 0) return
    const { accepted, rejected: rejectedFiles } = filterDroppedFiles(selected, 'attachment', max - files.length)
    setRejected(rejectedFiles)
    const parts: string[] = []
    if (accepted.length > 0) parts.push(`${accepted.length} archivo(s) listo(s).`)
    if (rejectedFiles.length > 0) parts.push(`${rejectedFiles.length} archivo(s) rechazado(s).`)
    if (parts.length > 0) setAnnouncement(parts.join(' '))
    if (accepted.length > 0) onFiles(accepted)
  }

  function openFilePicker() {
    if (disabled || full) return
    inputRef.current?.click()
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (disabled) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      openFilePicker()
    }
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.currentTarget.files ?? [])
    // Limpiar el valor permite volver a elegir el mismo archivo.
    event.currentTarget.value = ''
    handleFiles(selected)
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

  return <div
    role="group"
    aria-label="Documentos adjuntos"
    aria-describedby={descriptionId}
    onDragEnter={handleDragEnter}
    onDragLeave={handleDragLeave}
    onDragEnd={handleDragEnd}
    onDragOver={handleDragOver}
    onDrop={handleDrop}
    className={cn(
      'border-2 border-dashed motion-safe:transition-colors motion-reduce:transition-none',
      surface,
    )}
  >
    <div
      role="button"
      tabIndex={disabled || full ? -1 : 0}
      aria-label="Seleccionar archivos adjuntos"
      aria-describedby={descriptionId}
      aria-disabled={disabled || full}
      onClick={(event) => {
        if (event.target === inputRef.current) return
        openFilePicker()
      }}
      onKeyDown={handleKeyDown}
      className={cn(
        'flex min-h-11 cursor-pointer items-center gap-3 p-4 text-sm',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        disabled && 'cursor-not-allowed opacity-60',
      )}
    >
      <Upload aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <p className="font-medium">Arrastra archivos aquí o haz clic para seleccionar</p>
        <p id={descriptionId} className="text-xs text-muted-foreground">{description}</p>
      </div>
      <span className="ml-auto shrink-0 font-mono text-xs tabular-nums">{files.length} de {max}</span>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ATTACHMENT_ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        disabled={disabled}
        onChange={handleInputChange}
      />
    </div>
    <p aria-live="polite" className="sr-only">{announcement}</p>
    {rejected.length > 0 && <ul role="status" className="space-y-1 px-3 pb-2 text-xs text-danger-foreground">
      {rejected.map((item, index) => <li key={`${item.name}-${index}`}>{item.name}: {item.message}</li>)}
    </ul>}
    {files.length > 0 && <ul role="list" className="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-3 p-3 pt-0">
      {files.map(({ file, documentName }) => <li key={file.id} className="relative min-w-0">
        <button type="button"
          className="flex min-h-11 w-full flex-col items-center gap-2 border border-border bg-background p-3 text-center hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          aria-label={`Abrir ${file.originalName}`} title={file.originalName} disabled={busy}
          onClick={() => onOpen(file)}>
          <FileVisual name={file.originalName} className="w-full max-w-24 p-3" />
          <span className="w-full truncate text-xs">{documentName}</span>
          <span className="text-xs text-muted-foreground">{formatFileSize(file.sizeBytes)}</span>
        </button>
        <Button type="button" variant="ghost" size="icon" className="absolute right-1 top-1 min-h-9 min-w-9 text-danger-foreground"
          aria-label={`Quitar adjunto ${documentName}`} disabled={busy} onClick={() => onRemove(file)}>
          <X aria-hidden="true" />
        </Button>
      </li>)}
    </ul>}
  </div>
}
