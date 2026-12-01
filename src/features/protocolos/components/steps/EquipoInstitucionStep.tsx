import { EquipoStep } from '@/features/protocolos/components/steps/EquipoStep'
import { InstitucionStep } from '@/features/protocolos/components/steps/InstitucionStep'

export function EquipoInstitucionStep() {
  return (
    <div data-slot="team-institution-step" className="space-y-6">
      <section className="space-y-3">
        <h3 className="text-section font-semibold">Equipo</h3>
        <EquipoStep />
      </section>
      <section className="space-y-3">
        <h3 className="text-section font-semibold">Institución</h3>
        <InstitucionStep />
      </section>
    </div>
  )
}
