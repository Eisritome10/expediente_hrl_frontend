import { Badge, Button, Icon, Stack, type BadgeTone } from '@hrl/core-ui'
import { downloadProtocolFile, type ProtocolFilesScope } from '@/api/protocol-files'
import { FileVisual } from '@/components/shared/FileVisual'
import { formatInstant } from '@/lib/date-format'
import { useProtocolFileDownload } from '../hooks/useProtocolFileDownload'
import { FilePreviewButton, FileViewButton } from './FilePreviewButton'
import { formatFileSize } from './protocol-file-rules'
import { submissionItemView, type SubmissionItemView } from './document-version-history'
import type { ProtocolFile, SubmissionFile } from '@/types/entities'

const STATUS_TONES: Record<SubmissionItemView['statusTone'], BadgeTone> = {
  pending: 'warn',
  success: 'ok',
  neutral: 'none',
  muted: 'none',
}

function oldSlotHeading(entry: Pick<SubmissionFile, 'state' | 'replaces'>): string {
  const version = entry.replaces?.version ?? 1
  if (entry.state === 'PROMOTED') return `Anterior · Versión reemplazada (v${version})`
  return `Archivo actual a reemplazar (v${version})`
}

function newSlotHeading(entry: Pick<SubmissionFile, 'action' | 'state' | 'toVersion' | 'replaces'>): string {
  const nextVersion = entry.toVersion ?? (entry.action === 'REPLACE' && entry.replaces?.version ? entry.replaces.version + 1 : null)
  const versionSuffix = nextVersion ? ` (v${nextVersion})` : ''
  if (entry.action === 'REPLACE') {
    if (entry.state === 'PROMOTED') return `Nuevo · Versión vigente${versionSuffix}`
    if (entry.state === 'NOT_APPLIED') return `Nuevo propuesto · No aplicado${versionSuffix}`
    return `Nuevo archivo que lo reemplazará${versionSuffix}`
  }
  if (entry.action === 'ADD') {
    if (entry.state === 'PROMOTED') return `Nuevo documento incorporado${versionSuffix}`
    if (entry.state === 'NOT_APPLIED') return `Documento nuevo · No aplicado${versionSuffix}`
    return `Nuevo documento que se incorporará${versionSuffix}`
  }
  return 'Archivo enviado'
}

/** Revisión de los archivos de un intento: qué reemplaza o agrega y su estado, con comparación explícita. */
export function SubmissionFilesReview({ protocolId, scope, files }: {
  protocolId: string
  scope: ProtocolFilesScope
  files: readonly SubmissionFile[]
}) {
  const { download, downloading } = useProtocolFileDownload(protocolId, scope)
  if (files.length === 0) return null

  function renderFileSlot({
    label,
    tone,
    file,
    downloadLabel,
    viewNode,
  }: {
    label: string
    tone: 'old' | 'new'
    file: ProtocolFile
    downloadLabel: string
    viewNode: React.ReactNode
  }) {
    return (
      <Stack
        gap={2}
        className={`ex-protocolo-submission__slot ex-protocolo-submission__slot--${tone} ex-protocolo-submission__slot--file`}
      >
        <span className={`ex-protocolo-submission__slot-label ex-protocolo-submission__slot-label--${tone}`}>
          {label}
        </span>
        <div className="ex-protocolo-files__file">
          <div className="ex-protocolo-files__file-head">
            <FileVisual name={file.originalName} />
            <Stack gap={1} className="ex-protocolo-files__body">
              <p className="ex-protocolo-files__name">{file.originalName}</p>
              <p className="ex-protocolo-files__meta">{formatFileSize(file.sizeBytes)} · {formatInstant(file.createdAt, 'date')}</p>
            </Stack>
          </div>
          <div className="ex-protocolo-files__file-toolbar">
            <Stack direction="row" wrap align="center" gap={2} className="ex-protocolo-files__actions">
              {viewNode}
              <Button data-slot="button" type="button" tone="ghost" size="sm" className="ex-protocolo-files__action"
                aria-label={downloadLabel} title={downloadLabel} disabled={downloading !== null}
                onClick={() => void download(file)}>
                <Icon name="sh-export" />Descargar
              </Button>
            </Stack>
          </div>
        </div>
      </Stack>
    )
  }

  return <Stack gap={3} className="ex-protocolo-submission__files">
    {files.map((entry) => {
      const view = submissionItemView(entry)
      const replaces = view.canViewCurrent ? entry.replaces : null
      const hideDocumentLabel = entry.action === 'LEGACY' && view.documentLabel === 'DOCUMENTO'
      const actionBadgeTone: BadgeTone = entry.action === 'REPLACE' ? 'info' : entry.action === 'ADD' ? 'ok' : 'none'
      const fromVersion = entry.fromVersion ?? entry.replaces?.version ?? null
      const toVersion = entry.toVersion ?? (fromVersion ? fromVersion + 1 : null)
      const versionChangeLabel = entry.action === 'REPLACE'
        ? (fromVersion && toVersion ? `v${fromVersion} → v${toVersion}` : view.versionText)
        : view.versionText

      return <Stack gap={3} key={entry.id} className="ex-protocolo-submission__file">
        <Stack direction="row" wrap align="center" justify="between" gap={2}>
          <Stack direction="row" wrap align="center" gap={2} className="ex-protocolo-submission__file-heading">
            <Badge tone={actionBadgeTone} label={view.actionLabel} />
            {!hideDocumentLabel && <span className="ex-protocolo-submission__document-label">{view.documentLabel}</span>}
            {versionChangeLabel && <span className="ex-protocolo-submission__version">{versionChangeLabel}</span>}
          </Stack>
          <Badge tone={STATUS_TONES[view.statusTone]} label={view.statusLabel} />
        </Stack>
        <div className={replaces ? 'ex-protocolo-submission__compare' : 'ex-protocolo-submission__single'}>
          {replaces && renderFileSlot({
            label: oldSlotHeading(entry),
            tone: 'old',
            file: replaces,
            downloadLabel: `Descargar archivo actual ${replaces.originalName}`,
            viewNode: (
              <FileViewButton
                name={replaces.originalName}
                load={() => downloadProtocolFile(protocolId, replaces.id, scope)}
                variant="outline"
                ariaLabel={`Ver ${replaces.originalName}`}
              />
            ),
          })}
          {renderFileSlot({
            label: newSlotHeading(entry),
            tone: 'new',
            file: entry.file,
            downloadLabel: `Descargar ${entry.file.originalName}`,
            viewNode: (
              <FilePreviewButton protocolId={protocolId} scope={scope} file={entry.file} variant="outline" ariaLabel={`Ver ${entry.file.originalName}`} />
            ),
          })}
        </div>
      </Stack>
    })}
  </Stack>
}
