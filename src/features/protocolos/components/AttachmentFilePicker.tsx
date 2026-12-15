import { Button, Icon, IconButton, Stack, cx } from '@hrl/core-ui'
import { useId } from 'react'
import { FileVisual } from '@/components/shared/FileVisual'
import { useFileDropZone } from '@/features/protocolos/hooks/useFileDropZone'
import { hasDocumentType, shouldShowDocumentTypeBadge } from './document-type-field'
import { formatFileSize } from './protocol-file-rules'
import { UploadLoadingBanner } from './UploadLoadingBanner'

/** Galería de adjuntos del borrador con barra de herramientas y arrastre nativo. */
export function AttachmentFilePicker<T extends { id: string; originalName: string; sizeBytes: number; documentType?: string | null }>({ files, max, disabled = false, pageDragging, busy = false, uploading = null, description, requireDocumentType = false, onFiles, onOpen, onRemove }: {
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
  const full = files.length >= max
  const {
    accept,
    inputRef,
    isDisabled,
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
  } = useFileDropZone({
    slot: 'attachment',
    remainingSlots: max - files.length,
    disabled,
    uploading: uploading !== null,
    pickerDisabled: full,
    pageDragging,
    onFiles,
  })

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
      surfaceClass,
    )}
  >
    <Stack direction="row" align="center" gap={3}
      role="button"
      tabIndex={isDisabled || full ? -1 : 0}
      aria-label="Seleccionar archivos adjuntos"
      aria-describedby={descriptionId}
      aria-disabled={isDisabled || full}
      onClick={(event) => {
        if (event.target === inputRef.current) return
        openFilePicker()
      }}
      onKeyDown={handleKeyDown}
      className={cx(
        'ex-protocolo-files__drop',
        (isDisabled || full) && uploading === null && 'ex-protocolo-files__disabled',
        uploading !== null && 'ex-protocolo-files__uploading',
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
        accept={accept}
        className="ex-protocolo-files__sr"
        tabIndex={-1}
        aria-hidden="true"
        disabled={isDisabled}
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
