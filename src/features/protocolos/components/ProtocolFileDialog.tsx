import { useCallback } from 'react'
import { downloadProtocolFile } from '@/api/protocol-files'
import { FileViewerDialog } from './FileViewerDialog'
import type { ProtocolFilesScope } from '@/api/protocol-files'
import { FileDetailsDialog } from './FileDetailsDialog'
import { FilePreviewButton } from './FilePreviewButton'
import { canManageProtocolFiles, deleteLabelFor } from './protocol-file-rules'
import { useProtocolFileDownload } from '@/features/protocolos/hooks/useProtocolFileDownload'
import { useDeleteProtocolFile, useRenameProtocolFile } from '@/features/protocolos/hooks/useProtocolFiles'
import { useAuth } from '@/hooks/useAuth'
import type { ProtocolFile, ProtocolStatus } from '@/types/entities'

/** Conecta los datos y mutaciones del archivo con el modal presentacional. */
export function ProtocolFileDialog({ protocolId, scope, file, status, onClose }: {
  protocolId: string
  scope: ProtocolFilesScope
  file: ProtocolFile
  status: ProtocolStatus
  onClose: () => void
}) {
  const load = useCallback(() => downloadProtocolFile(protocolId, file.id, scope), [protocolId, file.id, scope])
  const { user } = useAuth()
  const renameMutation = useRenameProtocolFile(protocolId)
  const deleteMutation = useDeleteProtocolFile(protocolId)
  const { download, downloading } = useProtocolFileDownload(protocolId, scope)
  const editable = canManageProtocolFiles(user, status)
    && scope === 'staff'
    && file.current
    && (file.kind === 'PROTOCOL' || file.kind === 'ATTACHMENT')
  const deleteLabel = deleteLabelFor(file.removal)
  const uploadedByName = file.uploadedBy?.fullName ?? null

  if (file.kind === 'REVIEW_REPORT') return <FileViewerDialog name={file.originalName} title="Informe del comité" file={file} showUploadedBy={scope === 'staff'} load={load} onClose={onClose} />

  return (
    <FileDetailsDialog
      file={file}
      editable={editable}
      saving={renameMutation.isPending}
      deleting={deleteMutation.isPending}
      downloading={downloading === file.id}
      deleteLabel={deleteLabel}
      uploadedByName={uploadedByName}
      onClose={onClose}
      onRename={(body) => renameMutation.mutateAsync({ fileId: file.id, name: body.name, documentType: body.documentType })}
      onDelete={() => deleteMutation.mutateAsync(file.id)}
      onDownload={() => void download(file)}
      viewer={<FilePreviewButton protocolId={protocolId} scope={scope} file={file} variant="info" />}
    />
  )
}
