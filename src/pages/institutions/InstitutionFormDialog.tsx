import { useState } from 'react'
import { Controller, FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { notify } from '@/lib/notify'
import { createInstitutionFaculty } from '@/api/institutions'
import { Button, Dialog, Stack } from '@hrl/core-ui'
import { SharedDialogBody } from '@/components/shared/ConfirmDialog'
import { FormAlert } from '@/components/shared/FormAlert'
import { FormInput } from '@/components/shared/form/FormInput'
import { RadioCardGroup, type RadioCardOption } from '@/components/shared/RadioCardGroup'
import { useCreateInstitution, useUpdateInstitution } from '@/hooks/useInstitutions'
import { institutionFormSchema, type InstitutionFormValues } from '@/schemas/institution.schema'
import { getInstitutionErrorMessage } from '@/pages/institutions/institution-error-messages'
import { INSTITUTION_TYPES, INSTITUTION_TYPE_DESCRIPTIONS, INSTITUTION_TYPE_LABELS } from '@/pages/institutions/institution-types'
import { UniversityFacultiesEditor } from '@/pages/institutions/UniversityFacultiesEditor'
import type { Institution } from '@/types/entities'

export function InstitutionFormDialog({
  open,
  onClose,
  institution,
}: {
  open: boolean
  onClose: () => void
  institution: Institution | null
}) {
  if (!open) return null

  return (
    <Dialog
      onClose={onClose}
      title={institution ? 'Editar institución' : 'Nueva institución'}
      maxWidth="min(72rem, 96vw)"
    >
      <SharedDialogBody onClose={onClose}>
        <InstitutionFormFields key={institution?.id ?? 'new'} institution={institution} onClose={onClose} />
      </SharedDialogBody>
    </Dialog>
  )
}

const typeOptions: RadioCardOption<InstitutionFormValues['type']>[] = INSTITUTION_TYPES.map((type) => ({
  value: type,
  label: INSTITUTION_TYPE_LABELS[type],
  description: INSTITUTION_TYPE_DESCRIPTIONS[type],
}))

export function InstitutionFormFields({ institution, onClose }: { institution: Institution | null; onClose: () => void }) {
  const isEditing = Boolean(institution)
  const [formError, setFormError] = useState<string | null>(null)
  // Facultades de una universidad nueva: se guardan, cada una por su cuenta, después de crear la institución.
  const [facultyDrafts, setFacultyDrafts] = useState<string[]>([])
  const queryClient = useQueryClient()
  const createInstitution = useCreateInstitution()
  const updateInstitution = useUpdateInstitution()

  const methods = useForm<InstitutionFormValues>({
    resolver: zodResolver(institutionFormSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: {
      name: institution?.name ?? '',
      abbreviation: institution?.abbreviation ?? '',
      type: institution?.type ?? 'HOSPITAL',
    },
  })

  const { handleSubmit, watch, control, formState: { isSubmitting } } = methods
  const type = watch('type')
  const isUniversity = type === 'UNIVERSITY'

  const saveFacultyDrafts = async (institutionId: string) => {
    const failed: string[] = []
    for (const name of facultyDrafts) {
      try {
        await createInstitutionFaculty(institutionId, { name })
      } catch {
        failed.push(name)
      }
    }
    await queryClient.invalidateQueries({ queryKey: ['institutions', 'faculties'] })
    if (failed.length > 0) {
      notify.error(`La institución se guardó, pero no se pudieron guardar estas facultades: ${failed.join(', ')}.`)
    }
  }

  const onSubmit = async (values: InstitutionFormValues) => {
    setFormError(null)
    const payload = {
      name: values.name,
      abbreviation: values.abbreviation || undefined,
      type: values.type,
    }

    try {
      if (isEditing && institution) {
        await updateInstitution.mutateAsync({ id: institution.id, payload })
      } else {
        const created = await createInstitution.mutateAsync(payload)
        if (values.type === 'UNIVERSITY' && facultyDrafts.length > 0) await saveFacultyDrafts(created.id)
      }
      onClose()
    } catch (error) {
      setFormError(getInstitutionErrorMessage(error))
    }
  }

  return (
    <FormProvider {...methods}>
      {/* hrl-nativo: formulario semántico para el envío y la validación de react-hook-form. */}
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Stack gap={5}>
          <div className={isUniversity ? 'ex-institution-form-grid' : 'ex-institution-form-grid ex-institution-form-grid-single'}>
          <Stack gap={5}>
          <FormInput name="name" id="name" label="Nombre" required autoFocus placeholder="Hospital Rebagliati" />
          <FormInput name="abbreviation" id="abbreviation" label="Abreviatura" placeholder="opcional" />

          <Controller
            name="type"
            control={control}
            render={({ field }) => (
              <RadioCardGroup legend="Tipo de institución" value={field.value} onChange={field.onChange} options={typeOptions} />
            )}
          />

          </Stack>
          {isUniversity && (
            <UniversityFacultiesEditor
              institutionId={institution?.type === 'UNIVERSITY' ? institution.id : null}
              drafts={facultyDrafts}
              onDraftsChange={setFacultyDrafts}
            />
          )}

          </div>
          {formError && <FormAlert>{formError}</FormAlert>}

          <Stack direction="row" wrap justify="end" gap={2} className="ex-catalog-form-actions">
            <Button type="button" tone="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" loading={isSubmitting} loadingText="Guardar">
              Guardar
            </Button>
          </Stack>
        </Stack>
      </form>
    </FormProvider>
  )
}
