import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Controller, useFormContext, useWatch } from 'react-hook-form'
import { Combobox, type ComboboxOption } from '@/components/ui/Combobox'
import { MultiCombobox } from '@/components/ui/MultiCombobox'
import { FormField } from '@/components/ui/Input'
import { useAuth } from '@/hooks/useAuth'
import { useResearchersList } from '@/hooks/useResearchers'
import { useResearchLinesByType } from '@/hooks/useResearchLines'
import { UserFormDialog } from '@/pages/users/UserFormDialog'
import { ResearchLineFormDialog } from '@/pages/research-lines/ResearchLineFormDialog'
import type { ProtocolFormValues } from '@/schemas/protocol.schema'

const CATALOG_LIMIT = 100

export function EquipoStep() {
  const { user } = useAuth()
  const canCreate = user?.role === 'OADI_ADMIN'
  const [openResearcherDialog, setOpenResearcherDialog] = useState(false)
  const [openResearchLineDialog, setOpenResearchLineDialog] = useState<'HRL' | 'META_2030' | null>(null)

  const {
    control,
    formState: { errors },
  } = useFormContext<ProtocolFormValues>()

  const principalInvestigatorId = useWatch<ProtocolFormValues, 'principalInvestigatorId'>({
    control,
    name: 'principalInvestigatorId',
  })

  const coinvestigatorIds = useWatch<ProtocolFormValues, 'coinvestigatorIds'>({
    control,
    name: 'coinvestigatorIds',
  })

  const researchers = useResearchersList({ page: 1, limit: CATALOG_LIMIT })
  const lineasHrl = useResearchLinesByType('HRL')
  const lineasMeta2030 = useResearchLinesByType('META_2030')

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

  const hrlOptions: ComboboxOption[] = (lineasHrl.data?.data ?? []).map((line) => ({ id: line.id, label: line.name }))
  const meta2030Options: ComboboxOption[] = (lineasMeta2030.data?.data ?? []).map((line) => ({
    id: line.id,
    label: line.name,
  }))

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-text-muted">Equipo de trabajo responsable y líneas de investigación asociadas.</p>

      <FormField label="Investigador principal" htmlFor="principalInvestigatorId" error={errors.principalInvestigatorId?.message} required>
        <Controller
          name="principalInvestigatorId"
          control={control}
          render={({ field }) => (
            <Combobox
              options={researcherOptions}
              value={field.value}
              onChange={field.onChange}
              loading={researchers.isPending}
              error={errors.principalInvestigatorId?.message}
              placeholder="Busca al investigador principal"
              label="investigador principal"
              onCreateNew={canCreate ? () => setOpenResearcherDialog(true) : undefined}
            />
          )}
        />
      </FormField>

      <FormField label="Coinvestigadores" htmlFor="coinvestigatorIds" error={errors.coinvestigatorIds?.message}>
        <Controller
          name="coinvestigatorIds"
          control={control}
          render={({ field }) => (
            <MultiCombobox
              options={teamOptions}
              value={field.value}
              onChange={field.onChange}
              loading={researchers.isPending}
              placeholder="Agregar coinvestigador (opcional)"
              label="coinvestigadores"
              onCreateNew={canCreate ? () => setOpenResearcherDialog(true) : undefined}
            />
          )}
        />
      </FormField>

      <FormField label="Asesores" htmlFor="advisorIds" error={errors.advisorIds?.message}>
        <Controller
          name="advisorIds"
          control={control}
          render={({ field }) => (
            <MultiCombobox
              options={advisorOptions}
              value={field.value}
              onChange={field.onChange}
              loading={researchers.isPending}
              placeholder="Agregar asesor (opcional)"
              label="asesores"
              onCreateNew={canCreate ? () => setOpenResearcherDialog(true) : undefined}
            />
          )}
        />
      </FormField>

      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label="Línea de investigación HRL" htmlFor="hrlResearchLineId" error={errors.hrlResearchLineId?.message} required>
          <Controller
            name="hrlResearchLineId"
            control={control}
            render={({ field }) => (
              <Combobox
                options={hrlOptions}
                value={field.value}
                onChange={field.onChange}
                loading={lineasHrl.isPending}
                error={errors.hrlResearchLineId?.message}
                placeholder="Selecciona la línea HRL"
                label="línea de investigación HRL"
                onCreateNew={() => setOpenResearchLineDialog('HRL')}
              />
            )}
          />
        </FormField>

        <FormField label="Línea de investigación Meta 2030" htmlFor="meta2030ResearchLineId" error={errors.meta2030ResearchLineId?.message} required>
          <Controller
            name="meta2030ResearchLineId"
            control={control}
            render={({ field }) => (
              <Combobox
                options={meta2030Options}
                value={field.value}
                onChange={field.onChange}
                loading={lineasMeta2030.isPending}
                error={errors.meta2030ResearchLineId?.message}
                placeholder="Selecciona la línea Meta 2030"
                label="línea de investigación Meta 2030"
                onCreateNew={() => setOpenResearchLineDialog('META_2030')}
              />
            )}
          />
        </FormField>
      </div>

      {createPortal(
        <>
          {canCreate && <UserFormDialog open={openResearcherDialog} onClose={() => setOpenResearcherDialog(false)} user={null} />}
          <ResearchLineFormDialog
            open={openResearchLineDialog === 'HRL'}
            onClose={() => setOpenResearchLineDialog(null)}
            researchLine={null}
            type="HRL"
          />
          <ResearchLineFormDialog
            open={openResearchLineDialog === 'META_2030'}
            onClose={() => setOpenResearchLineDialog(null)}
            researchLine={null}
            type="META_2030"
          />
        </>,
        document.body,
      )}
    </div>
  )
}
