import { useAuth } from '@/hooks/useAuth'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Controller, useFormContext, useWatch } from 'react-hook-form'
import { Field, FieldLabel, FieldError, FieldDescription } from '@/components/ui/field'
import { Combobox, type ComboboxOption } from '@/components/shared/Combobox'
import { FormCombobox } from '@/components/shared/form'
import { useInstitutionFaculties, useInstitutionsList } from '@/hooks/useInstitutions'
import { InstitutionFormDialog } from '@/pages/institutions/InstitutionFormDialog'
import type { ProtocolFormValues } from '@/features/protocolos/schemas/protocol.schema'

const CATALOG_LIMIT = 100

export function InstitucionStep() {
  const { user } = useAuth()
  const canCreateCatalog = (user?.roles ?? (user?.role ? [user.role] : [])).includes('SUPERADMIN')
  const [openInstitutionDialog, setOpenInstitutionDialog] = useState(false)

  const {
    control,
    setValue,
    getFieldState,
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
    <div data-slot="institution-step" className="@container min-w-0 space-y-4">

      <div data-slot="institution-fields" className="grid gap-4 @xl:grid-cols-12 [&>*]:min-w-0 @xl:[&>*]:col-span-6 @xl:[&>*:only-child]:col-span-12">
        <Controller name="institutionId" control={control} render={({ field, fieldState }) => (
          <Field className="gap-1.5" data-invalid={Boolean(fieldState.error)} onBlur={(event) => {
            if (!event.currentTarget.contains(event.target)) return
            const trigger = event.currentTarget.querySelector('[data-combobox-trigger]')
            // La apertura mueve el foco al portal; sus eventos también burbujean aquí.
            if (trigger?.getAttribute('aria-expanded') === 'true') return
            if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return
            field.onBlur()
          }}>
            <FieldLabel id="institutionId-label" htmlFor="institutionId" className="text-xs font-medium">
              Institución
            </FieldLabel>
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
              placeholder="Selecciona la institución (opcional)" label="institución"
              onCreateNew={canCreateCatalog ? () => setOpenInstitutionDialog(true) : undefined} />
            {fieldState.error && (
              <FieldError id="institutionId-error" className="text-xs">{fieldState.error.message}</FieldError>
            )}
            {selectedInstitution && !facultadEnabled && (
              <FieldDescription id="institutionId-hint" className="text-xs text-muted-foreground">
                Solo las universidades tienen facultades, así que no aplica seleccionar una.
              </FieldDescription>
            )}
          </Field>
        )} />

        {facultadEnabled && (
          <FormCombobox name="facultyId" control={control} label="Facultad" id="facultyId"
            defaultValue="" shouldUnregister={false}
            options={facultyOptions} loading={faculties.isPending}
            placeholder={facultyOptions.length === 0 && !faculties.isPending
              ? 'Esta universidad aún no tiene facultades' : 'Selecciona la facultad (opcional)'} />
        )}
      </div>

      {openInstitutionDialog && createPortal(
        <InstitutionFormDialog open={openInstitutionDialog} onClose={() => setOpenInstitutionDialog(false)} institution={null} />,
        document.body,
      )}
    </div>
  )
}
