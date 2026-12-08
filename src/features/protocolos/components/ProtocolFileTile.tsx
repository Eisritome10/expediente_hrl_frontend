import { Button } from '@hrl/core-ui'
import { useState } from 'react'
import type { ProtocolFilesScope } from '@/api/protocol-files'
import { FileVisual } from '@/components/shared/FileVisual'
import { formatInstant } from '@/lib/date-format'
import { ProtocolFileDialog } from './ProtocolFileDialog'
import { shouldShowDocumentTypeBadge } from './document-type-field'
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
      <Button tone="plain"
        type="button"
        className="ex-protocolo-files__protocol"
        aria-label={`Abrir archivo ${file.originalName}`}
        onClick={() => setOpen(true)}
      >
        <FileVisual name={file.originalName} />
        <span className="ex-protocolo-files__summary">
          {title && <span className="ex-protocolo-files__detail">{title}</span>}
          <span className="ex-protocolo-files__filename">{file.originalName}</span>
          {file.kind === 'ATTACHMENT' && shouldShowDocumentTypeBadge(file.originalName, file.documentType) && file.documentType && (
            <span className="ex-protocolo-files__type">{file.documentType}</span>
          )}
          <span className="ex-protocolo-files__detail">
            {formatFileSize(file.sizeBytes)} · {formatInstant(file.createdAt, 'date')}
            {file.committee ? ` · ${file.committee}` : ''}
          </span>
        </span>
      </Button>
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
