import { useId, useState, type ReactNode } from 'react'
import { Button, Icon, Stack, Tabs } from '@hrl/core-ui'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { FileVisual } from '@/components/shared/FileVisual'
import { FormDialog } from '@/components/shared/FormDialog'
import { formatInstant } from '@/lib/date-format'
import { DocumentTypeField } from './DocumentTypeField'
import { normalizeDocumentType } from './document-type-field'
import { buildRenameBody, formatFileSize, splitFileName, validateFileBaseName } from './protocol-file-rules'
import type { ProtocolFile } from '@/types/entities'

/** Modal presentacional con los datos del archivo y la edición de su nombre y tipo. */
export function FileDetailsDialog({ file, editable, saving, deleting, downloading, deleteLabel, uploadedByName, onClose, onRename, onDelete, onDownload, onUpdateVersion, viewer, versions, versionCount }: {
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
  onUpdateVersion?: () => void
  viewer: ReactNode
  versions?: ReactNode
  versionCount?: number
}) {
  const { base, extension } = splitFileName(file.originalName)
  const [name, setName] = useState(base)
  const [documentType, setDocumentType] = useState<string | null>(file.documentType ?? null)
  const [hasEdited, setHasEdited] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [tab, setTab] = useState<'informacion' | 'versiones'>('informacion')
  const tabsId = useId()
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
  const downloadLabel = downloading ? `Descargando ${file.originalName}…` : `Descargar ${file.originalName}`
  const hasVersions = versions != null && versions !== false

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
      <div className="ex-protocolo-file-dialog__foot-start">
        {editable && deleteLabel !== null && (
          <Button data-slot="button" type="button" tone="danger" className="ex-protocolo-file-dialog__button ex-protocolo-file-dialog__remove" onClick={() => setConfirmingDelete(true)}>Eliminar</Button>
        )}
      </div>
      <div className="ex-protocolo-file-dialog__foot-end">
        <div className="ex-protocolo-file-dialog__viewer">{viewer}</div>
        <Button data-slot="button" type="button" className="ex-protocolo-file-dialog__button ex-protocolo-file-dialog__icon-button" disabled={downloading} onClick={onDownload} aria-label={downloadLabel} title={downloadLabel}>
          <Icon name="sh-export" aria-hidden="true" />
        </Button>
        {onUpdateVersion && (
          <Button data-slot="button" type="button" tone="ghost" icon="sh-upload" className="ex-protocolo-file-dialog__button ex-protocolo-file-dialog__update" onClick={onUpdateVersion}>Actualizar versión</Button>
        )}
      </div>
    </>
  )

  return (
    <>
      <FormDialog size="md" title="Archivo del protocolo" onClose={onClose} footer={footer}>
        <Stack gap={4} className="ex-protocolo-file-dialog">
          {hasVersions && (
            <div className="ex-protocolo-tabs ex-protocolo-file-dialog__tabs" ref={(element) => {
              const list = element?.querySelector('.hrl-tabs')
              if (!list) return
              list.setAttribute('role', 'tablist')
              list.setAttribute('aria-label', 'Secciones del archivo')
              const buttons = Array.from(list.querySelectorAll<HTMLButtonElement>('button'))
              buttons.forEach((button, index) => {
                const key = index === 0 ? 'informacion' : 'versiones'
                button.setAttribute('role', 'tab')
                button.setAttribute('aria-selected', String(key === tab))
                button.setAttribute('aria-controls', `${tabsId}-panel-${key}`)
                button.id = `${tabsId}-tab-${key}`
                button.tabIndex = key === tab ? 0 : -1
                button.onkeydown = (event) => {
                  const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1
                    : event.key === 'ArrowRight' ? (index + 1) % buttons.length
                    : event.key === 'ArrowLeft' ? (index + buttons.length - 1) % buttons.length : null
                  if (next === null) return
                  event.preventDefault()
                  buttons[next].click()
                  buttons[next].focus()
                }
              })
            }}>
              <Tabs active={tab} tabs={[
                { key: 'informacion', label: 'Información' },
                {
                  key: 'versiones',
                  label: (
                    <span className="ex-protocolo-tab-label">
                      Versiones
                      <span className="ex-protocolo-tab-count">{versionCount ?? 0}</span>
                    </span>
                  ),
                },
              ]} onChange={(next) => setTab(next as 'informacion' | 'versiones')} />
            </div>
          )}
          <div
            id={`${tabsId}-panel-informacion`}
            role={hasVersions ? 'tabpanel' : undefined}
            aria-labelledby={hasVersions ? `${tabsId}-tab-informacion` : undefined}
            hidden={hasVersions && tab !== 'informacion'}
            className="ex-protocolo-file-dialog__panel"
          >
            <Stack gap={4}>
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
          </div>
          {hasVersions && (
            <div id={`${tabsId}-panel-versiones`} role="tabpanel" aria-labelledby={`${tabsId}-tab-versiones`} hidden={tab !== 'versiones'} className="ex-protocolo-file-dialog__panel">
              {versions}
            </div>
          )}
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
