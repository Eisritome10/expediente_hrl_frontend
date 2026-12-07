import { Stack } from '@hrl/core-ui'
import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { useFormContext, useWatch } from 'react-hook-form'
import { FormCombobox, FormMultiCombobox } from '@/components/shared/form'
import type { ComboboxOption } from '@/components/shared/Combobox'
import { useAuth } from '@/hooks/useAuth'
import { useResearchersList } from '@/hooks/useResearchers'
import { UserFormDialog } from '@/pages/users/UserFormDialog'
import type { ProtocolFormValues } from '@/features/protocolos/schemas/protocol.schema'

const CATALOG_LIMIT = 100

export function EquipoStep() {
  const { user } = useAuth()
  const canCreate = user?.role === 'SUPERADMIN' || user?.role === 'ADMIN'
  const [openResearcherDialog, setOpenResearcherDialog] = useState(false)

  const { control } = useFormContext<ProtocolFormValues>()

  const principalInvestigatorId = useWatch<ProtocolFormValues, 'principalInvestigatorId'>({
    control,
    name: 'principalInvestigatorId',
  })

  const coinvestigatorIds = useWatch<ProtocolFormValues, 'coinvestigatorIds'>({
    control,
    name: 'coinvestigatorIds',
  })

  const researchers = useResearchersList({ page: 1, limit: CATALOG_LIMIT })

  const researcherOptions: ComboboxOption[] = (researchers.data?.data ?? []).map((researcher) => ({
    id: researcher.id,
    label: `${researcher.firstName} ${researcher.lastName}`,
    meta: researcher.dni,
  }))

  const teamOptions = useMemo(
    () => researcherOptions.filter((option) => option.id !== principalInvestigatorId),
    [researcherOptions, principalInvestigatorId],
  )

  // Asesores no pueden ser coinvestigadores
  const advisorOptions = useMemo(
    () => teamOptions.filter((option) => !coinvestigatorIds.includes(option.id)),
    [teamOptions, coinvestigatorIds],
  )

  return (
    <Stack gap={4} data-slot="team-step" className="ex-wizard-catalog">

      <div data-slot="team-fields" className="ex-wizard-team-fields">
        <FormCombobox name="principalInvestigatorId" control={control} label="Investigador principal"
          id="principalInvestigatorId" required options={researcherOptions} loading={researchers.isPending}
          placeholder="Busca al investigador principal"
          onCreateNew={canCreate ? () => setOpenResearcherDialog(true) : undefined} />

        <FormMultiCombobox name="coinvestigatorIds" control={control} label="Coinvestigadores"
          id="coinvestigatorIds" options={teamOptions} loading={researchers.isPending}
          placeholder="Agregar coinvestigador (opcional)"
          onCreateNew={canCreate ? () => setOpenResearcherDialog(true) : undefined} />

        <FormMultiCombobox name="advisorIds" control={control} label="Asesores"
          id="advisorIds" options={advisorOptions} loading={researchers.isPending}
          placeholder="Agregar asesor (opcional)"
          onCreateNew={canCreate ? () => setOpenResearcherDialog(true) : undefined} />
      </div>

      {canCreate && openResearcherDialog && createPortal(
        <UserFormDialog open={openResearcherDialog} onClose={() => setOpenResearcherDialog(false)} user={null} researcherOnly />,
        document.body,
      )}
    </Stack>
  )
}
