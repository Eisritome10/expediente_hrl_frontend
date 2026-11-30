import { HistoriaClinicaStep } from '@/features/protocolos/components/steps/HistoriaClinicaStep'
import { PagoStep } from '@/features/protocolos/components/steps/PagoStep'

export function PagoTecnicasStep({ synchronizePayment = true }: { synchronizePayment?: boolean }) {
  return (
    <div data-slot="payment-techniques-step" className="space-y-6">
      <section className="space-y-3">
        <h3 className="text-section font-semibold">Pago de revisión</h3>
        <PagoStep synchronizePayment={synchronizePayment} />
      </section>
      <section className="space-y-3">
        <h3 className="text-section font-semibold">Técnicas e Instrumentos</h3>
        <HistoriaClinicaStep />
      </section>
    </div>
  )
}
