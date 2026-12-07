import { Stack } from '@hrl/core-ui'
import { HistoriaClinicaStep } from '@/features/protocolos/components/steps/HistoriaClinicaStep'
import { PagoStep } from '@/features/protocolos/components/steps/PagoStep'

export function PagoTecnicasStep({ synchronizePayment = true }: { synchronizePayment?: boolean }) {
  return (
    <Stack gap={5} data-slot="payment-techniques-step" className="ex-wizard-documents">
      <Stack as="section" gap={3} className="ex-wizard-section">
        <h3 className="ex-wizard-heading">Pago de revisión</h3>
        <PagoStep synchronizePayment={synchronizePayment} />
      </Stack>
      <Stack as="section" gap={3} className="ex-wizard-section">
        <h3 className="ex-wizard-heading">Técnicas e Instrumentos</h3>
        <HistoriaClinicaStep />
      </Stack>
    </Stack>
  )
}
