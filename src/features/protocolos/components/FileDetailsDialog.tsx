import { useId, useState, type ReactNode } from 'react'
import { Button, Stack } from '@hrl/core-ui'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { FileVisual } from '@/components/shared/FileVisual'
import { FormDialog } from '@/components/shared/FormDialog'
import { formatInstant } from '@/lib/date-format'
import { buildRenameBody, formatFileSize, splitFileName, validateFileBaseName } from './protocol-file-rules'
import type { ProtocolFile } from '@/types/entities'

/** Modal presentacional con los datos del archivo y la edición de su nombre. */
export function FileDetailsDialog({ file, editable, saving, deleting, downloading, deleteLabel, uploadedByName, onClose, onRename, onDelete, onDownload, viewer }: {
  file: ProtocolFile
  editable: boolean
  saving: boolean
  deleting: boolean
  downloading: boolean
  deleteLabel: { title: string; description: string } | null
  uploadedByName: string | null
  onClose: () => void
  onRename: (body: { name: string }) => Promise<unknown>
  onDelete: () => Promise<unknown>
  onDownload: () => void
  viewer: ReactNode
}) {
  const { base, extension } = splitFileName(file.originalName)
  const [name, setName] = useState(base)
  const [hasEdited, setHasEdited] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const inputId = useId()
  const errorId = `${inputId}-error`
  const trimmedName = name.trim()
  const error = validateFileBaseName(name)
  const unchanged = trimmedName === base.trim()
  const canSave = editable && !saving && !unchanged && error === null

  async function handleSave() {
    if (!canSave) return
    try {
      await onRename(buildRenameBody(trimmedName, extension))
    } catch {
      // La mutación ya notifica el error.
    }
  }

  async function handleConfirmDelete() {
    try {
      await onDelete()
      setConfirmingDelete(false)
      onClose()
    } catch {
      // El diálogo de confirmación se cierra y el modal principal permanece abierto.
      setConfirmingDelete(false)
    }
  }

  const footer = (
    <>
      <Button data-slot="button" type="button" tone="plain" className="ex-protocolo-file-dialog__button" onClick={onClose}>Cerrar</Button>
      <div className="ex-protocolo-file-dialog__viewer">{viewer}</div>
      <Button data-slot="button" type="button" className="ex-protocolo-file-dialog__button" disabled={downloading} onClick={onDownload}>
        {downloading ? 'Descargando…' : 'Descargar'}
      </Button>
      {editable && deleteLabel !== null && (
        <Button data-slot="button" type="button" tone="danger" className="ex-protocolo-file-dialog__button" onClick={() => setConfirmingDelete(true)}>Eliminar</Button>
      )}
    </>
  )

  return (
    <>
      <FormDialog size="md" title="Archivo del protocolo" description={file.originalName} onClose={onClose} footer={footer}>
        <Stack className="ex-protocolo-file-dialog">
          <Stack className="ex-protocolo-file-dialog__heading">
            <FileVisual name={file.originalName} />
            {editable ? (
              <Stack className="ex-protocolo-file-dialog__field">
                <label htmlFor={inputId} className="ex-protocolo-file-dialog__label">Nombre del archivo</label>
                <Stack className="ex-protocolo-file-dialog__input-row">
                  {/* hrl-nativo: Input del kit no reenvía id, aria-* ni los atributos de foco. */}
                  <input data-slot="input" className="ex-protocolo-file-dialog__input"
                    id={inputId}
                    value={name}
                    data-form-autofocus
                    disabled={saving}
                    aria-invalid={error !== null}
                    aria-describedby={error ? errorId : undefined}
                    onChange={(event) => {
                      setHasEdited(true)
                      setName(event.currentTarget.value)
                    }}
                  />
                  <span className="ex-protocolo-file-dialog__extension">{extension || '—'}</span>
                </Stack>
                {hasEdited && error && <p id={errorId} role="alert" className="ex-protocolo-file-dialog__error">{error}</p>}
                <div>
                  <Button data-slot="button" type="button" className="ex-protocolo-file-dialog__action" loading={saving} loadingText="Guardar nombre" disabled={!canSave} onClick={() => void handleSave()}>Guardar nombre</Button>
                </div>
              </Stack>
            ) : (
              <p className="ex-protocolo-file-dialog__filename">{file.originalName}</p>
            )}
          </Stack>
          <dl className="ex-protocolo-file-dialog__metadata">
            <dt className="ex-protocolo-file-dialog__muted">Tamaño</dt>
            <dd>{formatFileSize(file.sizeBytes)}</dd>
            <dt className="ex-protocolo-file-dialog__muted">Creado</dt>
            <dd>{formatInstant(file.createdAt, 'datetime')}</dd>
            <dt className="ex-protocolo-file-dialog__muted">Modificado</dt>
            <dd>{formatInstant(file.updatedAt, 'datetime')}</dd>
            {uploadedByName !== null && (
              <>
                <dt className="ex-protocolo-file-dialog__muted">Subido por</dt>
                <dd>{uploadedByName}</dd>
              </>
            )}
          </dl>
        </Stack>
      </FormDialog>
      {confirmingDelete && deleteLabel !== null && (
        <ConfirmDialog
          open
          onClose={() => setConfirmingDelete(false)}
          onConfirm={() => void handleConfirmDelete()}
          title={deleteLabel.title}
          description={deleteLabel.description}
          confirmLabel="Eliminar"
          loading={deleting}
        />
      )}
    </>
  )
}
