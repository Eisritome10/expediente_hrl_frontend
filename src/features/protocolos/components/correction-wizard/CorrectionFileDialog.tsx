import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Eye, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { FileVisual } from '@/components/shared/FileVisual'
import { FormAlert } from '@/components/shared/FormAlert'
import { FormDialog } from '@/components/shared/FormDialog'
import type { CorrectionDraftFile, CorrectionDraftItemInput } from '@/types/entities'
import type { ReplaceableDocument } from '../correction-entry-drafts'
import { FileViewerDialog } from '../FileViewerDialog'
import { documentNameUpperCase } from '../document-name'
import { describeAcceptedTypes, fileTypeLabel, formatFileSize, isDuplicateDocumentName, splitFileName, validateFileBaseName, validateProtocolFile, viewerKind } from '../protocol-file-rules'

const DUPLICATE_DOCUMENT_NAME_MESSAGE = 'Ya existe un documento con ese nombre.'
const SELECT_CLASS = 'h-auto min-h-11 w-full min-w-0 bg-muted px-3 py-2 text-sm outline-none transition-colors focus:outline-solid focus:outline-2 focus:outline-ring focus:outline-offset-[-2px] disabled:cursor-not-allowed disabled:opacity-50'

/** Modal de un archivo de la subsanación: define si reemplaza un documento o agrega uno nuevo. */
export function CorrectionFileDialog({ file, replaceable, existingNames, proposedName, saving, error,
  progress, load, onSubmit, onCancel, onRemove }: {
  file: CorrectionDraftFile
  replaceable: readonly ReplaceableDocument[]
  existingNames: readonly string[]
  proposedName?: string | null
  saving: boolean
  error: string | null
  progress?: { current: number; total: number }
  load?: () => Promise<Blob>
  onSubmit: (item: CorrectionDraftItemInput) => void
  onCancel: () => void
  onRemove: () => void
}) {
  const { extension } = splitFileName(file.originalName)
  const [action, setAction] = useState<'REPLACE' | 'ADD'>(file.action)
  const [targetFileId, setTargetFileId] = useState(file.targetFileId ?? '')
  const [name, setName] = useState(documentNameUpperCase(proposedName ?? file.documentName ?? ''))
  const [hasEdited, setHasEdited] = useState(false)
  const [targetTouched, setTargetTouched] = useState(false)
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
  const canView = load !== undefined && viewerKind(file.originalName) !== null
  const inputId = useId()
  const targetId = useId()
  const inputErrorId = `${inputId}-error`
  const trimmedName = name.trim()
  const addValidationError = validateFileBaseName(name) ?? (isDuplicateDocumentName(name, existingNames)
    ? DUPLICATE_DOCUMENT_NAME_MESSAGE
    : null)
  const showAddError = hasEdited && addValidationError !== null
  const target = replaceable.find((document) => document.id === targetFileId)
  const fileTarget = action === 'REPLACE' && target?.kind === 'PROTOCOL' ? 'protocol' : 'attachment'
  const fileError = validateProtocolFile({ name: file.originalName, size: file.sizeBytes }, fileTarget)
  const valid = fileError === null && (action === 'REPLACE' ? target !== undefined : addValidationError === null)
  const unchanged = action === file.action && (action === 'REPLACE'
    ? targetFileId === (file.targetFileId ?? '')
    : trimmedName === documentNameUpperCase((file.documentName ?? '').trim()))
  const canSubmit = !saving && valid && !unchanged
  const showTargetError = targetTouched && targetFileId === ''

  function submit() {
    if (!canSubmit) return
    if (action === 'REPLACE') {
      onSubmit({ action: 'REPLACE', targetFileId })
      return
    }
    onSubmit({ action: 'ADD', documentName: documentNameUpperCase(trimmedName) })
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
      {valid && !unchanged && (
        <Button type="button" className="min-h-11 w-full sm:w-auto sm:min-w-28" loading={saving} disabled={saving}
          onClick={submit}>
          Guardar
        </Button>
      )}
      {valid && unchanged && (
        <Button type="button" className="min-h-11 w-full sm:w-auto sm:min-w-28" disabled={saving} onClick={onCancel}>
          Listo
        </Button>
      )}
    </>
  )

  const description = <>{file.originalName}{progress ? ` · Archivo ${progress.current} de ${progress.total}` : ''}</>

  return (
    <>
      <FormDialog size="md" dismissible={!saving} title="Archivo de la subsanación" description={description}
        onClose={onCancel} footer={footer}>
        <div className="grid gap-4">
          <div className="flex items-start gap-3">
            <FileVisual name={file.originalName} />
            <div className="grid min-w-0 flex-1 gap-3">
              <div role="group" aria-label="Qué hacer con este archivo" className="grid gap-2 sm:grid-cols-2">
                <Button type="button" variant={action === 'REPLACE' ? 'default' : 'outline'}
                  className="min-h-11 w-full justify-start" aria-pressed={action === 'REPLACE'} disabled={saving}
                  onClick={() => setAction('REPLACE')}>
                  Reemplazar un documento
                </Button>
                <Button type="button" variant={action === 'ADD' ? 'default' : 'outline'}
                  className="min-h-11 w-full justify-start" aria-pressed={action === 'ADD'} disabled={saving}
                  onClick={() => setAction('ADD')}>
                  Agregar un documento nuevo
                </Button>
              </div>
              {action === 'REPLACE' ? (
                <div className="grid min-w-0 gap-1.5">
                  <label htmlFor={targetId} className="text-sm font-medium">Documento que reemplaza</label>
                  <select
                    id={targetId}
                    className={SELECT_CLASS}
                    value={targetFileId}
                    disabled={saving || replaceable.length === 0}
                    aria-invalid={showTargetError}
                    onChange={(event) => {
                      setTargetTouched(true)
                      setTargetFileId(event.currentTarget.value)
                    }}>
                    <option value="">Elige un documento</option>
                    {replaceable.map((document) => (
                      <option key={document.id} value={document.id}>{document.label}</option>
                    ))}
                  </select>
                  {replaceable.length === 0 && (
                    <p role="status" className="m-0 text-xs text-muted-foreground">No hay documentos vigentes disponibles para reemplazar.</p>
                  )}
                </div>
              ) : (
                <div className="grid min-w-0 gap-2">
                  <label htmlFor={inputId} className="text-sm font-medium">Nombre del documento nuevo</label>
                  <div className="flex min-w-0 items-center gap-2">
                    <Input
                      id={inputId}
                      value={name}
                      autoFocus
                      disabled={saving}
                      aria-invalid={showAddError}
                      aria-describedby={showAddError ? inputErrorId : undefined}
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
                  {trimmedName !== '' && (
                    <p className="text-xs">Se agregará el documento: {documentNameUpperCase(trimmedName)}</p>
                  )}
                  {showAddError && (
                    <p id={inputErrorId} role="alert" className="text-sm text-danger-foreground">{addValidationError}</p>
                  )}
                </div>
              )}
            </div>
          </div>
          <p className="text-xs text-muted-foreground">{describeAcceptedTypes(fileTarget)}, hasta 20 MB.</p>
          {fileError !== null && <FormAlert>{fileError}</FormAlert>}
          <div className="flex flex-col gap-3 bg-muted p-3 sm:flex-row sm:items-center sm:justify-between">
            <dl className="grid min-w-0 flex-1 gap-x-4 gap-y-2 text-sm sm:grid-cols-[max-content_1fr]">
              <dt className="text-muted-foreground">Tipo de archivo</dt>
              <dd>{fileTypeLabel(file.originalName)}</dd>
              <dt className="text-muted-foreground">Tamaño</dt>
              <dd>{formatFileSize(file.sizeBytes)}</dd>
            </dl>
            {canView && (
              <Button type="button" variant="info" className="min-h-11 w-full shrink-0 sm:w-auto"
                aria-label={`Ver ${file.originalName}`} disabled={saving} onClick={() => setViewing(true)}>
                <Eye aria-hidden="true" />Ver documento
              </Button>
            )}
          </div>
          {error !== null && <FormAlert>{error}</FormAlert>}
        </div>
      </FormDialog>
      {viewing && <FileViewerDialog name={file.originalName} load={stableLoad} onClose={() => setViewing(false)} />}
    </>
  )
}
