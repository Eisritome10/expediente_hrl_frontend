import { Stack } from '@hrl/core-ui'
import { useAuth } from '@/hooks/useAuth'
import { useState } from 'react'
import { Controller, useFormContext, useWatch } from 'react-hook-form'
import { Combobox, type ComboboxOption } from '@/components/shared/Combobox'
import { FormCombobox } from '@/components/shared/form'
import { useInstitutionFaculties, useInstitutionsList } from '@/hooks/useInstitutions'
import { InstitutionFormDialog } from '@/pages/institutions/InstitutionFormDialog'
import { InstitutionFacultyFormDialog } from '@/pages/institutions/InstitutionFacultyFormDialog'
import type { ProtocolFormValues } from '@/features/protocolos/schemas/protocol.schema'
import { mergeCreatedOptions } from '@/features/protocolos/components/wizard-quick-create'
import type { Faculty, Institution } from '@/types/entities'

const CATALOG_LIMIT = 100

export function InstitucionStep() {
  const { user } = useAuth()
  const userRoles = user?.roles ?? (user?.role ? [user.role] : [])
  const canCreateCatalog = userRoles.includes('SUPERADMIN')
  const canCreateFaculty = userRoles.includes('SUPERADMIN') || userRoles.includes('ADMIN')
  const [openInstitutionDialog, setOpenInstitutionDialog] = useState(false)
  const [openFacultyDialog, setOpenFacultyDialog] = useState(false)
  const [createdInstitutions, setCreatedInstitutions] = useState<Institution[]>([])
  const [createdFaculties, setCreatedFaculties] = useState<Faculty[]>([])

  const {
    control,
    setValue,
    getFieldState,
  } = useFormContext<ProtocolFormValues>()

  const institutionId = useWatch<ProtocolFormValues, 'institutionId'>({ control, name: 'institutionId' })

  const institutions = useInstitutionsList({ page: 1, limit: CATALOG_LIMIT })

  const catalogInstitutions = mergeCreatedOptions(institutions.data?.data ?? [], createdInstitutions)
  const selectedInstitution = catalogInstitutions.find((institution) => institution.id === institutionId)
  const facultadEnabled = selectedInstitution?.type === 'UNIVERSITY'
  // Cada universidad tiene sus propias facultades: solo se cargan las de la universidad elegida.
  const faculties = useInstitutionFaculties(institutionId || null, { enabled: facultadEnabled })

  const institutionOptions: ComboboxOption[] = catalogInstitutions.map((institution) => ({
    id: institution.id,
    label: institution.name,
  }))
  const facultyOptions: ComboboxOption[] = mergeCreatedOptions(
    faculties.data ?? [],
    createdFaculties.filter((faculty) => faculty.institutionId === institutionId),
  ).map((faculty) => ({
    id: faculty.id,
    label: faculty.name,
  }))

  return (
    <Stack gap={4} data-slot="institution-step" className="ex-wizard-catalog">

      <div data-slot="institution-fields" className="ex-wizard-institution-fields">
        <Controller name="institutionId" control={control} render={({ field, fieldState }) => (
          <div className="ex-form-field" data-invalid={Boolean(fieldState.error)} onBlur={(event) => {
            if (!event.currentTarget.contains(event.target)) return
            const trigger = event.currentTarget.querySelector('[data-combobox-trigger]')
            // La apertura mueve el foco al portal; sus eventos también burbujean aquí.
            if (trigger?.getAttribute('aria-expanded') === 'true') return
            if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return
            field.onBlur()
          }}>
            <label id="institutionId-label" htmlFor="institutionId" className="ex-form-label">
              Institución de procedencia
            </label>
            <Combobox id="institutionId" ref={field.ref} options={institutionOptions} value={field.value}
              aria-labelledby="institutionId-label"
              aria-invalid={fieldState.error ? true : undefined}
              aria-describedby={[
                fieldState.error && 'institutionId-error',
                selectedInstitution && !facultadEnabled && 'institutionId-hint',
              ].filter(Boolean).join(' ') || undefined}
              onChange={(id) => {
                field.onChange(id)
                // La facultad elegida pertenecía a otra universidad (o a ninguna): se vuelve a elegir.
                setValue('facultyId', '', { shouldValidate: getFieldState('facultyId').isTouched || Boolean(getFieldState('facultyId').error) })
              }}
              loading={institutions.isPending} error={fieldState.error?.message}
              placeholder="Selecciona la institución (opcional)" label="Institución"
              createLabel="Nueva institución"
              onCreateNew={canCreateCatalog ? () => setOpenInstitutionDialog(true) : undefined} />
            {fieldState.error && (
              <p role="alert" id="institutionId-error" className="ex-wizard-error">{fieldState.error.message}</p>
            )}
            {selectedInstitution && !facultadEnabled && (
              <p id="institutionId-hint" className="ex-wizard-hint">
                Solo las universidades tienen facultades, así que no aplica seleccionar una.
              </p>
            )}
          </div>
        )} />

        {facultadEnabled && (
          <FormCombobox name="facultyId" control={control} label="Facultad" id="facultyId"
            defaultValue="" shouldUnregister={false}
            options={facultyOptions} loading={faculties.isPending}
            createLabel="Nueva facultad"
            onCreateNew={canCreateFaculty && institutionId ? () => setOpenFacultyDialog(true) : undefined}
            placeholder={facultyOptions.length === 0 && !faculties.isPending
              ? 'Esta universidad aún no tiene facultades' : 'Selecciona la facultad (opcional)'} />
        )}
      </div>

      {openInstitutionDialog && (
        <InstitutionFormDialog
          open={openInstitutionDialog}
          variant="dialog"
          onClose={() => setOpenInstitutionDialog(false)}
          institution={null}
          onCreated={(created) => {
            setCreatedInstitutions((prev) => mergeCreatedOptions(prev, [created]))
            setValue('institutionId', created.id, { shouldValidate: true, shouldDirty: true })
            setValue('facultyId', '')
          }}
        />
      )}
      {openFacultyDialog && institutionId && (
        <InstitutionFacultyFormDialog
          open={openFacultyDialog}
          institutionId={institutionId}
          onClose={() => setOpenFacultyDialog(false)}
          onCreated={(created) => {
            setCreatedFaculties((prev) => mergeCreatedOptions(prev, [created]))
            setValue('facultyId', created.id, { shouldValidate: true, shouldDirty: true })
          }}
        />
      )}
    </Stack>
  )
}
