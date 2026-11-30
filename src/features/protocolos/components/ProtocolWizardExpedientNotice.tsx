import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'

interface ProtocolWizardExpedientNoticeProps {
  expedientNumber: string
  registeredProtocolId: string | null
  onChangeNumber: () => void
  onViewProtocol: () => void
  onDiscard: () => void
}

export function ProtocolWizardExpedientNotice({
  expedientNumber, registeredProtocolId,
  onChangeNumber, onViewProtocol, onDiscard,
}: ProtocolWizardExpedientNoticeProps) {
  if (registeredProtocolId) {
    return (
      <Alert className="bg-warning-soft text-warning-foreground">
        <AlertTitle>Número de expediente registrado</AlertTitle>
        <AlertDescription className="text-inherit">
          <div data-slot="protocol-expedient-message">
            El N° de expediente <span data-slot="protocol-expedient-number" className="font-mono tabular-nums">{expedientNumber}</span> ya está registrado. Alguien pudo registrarlo mientras completabas este borrador.
          </div>
          <div data-slot="protocol-expedient-actions" className="flex flex-wrap gap-2">
            <Button type="button" variant="ghost" onClick={onChangeNumber}>Cambiar número</Button>
            <Button type="button" variant="ghost" onClick={onViewProtocol}>Ver protocolo</Button>
            <Button type="button" variant="destructive" onClick={onDiscard}>Descartar borrador</Button>
          </div>
        </AlertDescription>
      </Alert>
    )
  }
  return null
}
