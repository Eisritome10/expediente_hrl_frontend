import { Alert, Button, Stack } from '@hrl/core-ui'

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
      <Alert tone="warning" title="Número de expediente registrado" action={
        <Stack direction="row" gap={2} wrap>
          <Button tone="ghost" onClick={onChangeNumber}>Cambiar número</Button>
          <Button tone="ghost" onClick={onViewProtocol}>Ver protocolo</Button>
          <Button tone="danger" onClick={onDiscard}>Descartar borrador</Button>
        </Stack>
      }>
        El N° de expediente {expedientNumber} ya está registrado. Alguien pudo registrarlo mientras completabas este borrador.
      </Alert>
    )
  }
  return null
}
