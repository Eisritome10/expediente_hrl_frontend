import { Icon, Stack, cx } from '@hrl/core-ui'
import { useId } from 'react'
import { useFileDropZone } from '@/features/protocolos/hooks/useFileDropZone'

const SINGLE_PROMPT = 'Arrastra un archivo aquí o haz clic para seleccionar'
const MULTIPLE_PROMPT = 'Arrastra uno o más archivos aquí o haz clic para seleccionar'

/** Zona de carga con arrastre HTML5 nativo, validación y avisos accesibles. */
export function FileDropZone({ slot, multiple, remainingSlots, disabled = false, uploading = false, uploadingLabel, pageDragging, label, description, prompt, limitMessage, onFiles }: {
  slot: 'attachment'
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
  const resolvedPrompt = prompt ?? (multiple ? MULTIPLE_PROMPT : SINGLE_PROMPT)
  const resolvedDescription = description ?? 'JPG, PNG, WebP, PDF, DOCX o TXT, hasta 20 MB.'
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
    slot,
    remainingSlots,
    disabled,
    uploading,
    pageDragging,
    limitMessage,
    onFiles,
  })

  return (
    <Stack gap={2} className="ex-protocolo-files__zone">
      <Stack direction="row" align="center" gap={3}
        role="button"
        tabIndex={isDisabled ? -1 : 0}
        aria-label={label ?? (multiple ? 'Seleccionar archivos' : 'Seleccionar archivo')}
        aria-describedby={descriptionId}
        aria-disabled={isDisabled}
        aria-busy={uploading || undefined}
        onClick={() => openFilePicker()}
        onKeyDown={handleKeyDown}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragEnd={handleDragEnd}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        className={cx(
          'ex-protocolo-files__drop ex-protocolo-files__drop-border',
          surfaceClass,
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
      </Stack>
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
