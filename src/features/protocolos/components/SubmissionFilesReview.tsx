import { Badge, Button, Stack, type BadgeTone } from '@hrl/core-ui'
import { downloadProtocolFile, type ProtocolFilesScope } from '@/api/protocol-files'
import { useProtocolFileDownload } from '../hooks/useProtocolFileDownload'
import { FilePreviewButton, FileViewButton } from './FilePreviewButton'
import { replacedVersionLabel, submissionItemView, type SubmissionItemView } from './document-version-history'
import type { SubmissionFile } from '@/types/entities'

const STATUS_TONES: Record<SubmissionItemView['statusTone'], BadgeTone> = {
  pending: 'warn',
  success: 'ok',
  neutral: 'none',
  muted: 'none',
}

/** Revisión de los archivos de un intento: qué reemplaza o agrega y su estado, con vistas comparables. */
export function SubmissionFilesReview({ protocolId, scope, files }: {
  protocolId: string
  scope: ProtocolFilesScope
  files: readonly SubmissionFile[]
}) {
  const { download, downloading } = useProtocolFileDownload(protocolId, scope)
  if (files.length === 0) return null

  return <Stack gap={3} className="ex-protocolo-submission__files">
    {files.map((entry) => {
      const view = submissionItemView(entry)
      const replaces = view.canViewCurrent ? entry.replaces : null
      const replacedLabel = replaces ? replacedVersionLabel(entry) : null
      const hideDocumentLabel = entry.action === 'LEGACY' && view.documentLabel === 'DOCUMENTO'
      return <Stack gap={2} key={entry.id} className="ex-protocolo-submission__file">
        <Stack direction="row" wrap align="center" gap={2} className="ex-protocolo-submission__file-heading">
          <span className="ex-protocolo-submission__action-label">{view.actionLabel}</span>
          {!hideDocumentLabel && <span className="ex-protocolo-submission__document-label">{view.documentLabel}</span>}
          {view.versionText && <span className="ex-protocolo-submission__version">{view.versionText}</span>}
          <Badge tone={STATUS_TONES[view.statusTone]} label={view.statusLabel} />
        </Stack>
        <p className="ex-protocolo-submission__filename">{entry.file.originalName}</p>
        <Stack direction="row" wrap align="center" gap={2}>
          <FilePreviewButton protocolId={protocolId} scope={scope} file={entry.file} variant="info" />
          <Button type="button" tone="cta" icon="sh-export" className="ex-protocolo-review__action" aria-label={`Descargar ${entry.file.originalName}`} disabled={downloading !== null} onClick={() => void download(entry.file)}>
            {downloading === entry.file.id ? 'Descargando…' : 'Descargar'}
          </Button>
        </Stack>
        {replaces && <Stack gap={2} className="ex-protocolo-submission__replacement">
          <span className="ex-protocolo-submission__replacement-label">{replacedLabel}</span>
          <Stack direction="row" wrap align="center" gap={2}>
            <FileViewButton name={replaces.originalName} load={() => downloadProtocolFile(protocolId, replaces.id, scope)} variant="info" />
            <Button type="button" tone="cta" icon="sh-export" className="ex-protocolo-review__action" aria-label={`Descargar ${replacedLabel?.toLocaleLowerCase('es-PE')} de ${view.documentLabel}`} disabled={downloading !== null} onClick={() => void download(replaces)}>
              {downloading === replaces.id ? 'Descargando…' : 'Descargar'}
            </Button>
          </Stack>
        </Stack>}
      </Stack>
    })}
  </Stack>
}
