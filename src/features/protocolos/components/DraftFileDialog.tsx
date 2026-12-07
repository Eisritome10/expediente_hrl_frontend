import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Button, Stack, Icon } from '@hrl/core-ui'
import { FileVisual } from '@/components/shared/FileVisual'
import { FormAlert } from '@/components/shared/FormAlert'
import { FormDialog } from '@/components/shared/FormDialog'
import type { ProtocolDraftFileKind } from '@/types/entities'
import { FileViewerDialog } from './FileViewerDialog'
import { documentNameUpperCase } from './document-name'
import { fileTypeLabel, formatFileSize, isDuplicateDocumentName, splitFileName, validateFileBaseName, viewerKind } from './protocol-file-rules'

const DUPLICATE_DOCUMENT_NAME_MESSAGE = 'Ya existe un documento con ese nombre.'

/** Modal presentacional con los datos del archivo de borrador y la edición de su nombre. */
export function DraftFileDialog({ kind, fileName, sizeBytes, initialName, existingNames, saving, error,
  progress, load, onSubmit, onCancel, onRemove }: {
  kind: ProtocolDraftFileKind
  fileName: string
  sizeBytes: number
  initialName: string
  existingNames: readonly string[]
  saving: boolean
  error: string | null
  progress?: { current: number; total: number }
  load?: () => Promise<Blob>
  onSubmit: (name: string) => void
  onCancel: () => void
  onRemove: () => void
}) {
  const { extension } = splitFileName(fileName)
  const [name, setName] = useState(documentNameUpperCase(initialName))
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
  const showSave = !unchanged && validationError === null
  const canSubmit = !saving && showSave
  const showValidationError = hasEdited && validationError !== null

  function submit() {
    if (!canSubmit) return
    onSubmit(trimmedName)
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
      <Button data-slot="button" type="button" tone="ghost" className="ex-protocolo-file-dialog__button"
        disabled={saving} onClick={onCancel}>
        Cancelar
      </Button>
      {showSave && (
        <Button data-slot="button" type="button" className="ex-protocolo-file-dialog__button" loading={saving} loadingText="Guardar" onClick={submit}>
          Guardar
        </Button>
      )}
    </>
  )

  const description = <>{fileName}{progress ? ` · Archivo ${progress.current} de ${progress.total}` : ''}</>

  return (
    <>
      <FormDialog size="md" dismissible={!saving} title="Documento del borrador" description={description}
        onClose={close} footer={footer}>
        <Stack className="ex-protocolo-file-dialog">
          <Stack className="ex-protocolo-file-dialog__heading">
            <FileVisual name={fileName} />
            <Stack className="ex-protocolo-file-dialog__field">
              <label htmlFor={inputId} className="ex-protocolo-file-dialog__label">Nombre del documento</label>
              <Stack className="ex-protocolo-file-dialog__input-row">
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
                <span className="ex-protocolo-file-dialog__extension">{extension || '—'}</span>
              </Stack>
              {showValidationError && <p id={errorId} role="alert" className="ex-protocolo-file-dialog__error">{validationError}</p>}
              {!unchanged && <p className="ex-protocolo-file-dialog__hint">Pulsa Guardar o Enter para aplicar el cambio de nombre.</p>}
              {kind === 'ATTACHMENT' && <p className="ex-protocolo-file-dialog__small">Este nombre figurará en la constancia de ética.</p>}
            </Stack>
          </Stack>
          <Stack className="ex-protocolo-file-dialog__summary">
            <dl className="ex-protocolo-file-dialog__metadata">
              <dt className="ex-protocolo-file-dialog__muted">Tipo de documento</dt>
              <dd>{kind === 'PROTOCOL' ? 'Protocolo' : 'Documento adjunto'}</dd>
              <dt className="ex-protocolo-file-dialog__muted">Tipo de archivo</dt>
              <dd>{fileTypeLabel(fileName)}</dd>
              <dt className="ex-protocolo-file-dialog__muted">Tamaño</dt>
              <dd>{formatFileSize(sizeBytes)}</dd>
            </dl>
            {canView && (
              <Button data-slot="button" type="button" tone="blue" className="ex-protocolo-file-dialog__button" aria-label={`Ver ${fileName}`}
                disabled={saving} onClick={() => setViewing(true)}>
                <Icon name="sh-eye" aria-hidden="true" />Ver documento
              </Button>
            )}
          </Stack>
          {error !== null && <FormAlert>{error}</FormAlert>}
        </Stack>
      </FormDialog>
      {viewing && <FileViewerDialog name={fileName} load={stableLoad} onClose={() => setViewing(false)} />}
    </>
  )
}
