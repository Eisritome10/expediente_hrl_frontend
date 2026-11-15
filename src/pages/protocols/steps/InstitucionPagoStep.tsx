import { Card, Stack } from '@hrl/core-ui'
import { InstitucionStep } from '@/pages/protocols/steps/InstitucionStep'
import { PagoStep } from '@/pages/protocols/steps/PagoStep'

/** Institución, modalidad y pago van juntos: la modalidad elegida arriba fija el monto del pago de abajo. */
export function InstitucionPagoStep() {
  return (
    <Stack gap={6}>
      <InstitucionStep />
      <Card title="Pago de revisión" headingLevel={3}>
        <PagoStep />
      </Card>
    </Stack>
  )
}
