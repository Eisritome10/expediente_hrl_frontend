import { Alert, Button, Dialog, Stack } from '@hrl/core-ui'
import { SharedDialogBody } from '@/components/shared/ConfirmDialog'
import { FormAlert } from '@/components/shared/FormAlert'

interface ProtocolWizardExitDialogProps {
  externalChange: 'updated' | 'removed' | null
  error: string | null
  onSave: () => void
  onDiscard: () => void
  onClose: () => void
}

export function ProtocolWizardExitDialog({
  externalChange, error, onSave, onDiscard, onClose,
}: ProtocolWizardExitDialogProps) {
  return (
    <Dialog title="Salir del registro" onClose={onClose} closeButton={false}
      maxWidth="calc(var(--space-6) * 18)"
      footer={
        <Stack direction="row" wrap justify="end" gap={2}>
          <Button tone="ghost" autoFocus onClick={onClose}>Seguir editando</Button>
          <Button tone="danger" onClick={onDiscard}>Descartar y salir</Button>
          <Button onClick={onSave}>Guardar borrador y salir</Button>
        </Stack>
      }>
      <SharedDialogBody onClose={onClose}>
        <Stack gap={3}>
          Puedes guardar este borrador para continuar desde la vista Borradores o descartarlo y salir.
          {externalChange && (
            <Alert tone="warning" title="El borrador cambió en otra pestaña">
              {externalChange === 'removed'
                ? 'Otra pestaña eliminó el borrador.'
                : 'Otra pestaña actualizó el borrador.'}
              {' '}Guardar reemplazará ese cambio con esta versión. Descartar eliminará este borrador en ambas pestañas.
            </Alert>
          )}
          {error && <FormAlert>{error}</FormAlert>}
        </Stack>
      </SharedDialogBody>
    </Dialog>
  )
}
