import { Stack } from '@hrl/core-ui'
import { EquipoStep } from '@/features/protocolos/components/steps/EquipoStep'
import { InstitucionStep } from '@/features/protocolos/components/steps/InstitucionStep'

export function EquipoInstitucionStep() {
  return (
    <Stack gap={4} data-slot="team-institution-step" className="ex-wizard-team-institution">
      <Stack as="section" gap={3} className="ex-surface ex-wizard-card ex-wizard-section">
        <h3 className="ex-wizard-heading">Equipo</h3>
        <EquipoStep />
      </Stack>
      <Stack as="section" gap={3} className="ex-surface ex-wizard-card ex-wizard-section">
        <h3 className="ex-wizard-heading">Institución</h3>
        <InstitucionStep />
      </Stack>
    </Stack>
  )
}
