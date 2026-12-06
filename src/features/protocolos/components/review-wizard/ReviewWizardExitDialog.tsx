import { FormDialog } from '@/components/shared/FormDialog'
import { FormAlert } from '@/components/shared/FormAlert'
import { Button } from '@/components/ui/button'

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
        <div data-slot="review-exit-actions" className="flex w-full flex-col-reverse gap-2">
          <Button data-form-dismiss type="button" variant="ghost" disabled={saving} className="min-h-11 text-destructive hover:bg-danger-soft hover:text-danger-foreground dark:hover:bg-danger-soft" onClick={onDiscard}>Descartar y salir</Button>
          <Button data-form-dismiss type="button" variant="outline" disabled={saving} className="min-h-11" onClick={onClose}>Cancelar</Button>
          {!editing && <Button data-form-dismiss type="button" autoFocus data-form-autofocus loading={saving} className="min-h-11" onClick={onSave}>Guardar borrador y salir</Button>}
        </div>
      }>
      <div data-slot="review-exit-description" className="space-y-3">
        {editing ? <p>Hay cambios sin guardar. Si sales, se descartarán.</p> : <><p>Guarda el borrador para continuar la observación más tarde, o descártalo.</p>
        <p className="bg-muted p-3 text-xs">
          El borrador y su informe se conservan hasta 30 días sin actividad.
        </p>
        </>}
        {error && <FormAlert>{error}</FormAlert>}
      </div>
    </FormDialog>
  )
}
