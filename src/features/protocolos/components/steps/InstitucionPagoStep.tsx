import { InstitucionStep } from '@/features/protocolos/components/steps/InstitucionStep'
import { PagoStep } from '@/features/protocolos/components/steps/PagoStep'

/** Institución, modalidad y pago van juntos: la modalidad elegida arriba fija el monto del pago de abajo. */
export function InstitucionPagoStep() {
  return (
    <div data-slot="institution-payment-step" className="space-y-6">
      <InstitucionStep />
      <section data-slot="review-payment" className="space-y-3">
        <h3 data-slot="review-payment-heading" className="text-section font-semibold">Pago de revisión</h3>
        <PagoStep />
      </section>
    </div>
  )
}
