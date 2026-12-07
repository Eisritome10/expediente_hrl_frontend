import { FormDialog } from '@/components/shared/FormDialog'
import { FormAlert } from '@/components/shared/FormAlert'
import { Button, Stack } from '@hrl/core-ui'

interface ReviewWizardExitDialogProps {
  editing?: boolean
  saving: boolean
  error: string | null
  onSave: () => void
  onDiscard: () => void
  onClose: () => void
}

export function ReviewWizardExitDialog({
  editing = false, saving, error, onSave, onDiscard, onClose,
}: ReviewWizardExitDialogProps) {
  return (
    <FormDialog title={editing ? 'Salir de la edición' : 'Salir de la observación'} size="sm" dismissible={!saving}
      onClose={() => { if (!saving) onClose() }}
      footer={
        <Stack gap={2} data-slot="review-exit-actions" className="ex-review-exit__actions">
          <Button data-form-dismiss type="button" tone="plain" disabled={saving} className="ex-review-exit__discard" onClick={onDiscard}>Descartar y salir</Button>
          <Button data-form-dismiss type="button" tone="ghost" disabled={saving} className="ex-review-action" onClick={onClose}>Cancelar</Button>
          {!editing && <Button data-form-dismiss type="button" autoFocus data-form-autofocus loading={saving} loadingText="Guardar borrador y salir" className="ex-review-action" onClick={onSave}>Guardar borrador y salir</Button>}
        </Stack>
      }>
      <Stack gap={3} data-slot="review-exit-description" className="ex-review-exit__description">
        {editing ? <p>Hay cambios sin guardar. Si sales, se descartarán.</p> : <><p>Guarda el borrador para continuar la observación más tarde, o descártalo.</p>
        <p className="ex-review-exit__retention">
          El borrador y su informe se conservan hasta 30 días sin actividad.
        </p>
        </>}
        {error && <FormAlert>{error}</FormAlert>}
      </Stack>
    </FormDialog>
  )
}
