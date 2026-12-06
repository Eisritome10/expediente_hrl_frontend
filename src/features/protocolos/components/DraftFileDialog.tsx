import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Eye, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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
      <Button type="button" variant="destructive" className="min-h-11 w-full sm:mr-auto sm:w-auto sm:min-w-28"
        disabled={saving} onClick={onRemove}>
        <Trash2 aria-hidden="true" />Eliminar
      </Button>
      <Button type="button" variant="outline" className="min-h-11 w-full sm:w-auto sm:min-w-28"
        disabled={saving} onClick={onCancel}>
        Cancelar
      </Button>
      {showSave && (
        <Button type="button" className="min-h-11 w-full sm:w-auto sm:min-w-28" loading={saving} onClick={submit}>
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
        <div className="grid gap-4">
          <div className="flex items-start gap-3">
            <FileVisual name={fileName} />
            <div className="grid min-w-0 flex-1 gap-2">
              <label htmlFor={inputId} className="text-sm font-medium">Nombre del documento</label>
              <div className="flex min-w-0 items-center gap-2">
                <Input
                  id={inputId}
                  value={name}
                  autoFocus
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
                <span className="grid h-8 shrink-0 place-items-center bg-muted px-3 font-mono text-sm">{extension || '—'}</span>
              </div>
              {showValidationError && <p id={errorId} role="alert" className="text-sm text-danger-foreground">{validationError}</p>}
              {!unchanged && <p className="text-xs text-muted-foreground">Pulsa Guardar o Enter para aplicar el cambio de nombre.</p>}
              {kind === 'ATTACHMENT' && <p className="text-xs">Este nombre figurará en la constancia de ética.</p>}
            </div>
          </div>
          <div className="flex flex-col gap-3 bg-muted p-3 sm:flex-row sm:items-center sm:justify-between">
            <dl className="grid min-w-0 flex-1 gap-x-4 gap-y-2 text-sm sm:grid-cols-[max-content_1fr]">
              <dt className="text-muted-foreground">Tipo de documento</dt>
              <dd>{kind === 'PROTOCOL' ? 'Protocolo' : 'Documento adjunto'}</dd>
              <dt className="text-muted-foreground">Tipo de archivo</dt>
              <dd>{fileTypeLabel(fileName)}</dd>
              <dt className="text-muted-foreground">Tamaño</dt>
              <dd>{formatFileSize(sizeBytes)}</dd>
            </dl>
            {canView && (
              <Button type="button" variant="info" className="min-h-11 w-full shrink-0 sm:w-auto" aria-label={`Ver ${fileName}`}
                disabled={saving} onClick={() => setViewing(true)}>
                <Eye aria-hidden="true" />Ver documento
              </Button>
            )}
          </div>
          {error !== null && <FormAlert>{error}</FormAlert>}
        </div>
      </FormDialog>
      {viewing && <FileViewerDialog name={fileName} load={stableLoad} onClose={() => setViewing(false)} />}
    </>
  )
}
