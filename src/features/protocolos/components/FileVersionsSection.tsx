import type { ProtocolFilesScope } from '@/api/protocol-files'
import { useProtocolFileDownload } from '@/features/protocolos/hooks/useProtocolFileDownload'
import { DocumentVersionList } from './DocumentVersionList'
import type { DocumentVersionGroup } from './document-version-history'

/** Sección con las versiones anteriores del documento del archivo. */
export function FileVersionsSection({ protocolId, scope, group }: {
  protocolId: string
  scope: ProtocolFilesScope
  group: DocumentVersionGroup
}) {
  const { download, downloading } = useProtocolFileDownload(protocolId, scope)
  return (
    <section className="ex-protocolo-file-dialog__versions" aria-label={`Versiones de ${group.title}`}>
      <DocumentVersionList protocolId={protocolId} scope={scope} group={group} download={download} downloading={downloading} versionedViewLabels />
    </section>
  )
}
