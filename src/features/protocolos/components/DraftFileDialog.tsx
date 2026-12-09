import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Button, Stack, Icon } from '@hrl/core-ui'
import { FileVisual } from '@/components/shared/FileVisual'
import { FormAlert } from '@/components/shared/FormAlert'
import { FormDialog } from '@/components/shared/FormDialog'
import type { ProtocolDraftFileKind } from '@/types/entities'
import { FileViewerDialog } from './FileViewerDialog'
import { DocumentTypeField } from './DocumentTypeField'
import { normalizeDocumentType } from './document-type-field'
import { documentNameUpperCase } from './document-name'
import { formatFileSize, isDuplicateDocumentName, splitFileName, validateFileBaseName, viewerKind } from './protocol-file-rules'

const DUPLICATE_DOCUMENT_NAME_MESSAGE = 'Ya existe un documento con ese nombre.'

/** Modal presentacional con los datos del archivo de borrador y la edición de su nombre y tipo. */
export function DraftFileDialog({ kind, fileName, sizeBytes, initialName, initialDocumentType, existingNames, saving, error,
  progress, load, onSubmit, onCancel, onRemove }: {
  kind: ProtocolDraftFileKind
  fileName: string
  sizeBytes: number
  initialName: string
  initialDocumentType?: string | null
  existingNames: readonly string[]
  saving: boolean
  error: string | null
  progress?: { current: number; total: number }
  load?: () => Promise<Blob>
  onSubmit: (name: string, documentType: string | null) => void
  onCancel: () => void
  onRemove: () => void
}) {
  const { extension } = splitFileName(fileName)
  const [name, setName] = useState(documentNameUpperCase(initialName))
  const [documentType, setDocumentType] = useState<string | null>(initialDocumentType ?? null)
  const [hasEdited, setHasEdited] = useState(false)
  const [viewing, setViewing] = useState(false)
  // FileViewerDialog recarga cada vez que cambia la identidad de `load`; la ref
  // mantiene una función estable que siempre llama al `load` vigente.
  const loadRef = useRef(load)
  useEffect(() => {
    loadRef.current = load
  }, [load])
  const stableLoad = useCallback(() => {
    const current = loadRef.current
    if (!current) throw new Error('No hay archivo para mostrar.')
    return current()
  }, [])
  const canView = load !== undefined && viewerKind(fileName) !== null
  const inputId = useId()
  const errorId = `${inputId}-error`
  const trimmedName = name.trim()
  const baseError = validateFileBaseName(name)
  const validationError = baseError ?? (kind === 'ATTACHMENT' && isDuplicateDocumentName(name, existingNames)
    ? DUPLICATE_DOCUMENT_NAME_MESSAGE
    : null)
  const unchanged = trimmedName === initialName.trim()
    && (kind !== 'ATTACHMENT' || normalizeDocumentType(documentType) === normalizeDocumentType(initialDocumentType))
  const showSave = !unchanged && validationError === null
  const canSubmit = !saving && showSave
  const showValidationError = hasEdited && validationError !== null
  const roleLabel = kind === 'PROTOCOL' ? 'Protocolo' : 'Documento adjunto'
  const sizeLabel = formatFileSize(sizeBytes)
  const previewName = `${trimmedName || initialName.trim()}${extension}`

  function submit() {
    if (!canSubmit) return
    onSubmit(trimmedName, kind === 'ATTACHMENT' ? normalizeDocumentType(documentType) : null)
  }

  // El cierre con X, Esc o clic fuera descarta el cambio de nombre.
  function close() {
    onCancel()
  }

  const footer = (
    <>
      <Button data-slot="button" type="button" tone="danger" className="ex-protocolo-file-dialog__button ex-protocolo-file-dialog__remove"
        disabled={saving} onClick={onRemove}>
        <Icon name="sh-trash" aria-hidden="true" />Eliminar
      </Button>
      {showSave ? (
        <>
          <Button data-slot="button" type="button" tone="ghost" className="ex-protocolo-file-dialog__button"
            disabled={saving} onClick={onCancel}>
            Cancelar
          </Button>
          <Button data-slot="button" type="button" className="ex-protocolo-file-dialog__button" loading={saving} loadingText="Guardar" onClick={submit}>
            Guardar cambios
          </Button>
        </>
      ) : (
        <Button data-slot="button" type="button" className="ex-protocolo-file-dialog__button"
          disabled={saving} onClick={onCancel}>
          Listo
        </Button>
      )}
    </>
  )

  return (
    <>
      <FormDialog size="md" dismissible={!saving} title="Documento del borrador"
        description={progress ? `Archivo ${progress.current} de ${progress.total}` : undefined}
        onClose={close} footer={footer}>
        <Stack gap={4} className="ex-protocolo-file-dialog">
          <div className="ex-protocolo-file-dialog__hero">
            <FileVisual name={fileName} />
            <div className="ex-protocolo-file-dialog__hero-body">
              <p className="ex-protocolo-file-dialog__filename">{previewName}</p>
              <p className="ex-protocolo-file-dialog__hero-meta">
                <span>{roleLabel}</span>
                <span aria-hidden="true"> · </span>
                <span>{sizeLabel}</span>
              </p>
            </div>
            {canView && (
              <Button data-slot="button" type="button" tone="ghost" size="sm" className="ex-protocolo-file-dialog__preview-btn"
                aria-label={`Ver ${fileName}`} disabled={saving} onClick={() => setViewing(true)}>
                <Icon name="sh-eye" aria-hidden="true" />Ver
              </Button>
            )}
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
                  aria-describedby={showValidationError ? errorId : undefined}
                  onChange={(event) => {
                    setHasEdited(true)
                    setName(documentNameUpperCase(event.currentTarget.value))
                  }}
                  onKeyDown={(event) => {
                    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
                    event.preventDefault()
                    submit()
                  }}
                />
                <span className="ex-protocolo-file-dialog__extension" aria-hidden="true">{extension || '—'}</span>
              </div>
              {showValidationError && <p id={errorId} role="alert" className="ex-protocolo-file-dialog__error">{validationError}</p>}
              {!unchanged && !showValidationError && <p className="ex-protocolo-file-dialog__hint">Pulsa Guardar cambios o Enter para aplicar.</p>}
              {kind === 'ATTACHMENT' && <p className="ex-protocolo-file-dialog__small">Este nombre figurará en la constancia de ética.</p>}
            </Stack>

            {kind === 'ATTACHMENT' && (
              <DocumentTypeField
                id={`${inputId}-document-type`}
                label="Tipo de documento"
                value={documentType}
                onChange={setDocumentType}
                disabled={saving}
                hint="Opcional. Si falta un tipo en el catálogo, puedes crearlo desde el selector."
              />
            )}
          </Stack>

          {error !== null && <FormAlert>{error}</FormAlert>}
        </Stack>
      </FormDialog>
      {viewing && <FileViewerDialog name={fileName} load={stableLoad} onClose={() => setViewing(false)} />}
    </>
  )
}
