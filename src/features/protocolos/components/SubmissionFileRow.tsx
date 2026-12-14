import { useCallback, useState, type ReactNode } from 'react'
import { downloadProtocolFile, type ProtocolFilesScope } from '@/api/protocol-files'
import { formatInstant } from '@/lib/date-format'
import type { ProtocolFile } from '@/types/entities'
import { useProtocolFileDownload } from '../hooks/useProtocolFileDownload'
import { FileViewerDialog } from './FileViewerDialog'
import { formatFileSize, viewerKind } from './protocol-file-rules'
import { ProtocolFileRowView } from './ProtocolFileRowView'

/**
 * Fila estándar de un archivo de un intento de subsanación: pulsarla abre el
 * visor (o descarga si no es visualizable) y las acciones ofrecen ver y
 * descargar. `caption` y `badge` son opcionales porque algunos contenedores ya
 * muestran el documento y la acción.
 */
export function SubmissionFileRow({ protocolId, scope, file, caption, badge, openLabel, viewLabel, downloadLabel }: {
  protocolId: string
  scope: ProtocolFilesScope
  file: ProtocolFile
  caption?: ReactNode
  badge?: ReactNode
  openLabel?: string
  viewLabel?: string
  downloadLabel?: string
}) {
  const { download, downloading } = useProtocolFileDownload(protocolId, scope)
  const [viewing, setViewing] = useState(false)
  const name = file.originalName
  const viewable = viewerKind(name) !== null
  const load = useCallback(() => downloadProtocolFile(protocolId, file.id, scope), [protocolId, file.id, scope])

  function open() {
    if (viewable) setViewing(true)
    else void download(file)
  }

  return <>
    <ProtocolFileRowView
      filename={name}
      caption={caption}
      metadata={(
        <>
          {badge}
          <span className="ex-protocolo-file-dialog__wrap">
            {formatFileSize(file.sizeBytes)} · {formatInstant(file.createdAt, 'date')}
          </span>
        </>
      )}
      openLabel={openLabel ?? `Abrir archivo ${name}`}
      onOpen={open}
      onView={viewable ? () => setViewing(true) : undefined}
      viewLabel={viewLabel ?? `Ver ${name}`}
      onDownload={() => void download(file)}
      downloadLabel={downloadLabel ?? `Descargar ${name}`}
      downloading={downloading === file.id}
    />
    {viewing && (
      <FileViewerDialog
        name={name}
        file={file.kind === 'REVIEW_REPORT' ? file : undefined}
        showUploadedBy={scope === 'staff'}
        load={load}
        onClose={() => setViewing(false)}
      />
    )}
  </>
}
