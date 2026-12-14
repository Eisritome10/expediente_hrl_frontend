import { useId, useState } from 'react'
import { Button } from '@hrl/core-ui'
import { FormAlert } from '@/components/shared/FormAlert'
import { FormDialog } from '@/components/shared/FormDialog'
import { DocumentTypeField } from './DocumentTypeField'
import { SingleFileSlot } from './SingleFileSlot'
import { UploadLoadingBanner } from './UploadLoadingBanner'
import { hasDocumentType } from './document-type-field'
import { describeAcceptedTypes } from './protocol-file-rules'
import { documentNameUpperCase } from './document-name'
import { PROTOCOL_FILE_DOCUMENT_TYPE_REQUIRED_MESSAGE, isDocumentTypeRequiredError } from './protocol-error-messages'
import { useUploadDocumentVersion } from '@/features/protocolos/hooks/useProtocolFiles'
import type { ProtocolFile } from '@/types/entities'

/** Registra una nueva versión de un archivo vigente del protocolo o de un adjunto. */
export function ProtocolFileVersionDialog({ protocolId, file, onClose, onUploaded }: {
  protocolId: string
  file: ProtocolFile
  onClose: () => void
  onUploaded?: (next: ProtocolFile) => void
}) {
  const mutation = useUploadDocumentVersion(protocolId)
  const [upload, setUpload] = useState<File | null>(null)
  const [documentType, setDocumentType] = useState<string | null>(null)
  const typeId = useId()
  const slot = 'attachment'
  const title = documentNameUpperCase(file.documentName ?? file.originalName)
  const needsType = file.kind === 'ATTACHMENT' && !hasDocumentType(file.documentType)
  const canConfirm = upload !== null && !mutation.isPending && (!needsType || hasDocumentType(documentType))

  async function handleConfirm() {
    if (!canConfirm || !upload) return
    try {
      const next = await mutation.mutateAsync({ target: file, upload, documentType: needsType ? documentType : undefined })
      onUploaded?.(next)
      onClose()
    } catch {
      // La mutación ya notifica el error y el diálogo permanece abierto.
    }
  }

  const footer = (
    <>
      <Button data-slot="button" type="button" tone="ghost" className="ex-protocolo-file-dialog__button" disabled={mutation.isPending} onClick={onClose}>Cancelar</Button>
      <Button data-slot="button" type="button" tone="cta" icon="sh-upload" className="ex-protocolo-file-dialog__button" disabled={!canConfirm} loading={mutation.isPending} loadingText="Subiendo nueva versión" onClick={() => void handleConfirm()}>Subir nueva versión</Button>
    </>
  )

  return (
    <FormDialog size="md" title="Actualizar versión" dismissible={!mutation.isPending} onClose={onClose} footer={footer}
      description={`Sube un archivo nuevo para «${title}». Se registrará como v${file.version + 1} y la versión actual (v${file.version}) quedará como versión anterior.`}>
      <SingleFileSlot
        slot={slot}
        label={`Nueva versión de ${title}`}
        prompt="Arrastra el archivo aquí o haz clic para seleccionarlo"
        description={`1 archivo · ${describeAcceptedTypes(slot)}, hasta 20 MB.`}
        value={upload ? { kind: 'local', file: upload } : null}
        uploading={mutation.isPending}
        disabled={mutation.isPending}
        onFiles={([next]) => {
          if (next) setUpload(next)
        }}
        onRemove={() => setUpload(null)}
        removeText="Quitar"
      />
      {needsType && (
        <DocumentTypeField
          id={`${typeId}-document-type`}
          label="Tipo de documento"
          value={documentType}
          onChange={setDocumentType}
          disabled={mutation.isPending}
          required
        />
      )}
      {mutation.isPending && <UploadLoadingBanner compact label="Subiendo nueva versión…" />}
      {mutation.isError && isDocumentTypeRequiredError(mutation.error) && <FormAlert>{PROTOCOL_FILE_DOCUMENT_TYPE_REQUIRED_MESSAGE}</FormAlert>}
    </FormDialog>
  )
}
