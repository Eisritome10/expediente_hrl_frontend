import { Pencil, X } from 'lucide-react'
import { FileVisual } from '@/components/shared/FileVisual'
import { Button } from '@/components/ui/button'
import type { ProtocolDraftFile } from '@/types/entities'
import { DraftFileActions } from './DraftFileActions'
import { formatFileSize } from './protocol-file-rules'

/** Tarjeta de un archivo ya guardado en el borrador del servidor. */
export function DraftFileTile({ file, removeLabel, busy, hint, load, onEdit, onRemove }: {
  file: ProtocolDraftFile
  removeLabel: string
  busy?: boolean
  hint?: string
  load: () => Promise<Blob>
  onEdit: () => void
  onRemove: () => void
}) {
  return <div className="flex min-w-0 items-start gap-3 bg-muted/40 p-3" aria-live="polite">
    <FileVisual name={file.originalName} />
    <div className="grid min-w-0 flex-1 gap-1">
      <p className="font-medium [overflow-wrap:anywhere]">{file.originalName}</p>
      <p className="text-xs text-muted-foreground">{formatFileSize(file.sizeBytes)}</p>
      {hint && <p className="text-xs">{hint}</p>}
      <DraftFileActions file={file} load={load} />
    </div>
    <div className="flex flex-col gap-2 sm:flex-row">
      <Button type="button" variant="ghost" className="min-h-11" aria-label={`Editar ${file.originalName}`}
        disabled={busy} onClick={onEdit}>
        <Pencil aria-hidden="true" />Editar
      </Button>
      <Button type="button" variant="ghost" className="min-h-11 text-danger-foreground" aria-label={removeLabel}
        disabled={busy} onClick={onRemove}>
        <X aria-hidden="true" />Quitar
      </Button>
    </div>
  </div>
}
