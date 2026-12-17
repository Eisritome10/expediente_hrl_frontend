import { Button, Icon, Stack } from '@hrl/core-ui'
import { useEffect, useRef, useState } from 'react'
import { FileVisual } from '@/components/shared/FileVisual'
import { notify } from '@/lib/notify'
import { FileDropZone } from './FileDropZone'
import { FileViewButton } from './FilePreviewButton'
import { LocalFileActions } from './LocalFileActions'
import { getProtocolErrorMessage } from './protocol-error-messages'
import { formatFileSize } from './protocol-file-rules'

export type SingleFileValue =
  | { kind: 'local'; file: File }
  | { kind: 'remote'; name: string; sizeBytes: number; load: () => Promise<Blob> }

type SingleFileSlotProps = {
  slot: 'attachment'
  label: string
  prompt?: string
  description?: string
  limitMessage?: string
  value: SingleFileValue | null
  disabled?: boolean
  uploading?: boolean
  pageDragging?: boolean
  error?: string | null
  hint?: string
  removeLabel?: string
  removeText?: string
  onFiles: (files: File[]) => void
  onRemove?: () => void
  onEdit?: () => void
}

function RemoteFileActions({ name, load }: { name: string; load: () => Promise<Blob> }) {
  const [downloading, setDownloading] = useState(false)
  const resources = useRef(new Map<string, number>())
  useEffect(() => {
    const urls = resources.current
    return () => {
      urls.forEach((timer, url) => { window.clearTimeout(timer); URL.revokeObjectURL(url) })
      urls.clear()
    }
  }, [name, load])

  async function download() {
    if (downloading) return
    setDownloading(true)
    try {
      const blob = await load()
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = name
      link.click()
      const timer = window.setTimeout(() => { URL.revokeObjectURL(url); resources.current.delete(url) }, 1000)
      resources.current.set(url, timer)
    } catch (error) {
      notify.error(getProtocolErrorMessage(error))
    } finally {
      setDownloading(false)
    }
  }

  return <Stack direction="row" wrap align="center" gap={2} className="ex-protocolo-files__actions">
    <FileViewButton name={name} load={load} variant="outline" />
    <Button data-slot="button" type="button" tone="ghost" size="sm" className="ex-protocolo-files__action" loading={downloading} loadingText="Descargar" disabled={downloading}
      onClick={() => void download()} aria-label={`Descargar ${name}`}>
      <Icon name="sh-export" />Descargar
    </Button>
  </Stack>
}

/** Un archivo por sección: zona de carga vacía o tarjeta del archivo seleccionado. */
export function SingleFileSlot({ slot, label, prompt, description, limitMessage, value, disabled = false, uploading = false, pageDragging,
  error, hint, removeLabel, removeText = 'Quitar', onFiles, onRemove, onEdit }: SingleFileSlotProps) {
  const inactive = disabled || uploading
  const name = value?.kind === 'local' ? value.file.name : value?.name ?? ''
  const sizeBytes = value?.kind === 'local' ? value.file.size : value?.sizeBytes ?? 0

  return <Stack as="section" gap={2} aria-label={label} aria-busy={uploading} className="ex-protocolo-files__slot">
    {value === null ? <FileDropZone slot={slot} multiple={false} remainingSlots={1} disabled={inactive} pageDragging={pageDragging}
      label={label} prompt={prompt} description={description} limitMessage={limitMessage} onFiles={onFiles} />
      : <div className="ex-protocolo-files__file">
        <div className="ex-protocolo-files__file-head">
          <FileVisual name={name} />
          <Stack gap={1} className="ex-protocolo-files__body">
            <p className="ex-protocolo-files__name">{name}</p>
            <p className="ex-protocolo-files__meta">{formatFileSize(sizeBytes)}</p>
            {hint && <p className="ex-protocolo-files__small">{hint}</p>}
          </Stack>
        </div>
        <div className="ex-protocolo-files__file-toolbar">
          <fieldset disabled={inactive} aria-label={`Acciones de ${name}`} className="ex-protocolo-files__min">
            {value.kind === 'local' ? <LocalFileActions file={value.file} />
              : <RemoteFileActions key={name} name={value.name} load={value.load} />}
          </fieldset>
          {(onEdit || onRemove) && <Stack direction="row" wrap align="center" gap={2} className="ex-protocolo-files__edit">
            {onEdit && <Button data-slot="button" type="button" tone="ghost" size="sm" className="ex-protocolo-files__action" aria-label={`Editar ${name}`}
              disabled={inactive} onClick={onEdit}>
              <Icon name="sh-pencil" />Editar
            </Button>}
            {onRemove && <Button data-slot="button" type="button" tone="ghost" size="sm" className="ex-protocolo-files__action ex-protocolo-files__danger"
              aria-label={removeLabel ?? `Quitar ${name}`} disabled={inactive} onClick={onRemove}>
              <Icon name="sh-trash" />{removeText}
            </Button>}
          </Stack>}
        </div>
      </div>}
    <div aria-live="polite" className="ex-protocolo-files__feedback">
      {uploading && <p className="ex-protocolo-files__muted">Subiendo archivo…</p>}
      {error && <p className="ex-protocolo-files__danger">{error}</p>}
    </div>
  </Stack>
}
