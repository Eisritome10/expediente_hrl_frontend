import { useCallback, useState } from 'react'
import { downloadProtocolFile } from '@/api/protocol-files'
import { FileViewerDialog } from './FileViewerDialog'
import type { ProtocolFilesScope } from '@/api/protocol-files'
import { FileDetailsDialog } from './FileDetailsDialog'
import { FilePreviewButton } from './FilePreviewButton'
import { FileVersionsSection } from './FileVersionsSection'
import { ProtocolFileVersionDialog } from './ProtocolFileVersionDialog'
import { canManageProtocolFiles, deleteLabelFor } from './protocol-file-rules'
import { versionGroupForFile } from './document-version-history'
import { useProtocolFileDownload } from '@/features/protocolos/hooks/useProtocolFileDownload'
import { useDeleteProtocolFile, useProtocolFiles, useRenameProtocolFile } from '@/features/protocolos/hooks/useProtocolFiles'
import { useAuth } from '@/hooks/useAuth'
import type { ProtocolFile, ProtocolStatus } from '@/types/entities'

/** Conecta los datos y mutaciones del archivo con el modal presentacional. */
export function ProtocolFileDialog({ protocolId, scope, file, status, canUploadVersion = false, onClose }: {
  protocolId: string
  scope: ProtocolFilesScope
  file: ProtocolFile
  status: ProtocolStatus
  canUploadVersion?: boolean
  onClose: () => void
}) {
  const { user } = useAuth()
  const renameMutation = useRenameProtocolFile(protocolId)
  const deleteMutation = useDeleteProtocolFile(protocolId)
  const { download, downloading } = useProtocolFileDownload(protocolId, scope)
  const { data: files } = useProtocolFiles(protocolId, scope)
  // El archivo mostrado sigue a la versión nueva aunque la caché aún no la tenga.
  const [shownId, setShownId] = useState(file.id)
  const [savedFile, setSavedFile] = useState<ProtocolFile | null>(null)
  const [updating, setUpdating] = useState(false)
  const shown = files?.find((entry) => entry.id === shownId) ?? (shownId === file.id ? file : savedFile ?? file)
  const load = useCallback(() => downloadProtocolFile(protocolId, shown.id, scope), [protocolId, shown.id, scope])
  const versionGroup = versionGroupForFile(files ?? [], shown, scope)
  const editable = canManageProtocolFiles(user, status)
    && scope === 'staff'
    && shown.current
    && (shown.kind === 'PROTOCOL' || shown.kind === 'ATTACHMENT')
  const canUpdateVersion = canUploadVersion
    && scope === 'staff'
    && status !== 'FINALIZED'
    && shown.current
    && shown.replacedAt == null
    && (shown.kind === 'PROTOCOL' || shown.kind === 'ATTACHMENT')
  const deleteLabel = deleteLabelFor(shown.removal)
  const uploadedByName = shown.uploadedBy?.fullName ?? null

  if (shown.kind === 'REVIEW_REPORT') return <FileViewerDialog name={shown.originalName} title="Informe del comité" file={shown} showUploadedBy={scope === 'staff'} load={load} onClose={onClose} />

  return (
    <>
      <FileDetailsDialog
        key={shown.id}
        file={shown}
        editable={editable}
        saving={renameMutation.isPending}
        deleting={deleteMutation.isPending}
        downloading={downloading === shown.id}
        deleteLabel={deleteLabel}
        uploadedByName={uploadedByName}
        onUpdateVersion={canUpdateVersion ? () => setUpdating(true) : undefined}
        onClose={onClose}
        onRename={(body) => renameMutation.mutateAsync({ fileId: shown.id, name: body.name, documentType: body.documentType })}
        onDelete={() => deleteMutation.mutateAsync(shown.id)}
        onDownload={() => void download(shown)}
        viewer={<FilePreviewButton protocolId={protocolId} scope={scope} file={shown} variant="info" iconOnly />}
        versions={versionGroup ? <FileVersionsSection protocolId={protocolId} scope={scope} group={versionGroup} /> : null}
        versionCount={versionGroup?.versions.length}
      />
      {updating && (
        <ProtocolFileVersionDialog
          protocolId={protocolId}
          file={shown}
          onClose={() => setUpdating(false)}
          onUploaded={(next) => {
            setSavedFile(next)
            setShownId(next.id)
          }}
        />
      )}
    </>
  )
}
