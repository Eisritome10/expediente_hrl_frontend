import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Controller, useFormContext, useWatch } from 'react-hook-form'
import { Combobox, type ComboboxOption } from '@/components/ui/Combobox'
import { FormField, Input } from '@/components/ui/Input'
import { useInstitutionFaculties, useInstitutionsList } from '@/hooks/useInstitutions'
import { useModalitiesList } from '@/hooks/useModalities'
import { InstitutionFormDialog } from '@/pages/institutions/InstitutionFormDialog'
import { ModalityFormDialog } from '@/pages/modalities/ModalityFormDialog'
import { cn } from '@/lib/cn'
import { PROPOSITO_REVISION_OPTIONS, type ProtocolFormValues } from '@/schemas/protocol.schema'

const CATALOG_LIMIT = 100

export function InstitucionStep() {
  const [openInstitutionDialog, setOpenInstitutionDialog] = useState(false)
  const [openModalityDialog, setOpenModalityDialog] = useState(false)

  const {
    control,
    register,
    setValue,
    formState: { errors },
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
    if (isInstitutional && selectedModality && isExtrainstitucional(selectedModality.name)) {
      setValue('modalityId', '', { shouldValidate: true })
    }
  }, [isInstitutional, selectedModality, setValue])

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-text-muted">Institución, facultad y modalidad de revisión del protocolo.</p>

      <div className={cn('grid gap-5', facultadEnabled && 'sm:grid-cols-2')}>
        <FormField label="Institución" htmlFor="institutionId">
          <Controller
            name="institutionId"
            control={control}
            render={({ field }) => (
              <Combobox
                options={institutionOptions}
                value={field.value}
                onChange={(id) => {
                  field.onChange(id)
                  // La facultad elegida pertenecía a otra universidad (o a ninguna): se vuelve a elegir.
                  setValue('facultyId', '', { shouldValidate: true })
                }}
                loading={institutions.isPending}
                placeholder="Selecciona la institución (opcional)"
                label="institución"
                onCreateNew={() => setOpenInstitutionDialog(true)}
              />
            )}
          />
          {selectedInstitution && !facultadEnabled && (
            <p className="mt-1.5 text-xs text-text-muted">
              Solo las universidades tienen facultades, así que no aplica seleccionar una.
            </p>
          )}
        </FormField>

        {facultadEnabled && (
          <FormField label="Facultad" htmlFor="facultyId">
            <Controller
              name="facultyId"
              control={control}
              render={({ field }) => (
                <Combobox
                  options={facultyOptions}
                  value={field.value}
                  onChange={field.onChange}
                  loading={faculties.isPending}
                  placeholder={
                    facultyOptions.length === 0 && !faculties.isPending
                      ? 'Esta universidad aún no tiene facultades'
                      : 'Selecciona la facultad (opcional)'
                  }
                  label="facultad"
                />
              )}
            />
          </FormField>
        )}
      </div>

      <FormField label="Modalidad" htmlFor="modalityId" error={errors.modalityId?.message} required>
        <Controller
          name="modalityId"
          control={control}
          render={({ field }) => (
            <Combobox
              options={modalityOptions}
              value={field.value}
              onChange={field.onChange}
              loading={modalities.isPending}
              error={errors.modalityId?.message}
              placeholder="Selecciona la modalidad"
              label="modalidad"
              onCreateNew={() => setOpenModalityDialog(true)}
            />
          )}
        />
      </FormField>

      <FormField
        label="Propósito de revisión"
        htmlFor="reviewPurpose"
        error={errors.reviewPurpose?.message}
        required
      >
        <Input
          id="reviewPurpose"
          list="proposito-revision-options"
          placeholder="Ej. TITULO PROFESIONAL DE MEDICO CIRUJANO"
          error={errors.reviewPurpose?.message}
          {...register('reviewPurpose')}
        />
        <datalist id="proposito-revision-options">
          {PROPOSITO_REVISION_OPTIONS.map((opt) => (
            <option key={opt} value={opt} />
          ))}
        </datalist>
      </FormField>

      {createPortal(
        <>
          <InstitutionFormDialog open={openInstitutionDialog} onClose={() => setOpenInstitutionDialog(false)} institution={null} />
          <ModalityFormDialog open={openModalityDialog} onClose={() => setOpenModalityDialog(false)} modality={null} />
        </>,
        document.body,
      )}
    </div>
  )
}
