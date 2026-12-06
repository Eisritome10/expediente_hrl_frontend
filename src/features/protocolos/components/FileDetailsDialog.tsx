import { useId, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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
      <Button type="button" variant="ghost" className="min-h-11 w-full sm:w-auto" onClick={onClose}>Cerrar</Button>
      <div className="contents [&>button]:w-full sm:[&>button]:w-auto">{viewer}</div>
      <Button type="button" className="min-h-11 w-full sm:w-auto" disabled={downloading} onClick={onDownload}>
        {downloading ? 'Descargando…' : 'Descargar'}
      </Button>
      {editable && deleteLabel !== null && (
        <Button type="button" variant="destructive" className="min-h-11 w-full sm:w-auto" onClick={() => setConfirmingDelete(true)}>Eliminar</Button>
      )}
    </>
  )

  return (
    <>
      <FormDialog size="md" title="Archivo del protocolo" description={file.originalName} onClose={onClose} footer={footer}>
        <div className="grid gap-4">
          <div className="flex items-start gap-3">
            <FileVisual name={file.originalName} />
            {editable ? (
              <div className="grid min-w-0 flex-1 gap-2">
                <label htmlFor={inputId} className="text-sm font-medium">Nombre del archivo</label>
                <div className="flex min-w-0 items-center gap-2">
                  <Input
                    id={inputId}
                    value={name}
                    autoFocus
                    disabled={saving}
                    aria-invalid={error !== null}
                    aria-describedby={error ? errorId : undefined}
                    onChange={(event) => {
                      setHasEdited(true)
                      setName(event.currentTarget.value)
                    }}
                  />
                  <span className="grid h-8 shrink-0 place-items-center bg-muted px-3 font-mono text-sm">{extension || '—'}</span>
                </div>
                {hasEdited && error && <p id={errorId} role="alert" className="text-sm text-danger-foreground">{error}</p>}
                <div>
                  <Button type="button" className="min-h-11" loading={saving} disabled={!canSave} onClick={() => void handleSave()}>Guardar nombre</Button>
                </div>
              </div>
            ) : (
              <p className="min-w-0 break-all text-sm font-medium">{file.originalName}</p>
            )}
          </div>
          <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[max-content_1fr]">
            <dt className="text-muted-foreground">Tamaño</dt>
            <dd>{formatFileSize(file.sizeBytes)}</dd>
            <dt className="text-muted-foreground">Creado</dt>
            <dd>{formatInstant(file.createdAt, 'datetime')}</dd>
            <dt className="text-muted-foreground">Modificado</dt>
            <dd>{formatInstant(file.updatedAt, 'datetime')}</dd>
            {uploadedByName !== null && (
              <>
                <dt className="text-muted-foreground">Subido por</dt>
                <dd>{uploadedByName}</dd>
              </>
            )}
          </dl>
        </div>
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
