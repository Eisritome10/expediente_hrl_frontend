import { Button, Grid, Badge, Icon } from '@hrl/core-ui'
import type { ProtocolFilesScope } from '@/api/protocol-files'
import { formatInstant } from '@/lib/date-format'
import { FilePreviewButton } from './FilePreviewButton'
import type { DocumentVersionGroup } from './document-version-history'
import type { ProtocolFile } from '@/types/entities'

/** Lista de versiones de un documento, reutilizable en el historial y en el modal del archivo. */
export function DocumentVersionList({ protocolId, scope, group, download, downloading, versionedViewLabels = false }: {
  protocolId: string
  scope: ProtocolFilesScope
  group: DocumentVersionGroup
  download: (file: ProtocolFile) => Promise<void>
  downloading: string | null
  /** true: el botón Ver de cada fila se rotula "Ver versión {n} de {group.title}". */
  versionedViewLabels?: boolean
}) {
  return <Grid as="ul" gap={2} columns={1} className="ex-protocolo-expediente__reset ex-protocolo-expediente--m-0 ex-protocolo-expediente--list-none ex-protocolo-expediente--p-0">
    {group.versions.map((entry) => <li key={entry.file.id} className="ex-protocolo-version-row ex-protocolo-expediente--text-sm">
      <div className="ex-protocolo-version-row__meta">
        <span className="ex-protocolo-expediente--font-mono ex-protocolo-expediente--text-xs">v{entry.version}</span>
        <Badge tone={entry.isCurrent ? 'ok' : 'none'} label={entry.label} />
        <time dateTime={entry.date} className="ex-protocolo-expediente--font-mono ex-protocolo-expediente--text-xs ex-protocolo-expediente--text-muted-foreground">{formatInstant(entry.date, 'date')}</time>
        {entry.uploadedByName && <span className="ex-protocolo-expediente--min-w-0 ex-protocolo-expediente--break-words ex-protocolo-expediente--text-xs ex-protocolo-expediente--text-muted-foreground">Subido por {entry.uploadedByName}</span>}
      </div>
      <div className="ex-protocolo-version-row__actions">
        <FilePreviewButton protocolId={protocolId} scope={scope} file={entry.file} variant="outline" ariaLabel={versionedViewLabels ? `Ver versión ${entry.version} de ${group.title}` : undefined} />
        <Button data-slot="button" type="button" tone="ghost" size="sm" className="ex-protocolo-files__action" aria-label={`Descargar versión ${entry.version} de ${group.title}`} disabled={downloading !== null} onClick={() => void download(entry.file)}>
          <Icon name="sh-export" />{downloading === entry.file.id ? 'Descargando…' : 'Descargar'}
        </Button>
      </div>
    </li>)}
  </Grid>
}
