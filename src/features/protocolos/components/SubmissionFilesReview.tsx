import { Download } from 'lucide-react'
import { downloadProtocolFile, type ProtocolFilesScope } from '@/api/protocol-files'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useProtocolFileDownload } from '../hooks/useProtocolFileDownload'
import { FilePreviewButton, FileViewButton } from './FilePreviewButton'
import { replacedVersionLabel, submissionItemView, type SubmissionItemView } from './document-version-history'
import type { SubmissionFile } from '@/types/entities'

const TONE_CLASSES: Record<SubmissionItemView['statusTone'], string> = {
  pending: 'bg-warning-soft text-warning-foreground',
  success: 'bg-success-soft text-success-foreground',
  neutral: 'bg-muted text-muted-foreground',
  muted: 'bg-muted text-muted-foreground',
}

/** Revisión de los archivos de un intento: qué reemplaza o agrega y su estado, con vistas comparables. */
export function SubmissionFilesReview({ protocolId, scope, files }: {
  protocolId: string
  scope: ProtocolFilesScope
  files: readonly SubmissionFile[]
}) {
  const { download, downloading } = useProtocolFileDownload(protocolId, scope)
  if (files.length === 0) return null

  return <div className="grid min-w-0 gap-3">
    {files.map((entry) => {
      const view = submissionItemView(entry)
      const replaces = view.canViewCurrent ? entry.replaces : null
      const replacedLabel = replaces ? replacedVersionLabel(entry) : null
      const hideDocumentLabel = entry.action === 'LEGACY' && view.documentLabel === 'DOCUMENTO'
      return <div key={entry.id} className="grid min-w-0 gap-2 bg-muted p-3 text-sm">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="font-semibold">{view.actionLabel}</span>
          {!hideDocumentLabel && <span className="min-w-0 break-words">{view.documentLabel}</span>}
          {view.versionText && <span className="font-mono text-xs text-muted-foreground">{view.versionText}</span>}
          <Badge className={TONE_CLASSES[view.statusTone]}>{view.statusLabel}</Badge>
        </div>
        <p className="break-words font-medium">{entry.file.originalName}</p>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <FilePreviewButton protocolId={protocolId} scope={scope} file={entry.file} variant="info" />
          <Button type="button" variant="default" className="min-h-11" aria-label={`Descargar ${entry.file.originalName}`} disabled={downloading !== null} onClick={() => void download(entry.file)}>
            <Download aria-hidden="true" />{downloading === entry.file.id ? 'Descargando…' : 'Descargar'}
          </Button>
        </div>
        {replaces && <div className="grid min-w-0 gap-2 border-t border-border pt-2">
          <span className="text-xs font-semibold">{replacedLabel}</span>
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <FileViewButton name={replaces.originalName} load={() => downloadProtocolFile(protocolId, replaces.id, scope)} variant="info" />
            <Button type="button" variant="default" className="min-h-11" aria-label={`Descargar ${replacedLabel?.toLocaleLowerCase('es-PE')} de ${view.documentLabel}`} disabled={downloading !== null} onClick={() => void download(replaces)}>
              <Download aria-hidden="true" />{downloading === replaces.id ? 'Descargando…' : 'Descargar'}
            </Button>
          </div>
        </div>}
      </div>
    })}
  </div>
}
