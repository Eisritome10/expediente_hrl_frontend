import { useAuth } from '@/hooks/useAuth'
import { useContext } from 'react'
import { ProtocolEditingContext } from '@/pages/protocols/steps/editing-context'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Controller, useFormContext, useWatch } from 'react-hook-form'
import { Grid, Input, Stack } from '@hrl/core-ui'
import { Combobox, type ComboboxOption } from '@/components/shared/Combobox'
import { FormCombobox } from '@/components/shared/form'
import { FormComboboxField } from '@/components/shared/form/FormCombobox'
import { FormKitControl } from '@/components/shared/form/FormInput'
import { useInstitutionFaculties, useInstitutionsList } from '@/hooks/useInstitutions'
import { useModalitiesList } from '@/hooks/useModalities'
import { InstitutionFormDialog } from '@/pages/institutions/InstitutionFormDialog'
import { ModalityFormDialog } from '@/pages/modalities/ModalityFormDialog'
import { PROPOSITO_REVISION_OPTIONS, type ProtocolFormValues } from '@/schemas/protocol.schema'

const CATALOG_LIMIT = 100

export function InstitucionStep() {
  const editing = useContext(ProtocolEditingContext)
  const { user } = useAuth()
  const canCreateCatalog = (user?.roles ?? (user?.role ? [user.role] : [])).includes('SUPERADMIN')
  const [openInstitutionDialog, setOpenInstitutionDialog] = useState(false)
  const [openModalityDialog, setOpenModalityDialog] = useState(false)

  const {
    control,
    setValue,
    formState: { dirtyFields },
  } = useFormContext<ProtocolFormValues>()

  const institutionId = useWatch<ProtocolFormValues, 'institutionId'>({ control, name: 'institutionId' })
  const isInstitutional = useWatch<ProtocolFormValues, 'isInstitutional'>({ control, name: 'isInstitutional' })
  const modalityId = useWatch<ProtocolFormValues, 'modalityId'>({ control, name: 'modalityId' })

  const institutions = useInstitutionsList({ page: 1, limit: CATALOG_LIMIT })
  const modalities = useModalitiesList({ page: 1, limit: CATALOG_LIMIT })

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
  // Un trabajo institucional no puede ser extrainstitucional: solo quedan las demás modalidades (pregrado, posgrado).
  const isExtrainstitucional = (name: string) => name.toLowerCase().replace(/[^a-z]/g, '').includes('extrainstitucional')
  const availableModalities = (modalities.data?.data ?? []).filter(
    (modality) => !isInstitutional || !isExtrainstitucional(modality.name),
  )
  const modalityOptions: ComboboxOption[] = availableModalities.map((modality) => ({
    id: modality.id,
    label: `${modality.name} · S/ ${modality.fee.toFixed(2)}`,
  }))

  // Si ya había elegido una modalidad extrainstitucional y el trabajo pasa a ser institucional, se vuelve a elegir.
  const selectedModality = modalities.data?.data.find((modality) => modality.id === modalityId)
  useEffect(() => {
    if (editing && !dirtyFields.isInstitutional && !dirtyFields.modalityId) return
    if (isInstitutional && selectedModality && isExtrainstitucional(selectedModality.name)) {
      setValue('modalityId', '', { shouldValidate: true })
    }
  }, [isInstitutional, selectedModality, setValue, editing, dirtyFields.isInstitutional, dirtyFields.modalityId])

  return (
    <Stack gap={4} className="ex-protocol-step">
      {/* hrl-nativo: texto introductorio sin primitivo tipográfico en el kit. */}
      <p className="ex-protocol-step-description">Institución, facultad y modalidad de revisión del protocolo.</p>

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

      <Grid gap={4} className="ex-protocol-fields ex-protocol-fields-halves"
        style={{ gridTemplateColumns: 'repeat(12, minmax(0, 1fr))' }}>
        <FormCombobox name="modalityId" control={control} label="Modalidad" id="modalityId" required
          options={modalityOptions} loading={modalities.isPending} placeholder="Selecciona la modalidad"
          onCreateNew={canCreateCatalog ? () => setOpenModalityDialog(true) : undefined} />

        <Controller name="reviewPurpose" control={control} render={({ field, fieldState }) => (
          <FormKitControl controlRef={field.ref} onBlur={field.onBlur}
            attributes={{ id: 'reviewPurpose', list: 'proposito-revision-options', 'aria-required': 'true' }}>
            <Input label="Propósito de revisión" required
              placeholder="Ej. TITULO PROFESIONAL DE MEDICO CIRUJANO" error={fieldState.error?.message}
              value={field.value ?? ''} onChange={field.onChange} />
          </FormKitControl>
        )} />
      </Grid>
      {/* hrl-nativo: sugerencias de texto libre; el kit no ofrece datalist. */}
      <datalist id="proposito-revision-options">
        {PROPOSITO_REVISION_OPTIONS.map((opt) => (
          // hrl-nativo: opción del datalist de propósito de revisión.
          <option key={opt} value={opt} />
        ))}
      </datalist>

      {openInstitutionDialog && createPortal(
        <InstitutionFormDialog open={openInstitutionDialog} onClose={() => setOpenInstitutionDialog(false)} institution={null} />,
        document.body,
      )}
      {openModalityDialog && createPortal(
        <ModalityFormDialog open={openModalityDialog} onClose={() => setOpenModalityDialog(false)} modality={null} />,
        document.body,
      )}
    </Stack>
  )
}
