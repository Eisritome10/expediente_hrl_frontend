import { useEffect, useRef, useState } from 'react'
import { Download, Pencil, X } from 'lucide-react'
import { FileVisual } from '@/components/shared/FileVisual'
import { Button } from '@/components/ui/button'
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
  slot: 'protocol' | 'attachment'
  label: string
  description?: string
  limitMessage?: string
  value: SingleFileValue | null
  disabled?: boolean
  uploading?: boolean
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

  return <div className="flex flex-wrap items-center gap-2">
    <FileViewButton name={name} load={load} />
    <Button type="button" variant="ghost" className="min-h-11" loading={downloading} disabled={downloading}
      onClick={() => void download()} aria-label={`Descargar ${name}`}>
      <Download aria-hidden="true" />Descargar
    </Button>
  </div>
}

/** Un archivo por sección: zona de carga vacía o tarjeta del archivo seleccionado. */
export function SingleFileSlot({ slot, label, description, limitMessage, value, disabled = false, uploading = false,
  error, hint, removeLabel, removeText = 'Quitar', onFiles, onRemove, onEdit }: SingleFileSlotProps) {
  const inactive = disabled || uploading
  const name = value?.kind === 'local' ? value.file.name : value?.name ?? ''
  const sizeBytes = value?.kind === 'local' ? value.file.size : value?.sizeBytes ?? 0

  return <section aria-label={label} aria-busy={uploading} className="min-w-0 space-y-2">
    {value === null ? <FileDropZone slot={slot} multiple={false} remainingSlots={1} disabled={inactive}
      label={label} description={description} limitMessage={limitMessage} onFiles={onFiles} />
      : <div className="flex min-w-0 items-start gap-3 bg-muted/40 p-3">
        <FileVisual name={name} />
        <div className="grid min-w-0 flex-1 gap-1">
          <p className="font-medium [overflow-wrap:anywhere]">{name}</p>
          <p className="text-xs text-muted-foreground">{formatFileSize(sizeBytes)}</p>
          {hint && <p className="text-xs">{hint}</p>}
          <fieldset disabled={inactive} aria-label={`Acciones de ${name}`} className="min-w-0">
            {value.kind === 'local' ? <LocalFileActions file={value.file} />
              : <RemoteFileActions key={name} name={value.name} load={value.load} />}
          </fieldset>
        </div>
        {(onEdit || onRemove) && <div className="flex flex-col gap-2 sm:flex-row">
          {onEdit && <Button type="button" variant="ghost" className="min-h-11" aria-label={`Editar ${name}`}
            disabled={inactive} onClick={onEdit}>
            <Pencil aria-hidden="true" />Editar
          </Button>}
          {onRemove && <Button type="button" variant="ghost" className="min-h-11 text-danger-foreground"
            aria-label={removeLabel ?? `Quitar ${name}`} disabled={inactive} onClick={onRemove}>
            <X aria-hidden="true" />{removeText}
          </Button>}
        </div>}
      </div>}
    <div aria-live="polite" className="space-y-1 text-xs">
      {uploading && <p className="text-muted-foreground">Subiendo archivo…</p>}
      {error && <p className="text-danger-foreground">{error}</p>}
    </div>
  </section>
}
