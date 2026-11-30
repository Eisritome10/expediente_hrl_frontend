import { FormDialog } from '@/components/shared/FormDialog'
import { FormAlert } from '@/components/shared/FormAlert'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'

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
    <FormDialog title="Salir del registro" size="sm" onClose={onClose}
      footer={
        <div data-slot="protocol-exit-actions" className="flex flex-wrap justify-end gap-2">
          <Button data-form-dismiss type="button" variant="ghost" autoFocus data-form-autofocus onClick={onClose}>Seguir editando</Button>
          <Button data-form-dismiss type="button" variant="destructive" onClick={onDiscard}>Descartar y salir</Button>
          <Button data-form-dismiss type="button" onClick={onSave}>Guardar borrador y salir</Button>
        </div>
      }>
      <div data-slot="protocol-exit-description" className="space-y-3">
        Puedes guardar este borrador para continuar desde la vista Borradores o descartarlo y salir.
        {externalChange && (
          <Alert className="bg-warning-soft text-warning-foreground">
            <AlertTitle>El borrador cambió en otra pestaña</AlertTitle>
            <AlertDescription className="text-inherit">
              {externalChange === 'removed'
                ? 'Otra pestaña eliminó el borrador.'
                : 'Otra pestaña actualizó el borrador.'}
              {' '}Guardar reemplazará ese cambio con esta versión. Descartar eliminará este borrador en ambas pestañas.
            </AlertDescription>
          </Alert>
        )}
        {error && <FormAlert>{error}</FormAlert>}
      </div>
    </FormDialog>
  )
}
