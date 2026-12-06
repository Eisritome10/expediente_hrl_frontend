import { useState } from 'react'
import type { ProtocolFilesScope } from '@/api/protocol-files'
import { FileVisual } from '@/components/shared/FileVisual'
import { formatInstant } from '@/lib/date-format'
import { ProtocolFileDialog } from './ProtocolFileDialog'
import { formatFileSize } from './protocol-file-rules'
import type { ProtocolFile, ProtocolStatus } from '@/types/entities'

/** Tarjeta de archivo que abre el modal de detalle al hacer clic. */
export function ProtocolFileTile({ protocolId, scope, file, status, title }: {
  protocolId: string
  scope: ProtocolFilesScope
  file: ProtocolFile
  status: ProtocolStatus
  title?: string
}) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        className="flex min-h-11 w-full items-center gap-3 bg-muted p-3 text-left motion-safe:transition-colors motion-reduce:transition-none hover:bg-muted/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        aria-label={`Abrir archivo ${file.originalName}`}
        onClick={() => setOpen(true)}
      >
        <FileVisual name={file.originalName} />
        <span className="min-w-0 flex-1">
          {title && <span className="block text-xs text-muted-foreground">{title}</span>}
          <span className="block break-all text-sm font-medium">{file.originalName}</span>
          <span className="block text-xs text-muted-foreground">
            {formatFileSize(file.sizeBytes)} · {formatInstant(file.createdAt, 'date')}
            {file.committee ? ` · ${file.committee}` : ''}
          </span>
        </span>
      </button>
      {open && (
        <ProtocolFileDialog
          protocolId={protocolId}
          scope={scope}
          file={file}
          status={status}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  )
}
