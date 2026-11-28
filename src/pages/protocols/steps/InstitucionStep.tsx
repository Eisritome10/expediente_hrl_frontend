import { useAuth } from '@/hooks/useAuth'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Controller, useFormContext, useWatch } from 'react-hook-form'
import { Grid, Stack } from '@hrl/core-ui'
import { Combobox, type ComboboxOption } from '@/components/shared/Combobox'
import { FormCombobox } from '@/components/shared/form'
import { FormComboboxField } from '@/components/shared/form/FormCombobox'
import { useInstitutionFaculties, useInstitutionsList } from '@/hooks/useInstitutions'
import { InstitutionFormDialog } from '@/pages/institutions/InstitutionFormDialog'
import type { ProtocolFormValues } from '@/schemas/protocol.schema'

const CATALOG_LIMIT = 100

export function InstitucionStep() {
  const { user } = useAuth()
  const canCreateCatalog = (user?.roles ?? (user?.role ? [user.role] : [])).includes('SUPERADMIN')
  const [openInstitutionDialog, setOpenInstitutionDialog] = useState(false)

  const {
    control,
    setValue,
  } = useFormContext<ProtocolFormValues>()

  const institutionId = useWatch<ProtocolFormValues, 'institutionId'>({ control, name: 'institutionId' })

  const institutions = useInstitutionsList({ page: 1, limit: CATALOG_LIMIT })

  const selectedInstitution = institutions.data?.data.find((institution) => institution.id === institutionId)
  const facultadEnabled = selectedInstitution?.type === 'UNIVERSITY'
  // Cada universidad tiene sus propias facultades: solo se cargan las de la universidad elegida.
  const faculties = useInstitutionFaculties(institutionId || null, { enabled: facultadEnabled })

  const institutionOptions: ComboboxOption[] = (institutions.data?.data ?? []).map((institution) => ({
    id: institution.id,
    label: institution.name,
  }))
  const facultyOptions: ComboboxOption[] = (faculties.data ?? []).map((faculty) => ({
    id: faculty.id,
    label: faculty.name,
  }))

  return (
    <Stack gap={4} className="ex-protocol-step">
      {/* hrl-nativo: texto introductorio sin primitivo tipográfico en el kit. */}
      <p className="ex-protocol-step-description">Selecciona la institución y, si corresponde, su facultad.</p>

      <Grid gap={4} className="ex-protocol-fields ex-protocol-fields-halves"
        style={{ gridTemplateColumns: 'repeat(12, minmax(0, 1fr))' }}>
        <Controller name="institutionId" control={control} render={({ field, fieldState }) => (
          <FormComboboxField label="Institución" id="institutionId" controlRef={field.ref}
            onBlur={field.onBlur} error={fieldState.error?.message}
            hint={selectedInstitution && !facultadEnabled
              ? 'Solo las universidades tienen facultades, así que no aplica seleccionar una.' : undefined}>
            <Combobox options={institutionOptions} value={field.value}
              onChange={(id) => {
                field.onChange(id)
                // La facultad elegida pertenecía a otra universidad (o a ninguna): se vuelve a elegir.
                setValue('facultyId', '', { shouldValidate: true })
              }}
              loading={institutions.isPending} error={fieldState.error?.message}
              placeholder="Selecciona la institución (opcional)" label="institución"
              onCreateNew={canCreateCatalog ? () => setOpenInstitutionDialog(true) : undefined} />
          </FormComboboxField>
        )} />

        {facultadEnabled && (
          <FormCombobox name="facultyId" control={control} label="Facultad" id="facultyId"
            options={facultyOptions} loading={faculties.isPending}
            placeholder={facultyOptions.length === 0 && !faculties.isPending
              ? 'Esta universidad aún no tiene facultades' : 'Selecciona la facultad (opcional)'} />
        )}
      </Grid>

      {openInstitutionDialog && createPortal(
        <InstitutionFormDialog open={openInstitutionDialog} onClose={() => setOpenInstitutionDialog(false)} institution={null} />,
        document.body,
      )}
    </Stack>
  )
}
