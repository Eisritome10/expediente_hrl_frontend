import { Button, Stack } from '@hrl/core-ui'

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
      // hrl-nativo: Alert no reenvía role; conservar alert sin anidar regiones status.
      <Stack role="alert" data-slot="alert" gap={2} className="ex-wizard-notice">
        <strong data-slot="alert-title">Número de expediente registrado</strong>
        <div data-slot="alert-description">
          <div data-slot="protocol-expedient-message">
            El N° de expediente <span data-slot="protocol-expedient-number" className="ex-wizard-code">{expedientNumber}</span> ya está registrado. Alguien pudo registrarlo mientras completabas este borrador.
          </div>
        <Stack direction="row" wrap gap={2} data-slot="protocol-expedient-actions" className="ex-wizard-expedient-notice__actions">
          <Button data-slot="button" type="button" tone="plain" onClick={onChangeNumber}>Cambiar número</Button>
          <Button data-slot="button" type="button" tone="plain" onClick={onViewProtocol}>Ver protocolo</Button>
          <Button data-slot="button" type="button" tone="danger" onClick={onDiscard}>Descartar borrador</Button>
        </Stack>
        </div>
      </Stack>
    )
  }
  return null
}
