import { FormDialog } from '@/components/shared/FormDialog'
import { FormAlert } from '@/components/shared/FormAlert'
import { Button, Stack } from '@hrl/core-ui'

interface CorrectionWizardExitDialogProps {
  saving: boolean
  error: string | null
  onSave: () => void
  onDiscard: () => void
  onClose: () => void
}

export function CorrectionWizardExitDialog({
  saving, error, onSave, onDiscard, onClose,
}: CorrectionWizardExitDialogProps) {
  return (
    <FormDialog title="Salir de la subsanación" size="sm" dismissible={!saving}
      onClose={() => { if (!saving) onClose() }}
      footer={
        <Stack gap={2} data-slot="correction-exit-actions" className="ex-correction-exit__actions">
          <Button data-slot="button" data-form-dismiss type="button" tone="plain" disabled={saving} className="ex-correction-remove" onClick={onDiscard}>Descartar y salir</Button>
          <Button data-slot="button" data-form-dismiss type="button" autoFocus data-form-autofocus loading={saving} loadingText="Guardar borrador y salir" className="ex-correction-action" onClick={onSave}>Guardar borrador y salir</Button>
        </Stack>
      }>
      <Stack gap={3} data-slot="correction-exit-description" className="ex-correction-exit__description">
        Guarda el borrador para continuar la subsanación más tarde, o descártalo.
        <p data-slot="correction-exit-hint" className="ex-correction-exit__hint">
          Para seguir editando, cierra este mensaje con la X de la esquina o la tecla Esc.
        </p>
        <p className="ex-correction-exit__hint">
          El borrador y sus archivos se conservan hasta 30 días sin actividad.
        </p>
        {error && <FormAlert>{error}</FormAlert>}
      </Stack>
    </FormDialog>
  )
}
