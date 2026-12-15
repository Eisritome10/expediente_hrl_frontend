import { useId, useState } from 'react'
import { Button, Stack } from '@hrl/core-ui'
import { FileVisual } from '@/components/shared/FileVisual'
import { FormAlert } from '@/components/shared/FormAlert'
import { FormDialog } from '@/components/shared/FormDialog'
import { DocumentTypeField } from './DocumentTypeField'
import { hasDocumentType, normalizeDocumentType } from './document-type-field'
import { documentNameUpperCase } from './document-name'
import { UploadLoadingBanner } from './UploadLoadingBanner'
import { fileTypeLabel, formatFileSize, splitFileName, validateFileBaseName } from './protocol-file-rules'

/**
 * Modal de un adjunto nuevo del protocolo. Presenta el archivo elegido, edita su nombre
 * (sin extensión, en MAYÚSCULAS) y su tipo, y delega la subida al contenedor.
 *
 * `showDocumentType` y `showNameHint` permiten reutilizarlo en flujos donde el tipo y el
 * documento ya vienen fijados por la observación (subsanación). Sus valores por defecto
 * conservan el comportamiento del alta de adjuntos.
 */
export function AttachmentUploadDialog({
  file,
  existingName,
  existingSizeBytes,
  progress,
  saving,
  error,
  onSubmit,
  onCancel,
  title = 'Nuevo documento adjunto',
  description,
  showDocumentType = true,
  showNameHint = true,
  submitLabel = 'Guardar',
  cancelLabel = 'Cancelar',
  requireChange = false,
  loadingLabel = 'Subiendo documento…',
  initialDocumentType = null,
  documentTypeOptions,
  documentTypeHint,
}: {
  file?: File
  existingName?: string
  existingSizeBytes?: number
  progress?: { current: number; total: number }
  saving: boolean
  error: string | null
  onSubmit: (name: string, documentType: string | null) => void
  onCancel: () => void
  title?: string
  description?: string
  showDocumentType?: boolean
  showNameHint?: boolean
  submitLabel?: string
  cancelLabel?: string
  requireChange?: boolean
  loadingLabel?: string
  initialDocumentType?: string | null
  documentTypeOptions?: readonly string[]
  documentTypeHint?: string
}) {
  const fileName = file?.name ?? existingName ?? ''
  const fileSize = file?.size ?? existingSizeBytes ?? 0
  const { base, extension } = splitFileName(fileName)
  const initialName = documentNameUpperCase(base)
  const initialNormalizedType = normalizeDocumentType(initialDocumentType)
  const [name, setName] = useState(initialName)
  const [documentType, setDocumentType] = useState<string | null>(initialNormalizedType)
  const inputId = useId()
  const errorId = `${inputId}-error`
  const trimmedName = name.trim()
  const validationError = validateFileBaseName(name)
  const hasType = hasDocumentType(documentType)
  const unchanged = requireChange
    && trimmedName === initialName.trim()
    && (!showDocumentType || normalizeDocumentType(documentType) === initialNormalizedType)
  const canSubmit = !saving && validationError === null && (!showDocumentType || hasType) && !unchanged
  const previewName = `${trimmedName || base}${extension}`
  const dialogDescription = description ?? (progress ? `Archivo ${progress.current} de ${progress.total}` : undefined)

  function submit() {
    if (!canSubmit) return
    onSubmit(trimmedName, showDocumentType ? documentType : null)
  }

  const footer = (
    <>
      <Button data-slot="button" data-form-dismiss type="button" tone="ghost"
        className="ex-protocolo-file-dialog__button" disabled={saving} onClick={onCancel}>
        {cancelLabel}
      </Button>
      <Button data-slot="button" type="button" className="ex-protocolo-file-dialog__button"
        loading={saving} loadingText={submitLabel} disabled={!canSubmit} onClick={submit}>
        {submitLabel}
      </Button>
    </>
  )

  return (
    <FormDialog size="md" dismissible={!saving} title={title}
      description={dialogDescription}
      onClose={onCancel} footer={footer}>
      <Stack gap={4} className="ex-protocolo-file-dialog">
        <div className="ex-protocolo-file-dialog__hero">
          <FileVisual name={fileName} />
          <div className="ex-protocolo-file-dialog__hero-body">
            <p className="ex-protocolo-file-dialog__filename">{previewName}</p>
            <p className="ex-protocolo-file-dialog__hero-meta">
              <span>{fileTypeLabel(fileName)}</span>
              <span aria-hidden="true"> · </span>
              <span>{formatFileSize(fileSize)}</span>
            </p>
          </div>
        </div>

        <Stack gap={3} className="ex-protocolo-file-dialog__editor">
          <Stack gap={2} className="ex-protocolo-file-dialog__field">
            <label htmlFor={inputId} className="ex-protocolo-file-dialog__label">Nombre del documento</label>
            <div className="ex-protocolo-file-dialog__input-group" data-invalid={validationError !== null || undefined}>
              {/* hrl-nativo: Input del kit no reenvía id, aria-* ni los atributos de foco. */}
              <input data-slot="input" className="ex-protocolo-file-dialog__input"
                id={inputId}
                value={name}
                data-form-autofocus
                disabled={saving}
                aria-invalid={validationError !== null}
                aria-describedby={validationError !== null ? errorId : undefined}
                onChange={(event) => setName(documentNameUpperCase(event.currentTarget.value))}
                onKeyDown={(event) => {
                  if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
                  event.preventDefault()
                  submit()
                }}
              />
              <span className="ex-protocolo-file-dialog__extension" aria-hidden="true">{extension || '—'}</span>
            </div>
            {validationError !== null && <p id={errorId} role="alert" className="ex-protocolo-file-dialog__error">{validationError}</p>}
            {showNameHint && <p className="ex-protocolo-file-dialog__small">Este nombre figurará en la constancia de ética.</p>}
          </Stack>

          {showDocumentType && (
            <DocumentTypeField
              id={`${inputId}-document-type`}
              label="Tipo de documento"
              value={documentType}
              onChange={setDocumentType}
              disabled={saving}
              options={documentTypeOptions}
              required
              hint={documentTypeHint ?? (
                documentTypeOptions === undefined
                  ? 'Si falta un tipo en el catálogo, puedes crearlo desde el selector.'
                  : 'Solo puedes elegir entre los documentos solicitados.'
              )}
            />
          )}
        </Stack>

        {saving && <UploadLoadingBanner compact label={loadingLabel} />}
        {error !== null && <FormAlert>{error}</FormAlert>}
      </Stack>
    </FormDialog>
  )
}
