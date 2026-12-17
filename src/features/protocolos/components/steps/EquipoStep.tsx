import { Stack } from '@hrl/core-ui'
import { useMemo, useState } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { FormCombobox, FormMultiCombobox } from '@/components/shared/form'
import type { ComboboxOption } from '@/components/shared/Combobox'
import { useAuth } from '@/hooks/useAuth'
import { useResearchersList } from '@/hooks/useResearchers'
import { UserFormDialog } from '@/pages/users/UserFormDialog'
import type { ProtocolFormValues } from '@/features/protocolos/schemas/protocol.schema'
import {
  applyCreatedResearcherSelection,
  mergeCreatedOptions,
  type ResearcherSelectionTarget,
} from '@/features/protocolos/components/wizard-quick-create'

const CATALOG_LIMIT = 100

export function EquipoStep() {
  const { user } = useAuth()
  const canCreate = user?.role === 'SUPERADMIN' || user?.role === 'ADMIN'
  const [researcherTarget, setResearcherTarget] = useState<ResearcherSelectionTarget | null>(null)
  const [createdResearchers, setCreatedResearchers] = useState<ComboboxOption[]>([])

  const { control, getValues, setValue } = useFormContext<ProtocolFormValues>()

  const principalInvestigatorId = useWatch<ProtocolFormValues, 'principalInvestigatorId'>({
    control,
    name: 'principalInvestigatorId',
  })

  const coinvestigatorIds = useWatch<ProtocolFormValues, 'coinvestigatorIds'>({
    control,
    name: 'coinvestigatorIds',
  })

  const researchers = useResearchersList({ page: 1, limit: CATALOG_LIMIT })

  const researcherOptions: ComboboxOption[] = mergeCreatedOptions(
    (researchers.data?.data ?? []).map((researcher) => ({
      id: researcher.id,
      label: `${researcher.firstName} ${researcher.lastName}`,
      meta: researcher.dni,
    })),
    createdResearchers,
  )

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
          placeholder="Busca al investigador principal" createLabel="Nuevo investigador"
          onCreateNew={canCreate ? () => setResearcherTarget('principal') : undefined} />

        <FormMultiCombobox name="coinvestigatorIds" control={control} label="Coinvestigadores"
          id="coinvestigatorIds" options={teamOptions} loading={researchers.isPending}
          placeholder="Agregar coinvestigador (opcional)" createLabel="Nuevo investigador"
          onCreateNew={canCreate ? () => setResearcherTarget('coinvestigator') : undefined} />

        <FormMultiCombobox name="advisorIds" control={control} label="Asesores"
          id="advisorIds" options={advisorOptions} loading={researchers.isPending}
          placeholder="Agregar asesor (opcional)" createLabel="Nuevo investigador"
          onCreateNew={canCreate ? () => setResearcherTarget('advisor') : undefined} />
      </div>

      {canCreate && researcherTarget && (
        <UserFormDialog
          open
          onClose={() => setResearcherTarget(null)}
          user={null}
          researcherOnly
          onCreated={(created) => {
            if (!created.profileId) return
            setCreatedResearchers((prev) => mergeCreatedOptions(prev, [{
              id: created.profileId!,
              label: created.fullName,
            }]))
            const patch = applyCreatedResearcherSelection(researcherTarget, created.profileId, {
              principalInvestigatorId: getValues('principalInvestigatorId'),
              coinvestigatorIds: getValues('coinvestigatorIds'),
              advisorIds: getValues('advisorIds'),
            })
            if (patch.principalInvestigatorId !== undefined) {
              setValue('principalInvestigatorId', patch.principalInvestigatorId, { shouldValidate: true, shouldDirty: true })
            }
            if (patch.coinvestigatorIds !== undefined) {
              setValue('coinvestigatorIds', patch.coinvestigatorIds, { shouldValidate: true, shouldDirty: true })
            }
            if (patch.advisorIds !== undefined) {
              setValue('advisorIds', patch.advisorIds, { shouldValidate: true, shouldDirty: true })
            }
          }}
        />
      )}
    </Stack>
  )
}
