import { Button, Icon, IconButton, Stack, cx } from '@hrl/core-ui'
import { useEffect, useId, useRef, useState, type ChangeEvent, type DragEvent as ReactDragEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { FileVisual } from '@/components/shared/FileVisual'
import { hasDocumentType, shouldShowDocumentTypeBadge } from './document-type-field'
import { filterDroppedFiles, formatFileSize, hasFiles } from './protocol-file-rules'
import { UploadLoadingBanner } from './UploadLoadingBanner'

const ATTACHMENT_ACCEPT = '.jpg,.jpeg,.png,.webp,.pdf,.docx,.txt'

/** Galería de adjuntos del borrador con barra de herramientas y arrastre nativo. */
export function AttachmentFilePicker<T extends { id: string; originalName: string; sizeBytes: number; documentType?: string | null }>({ files, max, disabled = false, pageDragging = false, busy = false, uploading = null, description, requireDocumentType = false, onFiles, onOpen, onRemove }: {
  files: { file: T; documentName: string }[]
  max: number
  disabled?: boolean
  pageDragging?: boolean
  busy?: boolean
  uploading?: { current: number; total: number; name: string } | null
  description: string
  /** En el registro el tipo de documento es obligatorio para cada adjunto. */
  requireDocumentType?: boolean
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
    ? cx('ex-dropzone--pulse', isDragging ? 'ex-protocolo-files__ring--active' : 'ex-protocolo-files__ring')
    : isDragging
      ? 'ex-protocolo-files__dragging'
      : 'ex-protocolo-files__idle'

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

  // hrl-nativo: superficie de arrastre HTML5 con rol, teclado y eventos de div.
  return <div
    role="group"
    aria-label="Documentos adjuntos"
    aria-describedby={descriptionId}
    aria-busy={uploading !== null || undefined}
    onDragEnter={handleDragEnter}
    onDragLeave={handleDragLeave}
    onDragEnd={handleDragEnd}
    onDragOver={handleDragOver}
    onDrop={handleDrop}
    className={cx(
      'ex-protocolo-files__drop-border',
      surface,
    )}
  >
    <Stack direction="row" align="center" gap={3}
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
      className={cx(
        'ex-protocolo-files__drop',
        disabled && 'ex-protocolo-files__disabled',
      )}
    >
      <Icon name="sh-upload" size={20} className="ex-protocolo-files__upload" />
      <div className="ex-protocolo-files__min">
        <p className="ex-protocolo-files__label">Arrastra archivos aquí o haz clic para seleccionar</p>
        <p id={descriptionId} className="ex-protocolo-files__meta">{description}</p>
      </div>
      <span className="ex-protocolo-files__count">{files.length} de {max}</span>
      {/* hrl-nativo: input file oculto con accept, ref y reseteo nativos. */}
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ATTACHMENT_ACCEPT}
        className="ex-protocolo-files__sr"
        tabIndex={-1}
        aria-hidden="true"
        disabled={disabled}
        onChange={handleInputChange}
      />
    </Stack>
    <p aria-live="polite" className="ex-protocolo-files__sr">{announcement}</p>
    {uploading !== null && <UploadLoadingBanner
      label={`Subiendo «${uploading.name}»…`}
      detail={`Archivo ${uploading.current} de ${uploading.total}`}
      className="ex-protocolo-files__uploading-banner"
    />}
    {rejected.length > 0 && <ul role="status" className="ex-protocolo-files__rejections">
      {rejected.map((item, index) => <li key={`${item.name}-${index}`}>{item.name}: {item.message}</li>)}
    </ul>}
    {files.length > 0 && <ul role="list" className="ex-protocolo-files__gallery">
      {files.map(({ file, documentName }) => {
        const showTypeBadge = shouldShowDocumentTypeBadge(documentName, file.documentType)
        const missingType = requireDocumentType && !hasDocumentType(file.documentType)
        return <li key={file.id} className="ex-protocolo-files__item">
          <Button type="button" tone="plain"
            className="ex-protocolo-files__tile"
            aria-label={`Abrir ${file.originalName}`} title={file.documentType ? `${file.originalName} · ${file.documentType}` : file.originalName} disabled={busy}
            onClick={() => onOpen(file)}>
            <FileVisual name={file.originalName} className="ex-protocolo-files__visual" />
            <span className="ex-protocolo-files__caption" title={documentName}>{documentName}</span>
            {showTypeBadge && file.documentType && (
              <span className="ex-protocolo-files__type" title={file.documentType}>
                <span className="ex-protocolo-files__type-text">{file.documentType}</span>
              </span>
            )}
            <span className="ex-protocolo-files__meta">{formatFileSize(file.sizeBytes)}</span>
          </Button>
          <IconButton data-slot="button" type="button" icon="sh-close" className="ex-protocolo-files__remove"
            aria-label={`Quitar adjunto ${documentName}`} disabled={busy} onClick={() => onRemove(file)} />
          {missingType && <div className="ex-protocolo-files__warning" role="status">
            <span>Falta el tipo de documento</span>
            <Button type="button" tone="ghost" size="sm" onClick={() => onOpen(file)}>Elegir tipo</Button>
          </div>}
        </li>
      })}
    </ul>}
  </div>
}
