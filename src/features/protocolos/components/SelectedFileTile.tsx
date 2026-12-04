import { X } from 'lucide-react'
import { FileVisual } from '@/components/shared/FileVisual'
import { Button } from '@/components/ui/button'
import { LocalFileActions } from '@/features/protocolos/components/LocalFileActions'
import { formatFileSize } from '@/features/protocolos/components/protocol-file-rules'

export function SelectedFileTile({ file, removeText, removeLabel, hint, onRemove }: {
  file: File
  removeText: string
  removeLabel: string
  hint?: string
  onRemove: () => void
}) {
  return <div className="flex min-w-0 items-start gap-3 bg-muted/40 p-3" aria-live="polite">
    <FileVisual name={file.name} />
    <div className="grid min-w-0 flex-1 gap-1">
      <p className="font-medium [overflow-wrap:anywhere]">{file.name}</p>
      <p className="text-xs text-muted-foreground">{formatFileSize(file.size)}</p>
      {hint && <p className="text-xs">{hint}</p>}
      <LocalFileActions file={file} />
    </div>
    <Button type="button" variant="ghost" className="min-h-11 text-danger-foreground"
      aria-label={removeLabel} onClick={onRemove}>
      <X aria-hidden="true" />{removeText}
    </Button>
  </div>
}
