import { FormDialog } from '@/components/shared/FormDialog'
import { FormAlert } from '@/components/shared/FormAlert'
import { Button } from '@/components/ui/button'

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
        <div data-slot="correction-exit-actions" className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-between">
          <Button data-form-dismiss type="button" variant="ghost" disabled={saving} className="min-h-11 text-destructive hover:bg-danger-soft hover:text-danger-foreground dark:hover:bg-danger-soft" onClick={onDiscard}>Descartar y salir</Button>
          <Button data-form-dismiss type="button" autoFocus data-form-autofocus loading={saving} className="min-h-11" onClick={onSave}>Guardar borrador y salir</Button>
        </div>
      }>
      <div data-slot="correction-exit-description" className="space-y-3">
        Guarda el borrador para continuar la subsanación más tarde, o descártalo.
        <p data-slot="correction-exit-hint" className="bg-muted p-3 text-xs">
          Para seguir editando, cierra este mensaje con la X de la esquina o la tecla Esc.
        </p>
        <p className="bg-muted p-3 text-xs">
          El borrador y sus archivos se conservan hasta 30 días sin actividad.
        </p>
        {error && <FormAlert>{error}</FormAlert>}
      </div>
    </FormDialog>
  )
}
