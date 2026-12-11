import { Grid, Stack } from '@hrl/core-ui'
import { AppliedFieldChangesList } from './SubmissionAppliedChanges'
import { protocolChangeEmptyText, type ProtocolChangeEntry } from './protocol-change-history'

/** Detalle de una edición o corrección: comentario, documentos y valores anteriores tachados. */
export function ProtocolChangeEntryDetail({ entry }: { entry: ProtocolChangeEntry }) {
  const emptyText = protocolChangeEmptyText(entry)
  return <Grid columns={1} gap={2} className="ex-protocolo-status__min">
    {entry.comment && <p className="ex-protocolo-timeline__comment">{entry.comment}</p>}
    {entry.files.length > 0 && (
      <Stack as="ul" gap={2} className="ex-protocolo-submission__change-list">
        {entry.files.map((file, fileIndex) => (
          <Stack as="li" gap={1} key={`change-file-${fileIndex}`} className="ex-protocolo-submission__change">
            <p className="ex-protocolo-submission__change-label">
              {file.action === 'REPLACE' ? `Documento actualizado: ${file.documentName}` : `Documento incorporado: ${file.documentName}`}
            </p>
            <p className="ex-protocolo-submission__next">
              {file.fileName}
              {file.action === 'REPLACE'
                ? ` (v${file.fromVersion ?? 1} → v${file.toVersion})`
                : ` (v${file.toVersion})`}
            </p>
          </Stack>
        ))}
      </Stack>
    )}
    <AppliedFieldChangesList fields={entry.fields} />
    {emptyText && <p className="ex-protocolo-timeline__comment ex-protocolo-status__muted">{emptyText}</p>}
  </Grid>
}
