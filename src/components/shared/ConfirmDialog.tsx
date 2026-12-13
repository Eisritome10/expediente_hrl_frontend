import { useRef, type ReactNode } from 'react'
import { Button, Dialog, Stack } from '@hrl/core-ui'
import { SharedDialogBody } from './SharedDialogBody'

export interface ConfirmDialogProps {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  description: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  cancelTone?: 'ghost' | 'danger'
  loading?: boolean
  tone?: 'danger' | 'brand'
  confirmDisabled?: boolean
}

export function ConfirmDialog({
  open, onClose, onConfirm, title, description, confirmLabel = 'Eliminar',
  cancelLabel = 'Cancelar', cancelTone = 'ghost', loading = false, tone = 'danger',
  confirmDisabled = false,
}: ConfirmDialogProps) {
  return open ? <OpenConfirmDialog onClose={onClose} onConfirm={onConfirm} title={title}
    description={description} confirmLabel={confirmLabel} cancelLabel={cancelLabel}
    cancelTone={cancelTone} loading={loading} tone={tone} confirmDisabled={confirmDisabled} /> : null
}

function OpenConfirmDialog({ onClose, onConfirm, title, description, confirmLabel,
  cancelLabel, cancelTone, loading, tone, confirmDisabled }: Omit<ConfirmDialogProps, 'open'>) {
  const cancelRef = useRef<HTMLButtonElement>(null)
  const hasDescription = description !== undefined && description !== null
  return (
    <div className="ex-form-dialog-host" onSubmit={(event) => event.stopPropagation()}>
      <Dialog title={title} onClose={onClose} closeButton={false} maxWidth="32rem" footer={
        <Stack direction="row" wrap justify="end" gap={2} className="ex-dialog-actions">
          <Button ref={cancelRef} tone={cancelTone === 'danger' ? 'danger' : 'ghost'} onClick={onClose}>{cancelLabel}</Button>
          <Button tone={tone === 'danger' ? 'danger' : 'cta'} loading={loading} loadingText={confirmLabel} onClick={onConfirm} disabled={confirmDisabled}>{confirmLabel}</Button>
        </Stack>
      }>
        <SharedDialogBody alert onClose={onClose} initialFocus={cancelRef} describedBy={hasDescription ? undefined : null}>
          {description}
        </SharedDialogBody>
      </Dialog>
    </div>
  )
}
