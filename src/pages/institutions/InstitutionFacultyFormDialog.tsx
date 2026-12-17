import { useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Stack } from '@hrl/core-ui'
import { FormDialog } from '@/components/shared/FormDialog'
import { FormAlert } from '@/components/shared/FormAlert'
import { FormInput } from '@/components/shared/form/FormInput'
import { useCreateInstitutionFaculty } from '@/hooks/useInstitutions'
import { institutionFacultySchema, type InstitutionFacultyFormValues } from '@/schemas/institution-faculty.schema'
import { getInstitutionErrorMessage } from '@/pages/institutions/institution-error-messages'
import type { Faculty } from '@/types/entities'

export function InstitutionFacultyFormDialog({
  open,
  onClose,
  institutionId,
  onCreated,
}: {
  open: boolean
  onClose: () => void
  institutionId: string
  onCreated?: (faculty: Faculty) => void
}) {
  if (!open) return null

  return (
    <FormDialog variant="dialog" size="sm" title="Nueva facultad" onClose={onClose}>
      <InstitutionFacultyFormFields institutionId={institutionId} onClose={onClose} onCreated={onCreated} />
    </FormDialog>
  )
}

function InstitutionFacultyFormFields({
  institutionId,
  onClose,
  onCreated,
}: {
  institutionId: string
  onClose: () => void
  onCreated?: (faculty: Faculty) => void
}) {
  const [formError, setFormError] = useState<string | null>(null)
  const createFaculty = useCreateInstitutionFaculty()

  const methods = useForm<InstitutionFacultyFormValues>({
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    resolver: zodResolver(institutionFacultySchema),
    defaultValues: { name: '' },
  })

  const { handleSubmit, formState: { isSubmitting } } = methods
  const isSaving = isSubmitting || createFaculty.isPending

  const onSubmit = async (values: InstitutionFacultyFormValues) => {
    setFormError(null)
    try {
      const created = await createFaculty.mutateAsync({ institutionId, payload: { name: values.name } })
      onCreated?.(created)
      onClose()
    } catch (error) {
      setFormError(getInstitutionErrorMessage(error))
    }
  }

  return (
    <FormProvider {...methods}>
      <Stack
        as="form"
        gap={3}
        data-slot="institution-faculty-form"
        className="ex-admin__form"
        onSubmit={(event) => {
          event.preventDefault()
          void handleSubmit(onSubmit)(event)
        }}
        {...{ noValidate: true }}
      >
        <FormInput name="name" id="facultyName" label="Nombre de la facultad" required placeholder="Ej. Facultad de Medicina" />

        {formError && (
          <div data-slot="institution-faculty-form-error">
            <FormAlert>{formError}</FormAlert>
          </div>
        )}

        <Stack direction="row" wrap justify="end" gap={2} data-slot="institution-faculty-form-actions" className="ex-admin__form-actions">
          <Button data-slot="button" data-form-dismiss type="button" tone="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button data-slot="button" type="submit" disabled={isSaving} loading={isSaving} loadingText="Guardar">
            Guardar
          </Button>
        </Stack>
      </Stack>
    </FormProvider>
  )
}
