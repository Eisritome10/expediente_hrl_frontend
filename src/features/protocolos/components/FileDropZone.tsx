import { Icon, Stack, cx } from '@hrl/core-ui'
import { useEffect, useId, useRef, useState, type ChangeEvent, type DragEvent as ReactDragEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { filterDroppedFiles, hasFiles } from './protocol-file-rules'

const SINGLE_PROMPT = 'Arrastra un archivo aquí o haz clic para seleccionar'
const MULTIPLE_PROMPT = 'Arrastra uno o más archivos aquí o haz clic para seleccionar'

/** Zona de carga con arrastre HTML5 nativo, validación y avisos accesibles. */
export function FileDropZone({ slot, multiple, remainingSlots, disabled = false, uploading = false, uploadingLabel, pageDragging = false, label, description, prompt, limitMessage, onFiles }: {
  slot: 'protocol' | 'attachment'
  multiple: boolean
  remainingSlots: number
  disabled?: boolean
  uploading?: boolean
  uploadingLabel?: string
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
  const resolvedPrompt = prompt ?? (multiple ? MULTIPLE_PROMPT : SINGLE_PROMPT)
  const resolvedDescription = description ?? (
    slot === 'protocol'
      ? 'Solo 1 archivo · PDF o DOCX, hasta 20 MB.'
      : 'JPG, PNG, WebP, PDF, DOCX o TXT, hasta 20 MB.'
  )
  const describedBy = descriptionId
  const accept = slot === 'protocol' ? '.pdf,.docx' : '.jpg,.jpeg,.png,.webp,.pdf,.docx,.txt'
  const isDisabled = disabled || uploading
  const surface = pageDragging && !isDisabled
    ? cx('ex-dropzone--pulse', isDragging ? 'ex-protocolo-files__ring--active' : 'ex-protocolo-files__ring')
    : isDragging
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
    if (isDisabled) return
    inputRef.current?.click()
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? [])
    // Limpiar el valor permite volver a elegir el mismo archivo.
    event.currentTarget.value = ''
    handleFiles(files)
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (isDisabled) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      openFilePicker()
    }
  }

  function handleDragEnter(event: ReactDragEvent<HTMLDivElement>) {
    if (!hasFiles(event.dataTransfer?.types)) return
    event.preventDefault()
    if (isDisabled) return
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
    event.dataTransfer.dropEffect = isDisabled ? 'none' : 'copy'
  }

  function handleDrop(event: ReactDragEvent<HTMLDivElement>) {
    event.preventDefault()
    dragDepth.current = 0
    setIsDragging(false)
    setAnnouncement('')
    if (isDisabled) return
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
    <Stack gap={2} className="ex-protocolo-files__zone">
      <Stack direction="row" align="center" gap={3}
        role="button"
        tabIndex={isDisabled ? -1 : 0}
        aria-label={label ?? (multiple ? 'Seleccionar archivos' : 'Seleccionar archivo')}
        aria-describedby={describedBy}
        aria-disabled={isDisabled}
        aria-busy={uploading || undefined}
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
        className={cx(
          'ex-protocolo-files__drop ex-protocolo-files__drop-border',
          surface,
          isDisabled && !uploading && 'ex-protocolo-files__disabled',
          uploading && 'ex-protocolo-files__uploading',
        )}
      >
        {uploading
          ? <span aria-hidden="true" className="ex-upload-spinner ex-protocolo-files__upload" />
          : <Icon name="sh-upload" size={20} className="ex-protocolo-files__upload" />}
        <div className="ex-protocolo-files__min">
          <p id={textId} className="ex-protocolo-files__label">
            {uploading ? (uploadingLabel ?? 'Subiendo archivo…') : resolvedPrompt}
          </p>
          <p id={descriptionId} className="ex-protocolo-files__meta">{resolvedDescription}</p>
        </div>
        {/* hrl-nativo: input file oculto con accept, ref y reseteo nativos. */}
        <input
          ref={inputRef}
          type="file"
          className="ex-protocolo-files__sr"
          tabIndex={-1}
          aria-hidden="true"
          multiple={multiple}
          accept={accept}
          disabled={isDisabled}
          onChange={handleInputChange}
        />
      </Stack>
      <div
        role="status"
        aria-live="polite"
        className={rejected.length > 0 ? 'ex-protocolo-files__errors' : 'ex-protocolo-files__sr'}
      >
        {announcement && <p>{announcement}</p>}
        {rejected.length > 0 && (
          <ul role="alert" className="ex-protocolo-files__messages">
            {rejected.map((item, index) => (
              <li key={`${item.name}-${index}`}>{item.name}: {item.message}</li>
            ))}
          </ul>
        )}
      </div>
    </Stack>
  )
}
