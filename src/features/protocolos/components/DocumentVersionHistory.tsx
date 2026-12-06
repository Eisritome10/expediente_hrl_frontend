import { Download } from 'lucide-react'
import type { ProtocolFilesScope } from '@/api/protocol-files'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatInstant } from '@/lib/date-format'
import { useProtocolFileDownload } from '../hooks/useProtocolFileDownload'
import { FilePreviewButton } from './FilePreviewButton'
import { groupVersionsByDocument, hasHistory } from './document-version-history'
import type { ProtocolFile } from '@/types/entities'

/** Historial de versiones por documento (protocolo y adjuntos), visible para personal e investigador. */
export function DocumentVersionHistory({ protocolId, scope, files }: {
  protocolId: string
  scope: ProtocolFilesScope
  files: readonly ProtocolFile[]
}) {
  const { download, downloading } = useProtocolFileDownload(protocolId, scope)
  const groups = groupVersionsByDocument(files, scope).filter(hasHistory)
  if (groups.length === 0) return null

  return <div className="grid min-w-0 gap-4">
    {groups.map((group) => <section key={group.documentId} className="grid min-w-0 gap-2" aria-label={`Historial de ${group.title}`}>
      <h4 className="font-semibold">{group.title}</h4>
      <ul className="m-0 grid list-none gap-2 p-0">
        {group.versions.map((entry) => <li key={entry.file.id} className="flex min-w-0 flex-wrap items-center gap-2 bg-muted p-3 text-sm">
          <span className="font-mono text-xs">v{entry.version}</span>
          <Badge className={entry.isCurrent ? 'bg-success-soft text-success-foreground' : 'bg-muted text-muted-foreground'}>{entry.label}</Badge>
          <time dateTime={entry.date} className="font-mono text-xs text-muted-foreground">{formatInstant(entry.date, 'date')}</time>
          {entry.uploadedByName && <span className="min-w-0 break-words text-xs text-muted-foreground">Subido por {entry.uploadedByName}</span>}
          <span className="min-w-0 flex-1" />
          <FilePreviewButton protocolId={protocolId} scope={scope} file={entry.file} variant="info" />
          <Button type="button" variant="default" className="min-h-11" aria-label={`Descargar versión ${entry.version} de ${group.title}`} disabled={downloading !== null} onClick={() => void download(entry.file)}>
            <Download aria-hidden="true" />{downloading === entry.file.id ? 'Descargando…' : 'Descargar'}
          </Button>
        </li>)}
      </ul>
    </section>)}
  </div>
}
