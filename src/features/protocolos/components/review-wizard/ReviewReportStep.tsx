import { useState } from 'react'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { SingleFileSlot } from '@/features/protocolos/components/SingleFileSlot'
import { validateProtocolFile } from '@/features/protocolos/components/protocol-file-rules'
import type { ReviewDraftReport } from '@/types/entities'

interface ReviewReportStepProps {
  report: ReviewDraftReport | null
  uploading: boolean
  error: string | null
  onUpload: (file: File) => void
  onRemove: () => void
  load: () => Promise<Blob>
}

export function ReviewReportStep({ report, uploading, error, onUpload, onRemove, load }: ReviewReportStepProps) {
  const [validationError, setValidationError] = useState<string | null>(null)
  const [confirmRemove, setConfirmRemove] = useState(false)

  return <section aria-label="Informe" className="grid min-w-0 gap-4" aria-busy={uploading}>
    <h3 className="m-0 font-semibold">Informe de observación (opcional)</h3>
    <SingleFileSlot slot="attachment" label="Informe de observación (opcional)"
      value={report ? { kind: 'remote', name: report.originalName, sizeBytes: report.sizeBytes, load } : null}
      uploading={uploading} error={validationError || error}
      description="JPG, PNG, WebP, PDF, DOCX o TXT, hasta 20 MB."
      onRemove={() => setConfirmRemove(true)}
      onFiles={(files) => {
        const file = files[0]
        if (!file || uploading || report) return
        const message = validateProtocolFile(file, 'attachment')
        setValidationError(message)
        if (!message) onUpload(file)
      }} />
    <div aria-live="polite" aria-atomic="true" className="grid gap-2 text-sm">
      <p className="m-0 text-muted-foreground">
        {report ? 'Informe guardado en el borrador. Quítalo para seleccionar otro.' : 'Puedes continuar sin adjuntar un informe.'}
      </p>
    </div>
    {report && <ConfirmDialog open={confirmRemove} onClose={() => setConfirmRemove(false)}
      title="Quitar informe" confirmLabel="Quitar"
      description={`Se quitará «${report.originalName}» del borrador de observación.`}
      onConfirm={() => {
        if (uploading) return
        setConfirmRemove(false)
        setValidationError(null)
        onRemove()
      }} />}
  </section>
}
