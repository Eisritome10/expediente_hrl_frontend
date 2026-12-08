import { FormDialog } from '@/components/shared/FormDialog'
import { FormAlert } from '@/components/shared/FormAlert'
import { Button, Stack } from '@hrl/core-ui'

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
    <FormDialog title="Salir del registro" size="md" onClose={onClose}
      footer={
        <Stack data-slot="protocol-exit-actions" gap={2} className="ex-wizard-exit__actions">
          <Button data-slot="button" data-form-dismiss type="button" tone="danger" onClick={onDiscard}>Descartar y salir</Button>
          <Stack direction="row" wrap justify="end" gap={2} className="ex-wizard-exit__primary-group">
            <Button data-slot="button" data-form-dismiss type="button" tone="ghost" onClick={onClose}>Seguir editando</Button>
            <Button data-slot="button" data-form-dismiss type="button" autoFocus data-form-autofocus onClick={onSave}>Guardar borrador y salir</Button>
          </Stack>
        </Stack>
      }>
      <Stack gap={3} data-slot="protocol-exit-description" className="ex-wizard-exit__description">
        <p className="ex-wizard-description">
          Guarda el borrador para continuarlo desde la vista <strong>Borradores</strong>, o descártalo si ya no lo necesitas.
        </p>
        <p data-slot="protocol-exit-hint" className="ex-wizard-exit__hint">
          Los archivos subidos se conservan en el borrador hasta 30 días sin actividad.
        </p>
        {externalChange && (
          // hrl-nativo: Alert no reenvía role; conservar alert sin anidar regiones status.
          <Stack role="alert" data-slot="alert" gap={2} className="ex-wizard-notice">
            <strong data-slot="alert-title">El borrador cambió en otra pestaña</strong>
            <div data-slot="alert-description">
              {externalChange === 'removed'
                ? 'Otra pestaña eliminó el borrador.'
                : 'Otra pestaña actualizó el borrador.'}
              {' '}Guardar reemplazará ese cambio con esta versión. Descartar eliminará este borrador en ambas pestañas.
            </div>
          </Stack>
        )}
        {error && <FormAlert>{error}</FormAlert>}
      </Stack>
    </FormDialog>
  )
}
