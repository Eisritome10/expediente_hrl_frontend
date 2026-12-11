import { useState } from 'react'
import { Button } from '@hrl/core-ui'
import { FormDialog } from '@/components/shared/FormDialog'
import { SingleFileSlot } from './SingleFileSlot'
import { UploadLoadingBanner } from './UploadLoadingBanner'
import { describeAcceptedTypes } from './protocol-file-rules'
import { documentNameUpperCase } from './document-name'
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
  const slot = file.kind === 'PROTOCOL' ? 'protocol' : 'attachment'
  const title = file.kind === 'PROTOCOL' ? 'Protocolo' : documentNameUpperCase(file.documentName ?? file.originalName)

  async function handleConfirm() {
    if (!upload || mutation.isPending) return
    try {
      const next = await mutation.mutateAsync({ target: file, upload })
      onUploaded?.(next)
      onClose()
    } catch {
      // La mutación ya notifica el error y el diálogo permanece abierto.
    }
  }

  const footer = (
    <>
      <Button data-slot="button" type="button" tone="ghost" className="ex-protocolo-file-dialog__button" disabled={mutation.isPending} onClick={onClose}>Cancelar</Button>
      <Button data-slot="button" type="button" tone="cta" icon="sh-upload" className="ex-protocolo-file-dialog__button" disabled={!upload || mutation.isPending} loading={mutation.isPending} loadingText="Subiendo nueva versión" onClick={() => void handleConfirm()}>Subir nueva versión</Button>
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
      {mutation.isPending && <UploadLoadingBanner compact label="Subiendo nueva versión…" />}
    </FormDialog>
  )
}
