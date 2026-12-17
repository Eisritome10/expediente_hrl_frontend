import { useEffect, useState } from 'react'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import {
  REPEATED_CONFIRM_DELAY_SECONDS,
  repeatedDocumentMessage,
  type RepeatedDocumentSource,
} from './document-repeat'

export interface RepeatedDocumentDialogProps {
  label: string
  source: RepeatedDocumentSource
  onCancel: () => void
  onConfirm: () => void
}

/** Confirma que se quiere volver a añadir un documento con nombre o tipo ya presente. */
export function RepeatedDocumentDialog({ label, source, onCancel, onConfirm }: RepeatedDocumentDialogProps) {
  const [remaining, setRemaining] = useState(REPEATED_CONFIRM_DELAY_SECONDS)

  useEffect(() => {
    if (remaining <= 0) return
    const timer = window.setTimeout(() => setRemaining((value) => Math.max(0, value - 1)), 1000)
    return () => window.clearTimeout(timer)
  }, [remaining])

  const confirmLabel = remaining > 0 ? `Añadir de nuevo (${remaining})` : 'Añadir de nuevo'
  const handleConfirm = () => {
    if (remaining > 0) return
    onConfirm()
  }

  return (
    <ConfirmDialog
      open={true}
      onClose={onCancel}
      onConfirm={handleConfirm}
      title="Documento repetido"
      description={repeatedDocumentMessage(label, source)}
      confirmLabel={confirmLabel}
      cancelLabel="Cancelar"
      tone="brand"
      confirmDisabled={remaining > 0}
    />
  )
}
