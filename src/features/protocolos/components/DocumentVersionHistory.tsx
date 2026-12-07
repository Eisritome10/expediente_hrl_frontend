import { Button, Stack, Grid, Badge, Icon } from '@hrl/core-ui'
import type { ProtocolFilesScope } from '@/api/protocol-files'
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

  return <Grid as="div" gap={4} columns={1} className="ex-protocolo-expediente--min-w-0">
    {groups.map((group) => <Grid as="section" gap={2} columns={1} key={group.documentId} className="ex-protocolo-expediente--min-w-0" aria-label={`Historial de ${group.title}`}>
      <h4 className="ex-protocolo-expediente__reset ex-protocolo-expediente--font-semibold">{group.title}</h4>
      <Grid as="ul" gap={2} columns={1} className="ex-protocolo-expediente__reset ex-protocolo-expediente--m-0 ex-protocolo-expediente--list-none ex-protocolo-expediente--p-0">
        {group.versions.map((entry) => <Stack as="li" gap={2} direction="row" key={entry.file.id} className="ex-protocolo-expediente--min-w-0 ex-protocolo-expediente--flex-wrap ex-protocolo-expediente--items-center ex-protocolo-expediente--bg-muted ex-protocolo-expediente--p-3 ex-protocolo-expediente--text-sm">
          <span className="ex-protocolo-expediente--font-mono ex-protocolo-expediente--text-xs">v{entry.version}</span>
          <Badge tone={entry.isCurrent ? 'ok' : 'none'} label={entry.label} />
          <time dateTime={entry.date} className="ex-protocolo-expediente--font-mono ex-protocolo-expediente--text-xs ex-protocolo-expediente--text-muted-foreground">{formatInstant(entry.date, 'date')}</time>
          {entry.uploadedByName && <span className="ex-protocolo-expediente--min-w-0 ex-protocolo-expediente--break-words ex-protocolo-expediente--text-xs ex-protocolo-expediente--text-muted-foreground">Subido por {entry.uploadedByName}</span>}
          <span className="ex-protocolo-expediente--min-w-0 ex-protocolo-expediente--flex-1" />
          <FilePreviewButton protocolId={protocolId} scope={scope} file={entry.file} variant="info" />
          <Button data-slot="button" type="button" tone="cta" className="ex-protocolo-expediente__action ex-protocolo-expediente--min-h-11" aria-label={`Descargar versión ${entry.version} de ${group.title}`} disabled={downloading !== null} onClick={() => void download(entry.file)}>
            <Icon name="sh-export" />{downloading === entry.file.id ? 'Descargando…' : 'Descargar'}
          </Button>
        </Stack>)}
      </Grid>
    </Grid>)}
  </Grid>
}
