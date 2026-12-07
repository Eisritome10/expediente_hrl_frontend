import { Button, Icon, Stack } from '@hrl/core-ui'
import { FileVisual } from '@/components/shared/FileVisual'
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
  return <Stack direction="row" align="start" gap={3} className="ex-protocolo-files__file" aria-live="polite">
    <FileVisual name={file.originalName} />
    <Stack gap={1} className="ex-protocolo-files__body">
      <p className="ex-protocolo-files__name">{file.originalName}</p>
      <p className="ex-protocolo-files__meta">{formatFileSize(file.sizeBytes)}</p>
      {hint && <p className="ex-protocolo-files__small">{hint}</p>}
      <DraftFileActions file={file} load={load} />
    </Stack>
    <Stack gap={2} className="ex-protocolo-files__edit">
      <Button data-slot="button" type="button" tone="plain" className="ex-protocolo-files__action" aria-label={`Editar ${file.originalName}`}
        disabled={busy} onClick={onEdit}>
        <Icon name="sh-pencil" />Editar
      </Button>
      <Button data-slot="button" type="button" tone="plain" className="ex-protocolo-files__action ex-protocolo-files__danger" aria-label={removeLabel}
        disabled={busy} onClick={onRemove}>
        <Icon name="sh-close" />Quitar
      </Button>
    </Stack>
  </Stack>
}
