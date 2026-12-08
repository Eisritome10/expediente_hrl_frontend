import { useId, useState, type ReactNode } from 'react'
import { Button, Stack } from '@hrl/core-ui'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { FileVisual } from '@/components/shared/FileVisual'
import { FormDialog } from '@/components/shared/FormDialog'
import { formatInstant } from '@/lib/date-format'
import { DocumentTypeField } from './DocumentTypeField'
import { normalizeDocumentType } from './document-type-field'
import { buildRenameBody, formatFileSize, splitFileName, validateFileBaseName } from './protocol-file-rules'
import type { ProtocolFile } from '@/types/entities'

/** Modal presentacional con los datos del archivo y la edición de su nombre y tipo. */
export function FileDetailsDialog({ file, editable, saving, deleting, downloading, deleteLabel, uploadedByName, onClose, onRename, onDelete, onDownload, viewer }: {
  file: ProtocolFile
  editable: boolean
  saving: boolean
  deleting: boolean
  downloading: boolean
  deleteLabel: { title: string; description: string } | null
  uploadedByName: string | null
  onClose: () => void
  onRename: (body: { name: string; documentType?: string | null }) => Promise<unknown>
  onDelete: () => Promise<unknown>
  onDownload: () => void
  viewer: ReactNode
}) {
  const { base, extension } = splitFileName(file.originalName)
  const [name, setName] = useState(base)
  const [documentType, setDocumentType] = useState<string | null>(file.documentType ?? null)
  const [hasEdited, setHasEdited] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const inputId = useId()
  const errorId = `${inputId}-error`
  const trimmedName = name.trim()
  const error = validateFileBaseName(name)
  const isAttachment = file.kind === 'ATTACHMENT'
  const normalizedDocumentType = normalizeDocumentType(documentType)
  // En modo editable refleja de inmediato «Sin especificar»; fuera de él, el
  // valor persistido tal cual.
  const displayedDocumentType = editable ? normalizeDocumentType(documentType) : file.documentType
  const unchanged = trimmedName === base.trim()
    && (!isAttachment || normalizedDocumentType === normalizeDocumentType(file.documentType))
  const canSave = editable && !saving && !unchanged && error === null
  const saveLabel = isAttachment ? 'Guardar cambios' : 'Guardar nombre'
  const roleLabel = file.kind === 'PROTOCOL' ? 'Protocolo' : isAttachment ? 'Documento adjunto' : 'Informe'
  const sizeLabel = formatFileSize(file.sizeBytes)

  async function handleSave() {
    if (!canSave) return
    try {
      await onRename({
        ...buildRenameBody(trimmedName, extension),
        ...(isAttachment ? { documentType: normalizedDocumentType } : {}),
      })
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
      {editable && deleteLabel !== null && (
        <Button data-slot="button" type="button" tone="danger" className="ex-protocolo-file-dialog__button ex-protocolo-file-dialog__remove" onClick={() => setConfirmingDelete(true)}>Eliminar</Button>
      )}
      <Button data-slot="button" type="button" tone="ghost" className="ex-protocolo-file-dialog__button" onClick={onClose}>Cerrar</Button>
      <div className="ex-protocolo-file-dialog__viewer">{viewer}</div>
      <Button data-slot="button" type="button" className="ex-protocolo-file-dialog__button" disabled={downloading} onClick={onDownload}>
        {downloading ? 'Descargando…' : 'Descargar'}
      </Button>
    </>
  )

  return (
    <>
      <FormDialog size="md" title="Archivo del protocolo" onClose={onClose} footer={footer}>
        <Stack gap={4} className="ex-protocolo-file-dialog">
          <div className="ex-protocolo-file-dialog__hero">
            <FileVisual name={file.originalName} />
            <div className="ex-protocolo-file-dialog__hero-body">
              <p className="ex-protocolo-file-dialog__filename">{file.originalName}</p>
              <p className="ex-protocolo-file-dialog__hero-meta">
                <span>{roleLabel}</span>
                <span aria-hidden="true"> · </span>
                <span>{sizeLabel}</span>
              </p>
            </div>
          </div>

          {editable && (
            <Stack gap={3} className="ex-protocolo-file-dialog__editor">
              <Stack gap={2} className="ex-protocolo-file-dialog__field">
                <label htmlFor={inputId} className="ex-protocolo-file-dialog__label">Nombre del archivo</label>
                <div className="ex-protocolo-file-dialog__input-group" data-invalid={error !== null || undefined}>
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
                  <span className="ex-protocolo-file-dialog__extension" aria-hidden="true">{extension || '—'}</span>
                </div>
                {hasEdited && error && <p id={errorId} role="alert" className="ex-protocolo-file-dialog__error">{error}</p>}
              </Stack>

              {isAttachment && (
                <DocumentTypeField id={`${inputId}-type`} label="Tipo de documento" value={documentType} onChange={setDocumentType} disabled={saving} />
              )}

              <div>
                <Button data-slot="button" type="button" className="ex-protocolo-file-dialog__action" loading={saving} loadingText={saveLabel} disabled={!canSave} onClick={() => void handleSave()}>{saveLabel}</Button>
              </div>
            </Stack>
          )}

          <section aria-label="Registro del archivo" className="ex-protocolo-file-dialog__info">
            <p className="ex-protocolo-file-dialog__section-title">Registro del archivo</p>
            <dl className="ex-protocolo-file-dialog__metadata">
              {!editable && isAttachment && displayedDocumentType !== null && (
                <div className="ex-protocolo-file-dialog__meta-item">
                  <dt className="ex-protocolo-file-dialog__muted">Tipo de documento</dt>
                  <dd>{displayedDocumentType}</dd>
                </div>
              )}
              <div className="ex-protocolo-file-dialog__meta-item">
                <dt className="ex-protocolo-file-dialog__muted">Creado</dt>
                <dd>{formatInstant(file.createdAt, 'datetime')}</dd>
              </div>
              <div className="ex-protocolo-file-dialog__meta-item">
                <dt className="ex-protocolo-file-dialog__muted">Modificado</dt>
                <dd>{formatInstant(file.updatedAt, 'datetime')}</dd>
              </div>
              {uploadedByName !== null && (
                <div className="ex-protocolo-file-dialog__meta-item">
                  <dt className="ex-protocolo-file-dialog__muted">Subido por</dt>
                  <dd>{uploadedByName}</dd>
                </div>
              )}
            </dl>
          </section>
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
