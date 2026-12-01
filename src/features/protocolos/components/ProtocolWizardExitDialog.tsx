import { FormDialog } from '@/components/shared/FormDialog'
import { FormAlert } from '@/components/shared/FormAlert'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'

interface ProtocolWizardExitDialogProps {
  hasFiles?: boolean
  externalChange: 'updated' | 'removed' | null
  error: string | null
  onSave: () => void
  onDiscard: () => void
  onClose: () => void
}

export function ProtocolWizardExitDialog({
  externalChange, error, onSave, onDiscard, onClose, hasFiles = false,
}: ProtocolWizardExitDialogProps) {
  return (
    <FormDialog title="Salir del registro" size="sm" onClose={onClose}
      footer={
        <div data-slot="protocol-exit-actions" className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-between">
          <Button data-form-dismiss type="button" variant="ghost" className="text-destructive hover:bg-danger-soft hover:text-danger-foreground dark:hover:bg-danger-soft" onClick={onDiscard}>Descartar y salir</Button>
          <Button data-form-dismiss type="button" autoFocus data-form-autofocus onClick={onSave}>Guardar borrador y salir</Button>
        </div>
      }>
      <div data-slot="protocol-exit-description" className="space-y-3">
        Guarda el borrador para continuarlo desde la vista Borradores, o descártalo.
        <p data-slot="protocol-exit-hint" className="bg-muted p-3 text-xs">
          Para seguir editando, cierra este mensaje con la X de la esquina o la tecla Esc.
        </p>
        {hasFiles && <p className="bg-warning-soft p-3 text-sm text-warning-foreground">
          Los archivos seleccionados se perderán al salir, incluso si guardas el borrador. Tendrás que seleccionarlos de nuevo.
        </p>}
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
