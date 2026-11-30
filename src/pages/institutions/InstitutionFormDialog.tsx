import { useState } from 'react'
import { Controller, FormProvider, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { notify } from '@/lib/notify'
import { createInstitutionFaculty } from '@/api/institutions'
import { Button } from '@/components/ui/button'
import { FormDialog } from '@/components/shared/FormDialog'
import { cn } from '@/lib/utils'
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
    <FormDialog
      variant="sheet"
      size="md"
      className="has-[[data-university=true]]:sm:max-w-5xl"
      bodyClassName="flex flex-col overflow-hidden"
      onEscapeKeyDown={(event) => {
        // Radix escucha Escape en captura, antes del onKeyDown del editor.
        if (document.activeElement?.closest('[data-faculty-editing]')) event.preventDefault()
      }}
      onClose={onClose}
      title={institution ? 'Editar institución' : 'Nueva institución'}
    >
      <InstitutionFormFields key={institution?.id ?? 'new'} institution={institution} onClose={onClose} />
    </FormDialog>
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

  const methods = useForm<InstitutionFormValues>({ mode: 'onTouched', reValidateMode: 'onChange',
    resolver: zodResolver(institutionFormSchema),
    defaultValues: {
      name: institution?.name ?? '',
      abbreviation: institution?.abbreviation ?? '',
      type: institution?.type ?? 'HOSPITAL',
    },
  })

  const { handleSubmit, control, formState: { isSubmitting } } = methods
  const type = useWatch({ control, name: 'type' })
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
        if (values.type === 'UNIVERSITY' && facultyDrafts.length > 0) await saveFacultyDrafts(institution.id)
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
      <form data-slot="institution-form" data-university={isUniversity} className="flex min-h-0 flex-1 flex-col gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div data-slot="institution-form-grid" className={cn('grid min-h-0 min-w-0 flex-1 items-start gap-4 overflow-y-auto', isUniversity && 'min-[761px]:grid-cols-2')}>
          <div data-slot="institution-form-fields" className="grid min-w-0 gap-4">
            <FormInput name="name" id="name" label="Nombre" required autoFocus placeholder="Hospital Rebagliati" />
            <FormInput name="abbreviation" id="abbreviation" label="Abreviatura" placeholder="opcional" />

            <Controller
              name="type"
              control={control}
              render={({ field }) => (
                <RadioCardGroup legend="Tipo de institución" value={field.value} onChange={field.onChange} options={typeOptions} />
              )}
            />
          </div>
          {isUniversity && (
            <UniversityFacultiesEditor
              institutionId={institution?.type === 'UNIVERSITY' ? institution.id : null}
              drafts={facultyDrafts}
              onDraftsChange={setFacultyDrafts}
            />
          )}
          {formError && <div data-slot="institution-form-error" className="col-span-full"><FormAlert>{formError}</FormAlert></div>}
        </div>

        <div data-slot="institution-form-actions" className="mt-1 flex shrink-0 flex-wrap justify-end gap-2 pt-4">
          <Button data-form-dismiss type="button" variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" loading={isSubmitting}>
            Guardar
          </Button>
        </div>
      </form>
    </FormProvider>
  )
}
