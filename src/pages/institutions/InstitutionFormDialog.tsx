import { useId, useState } from 'react'
import { Controller, FormProvider, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { notify } from '@/lib/notify'
import { createInstitutionFaculty } from '@/api/institutions'
import { Button, Grid, Stack } from '@hrl/core-ui'
import { FormDialog } from '@/components/shared/FormDialog'
import { FormAlert } from '@/components/shared/FormAlert'
import { FormInput } from '@/components/shared/form/FormInput'
import { useCreateInstitution, useInstitutionFaculties, useUpdateInstitution } from '@/hooks/useInstitutions'
import { institutionFormSchema, type InstitutionFormValues } from '@/schemas/institution.schema'
import { getInstitutionErrorMessage } from '@/pages/institutions/institution-error-messages'
import { INSTITUTION_TYPES, INSTITUTION_TYPE_LABELS } from '@/pages/institutions/institution-types'
import { UniversityFacultiesEditor } from '@/pages/institutions/UniversityFacultiesEditor'
import type { Institution, InstitutionType } from '@/types/entities'

const PLACEHOLDERS_BY_TYPE: Record<InstitutionType, { name: string; abbreviation: string }> = {
  HOSPITAL: { name: 'Ej. Hospital Apoyo Iquitos', abbreviation: 'Ej. HAI' },
  UNIVERSITY: { name: 'Ej. Universidad Nacional de la Amazonía Peruana', abbreviation: 'Ej. UNAP' },
  OTHER: { name: 'Ej. Instituto Nacional de Salud', abbreviation: 'Ej. INS' },
}

export function InstitutionFormDialog({
  open,
  onClose,
  institution,
  variant = 'sheet',
  onCreated,
}: {
  open: boolean
  onClose: () => void
  institution: Institution | null
  variant?: 'dialog' | 'sheet'
  onCreated?: (institution: Institution) => void
}) {
  if (!open) return null

  return (
    <FormDialog
      variant={variant}
      size="md"
      bodyClassName="ex-admin__institution-body"
      onEscapeKeyDown={(event) => {
        // El diálogo escucha Escape en captura, antes del onKeyDown del editor.
        if (document.activeElement?.closest('[data-faculty-editing]')) event.preventDefault()
      }}
      onClose={onClose}
      title={institution ? 'Editar institución' : 'Nueva institución'}
    >
      <InstitutionFormFields key={institution?.id ?? 'new'} institution={institution} onClose={onClose} onCreated={onCreated} />
    </FormDialog>
  )
}

export function InstitutionFormFields({
  institution,
  onClose,
  onCreated,
}: {
  institution: Institution | null
  onClose: () => void
  onCreated?: (institution: Institution) => void
}) {
  const isEditing = Boolean(institution)
  const typeGroupName = useId()
  const typeLegendId = `${typeGroupName}-legend`
  const [formError, setFormError] = useState<string | null>(null)
  // Facultades de una universidad nueva: se guardan al crear la institución (incluyendo lo escrito sin confirmar).
  const [facultyDrafts, setFacultyDrafts] = useState<string[]>([])
  const [pendingFacultyName, setPendingFacultyName] = useState('')
  const queryClient = useQueryClient()
  const createInstitution = useCreateInstitution()
  const updateInstitution = useUpdateInstitution()
  const existingFaculties = useInstitutionFaculties(isEditing && institution?.type === 'UNIVERSITY' ? institution.id : null)

  const methods = useForm<InstitutionFormValues>({
    mode: 'onSubmit',
    reValidateMode: 'onChange',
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
  const placeholders = PLACEHOLDERS_BY_TYPE[type]

  const saveFacultyDrafts = async (institutionId: string, names: string[]) => {
    const failed: string[] = []
    for (const name of names) {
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
    const trimmedPending = pendingFacultyName.trim()
    const normalizeKey = (value: string) => value.trim().toUpperCase()

    try {
      if (isEditing && institution) {
        await updateInstitution.mutateAsync({ id: institution.id, payload })
        if (values.type === 'UNIVERSITY') {
          const persistedNames = new Set((existingFaculties.data ?? []).map((item) => normalizeKey(item.name)))
          const pendingToSave =
            trimmedPending && !persistedNames.has(normalizeKey(trimmedPending))
              ? [trimmedPending]
              : []
          const batch = [...facultyDrafts, ...pendingToSave]
          if (batch.length > 0) await saveFacultyDrafts(institution.id, batch)
        }
      } else {
        const created = await createInstitution.mutateAsync(payload)
        if (values.type === 'UNIVERSITY') {
          const draftNames = new Set(facultyDrafts.map(normalizeKey))
          const batch =
            trimmedPending && !draftNames.has(normalizeKey(trimmedPending))
              ? [...facultyDrafts, trimmedPending]
              : facultyDrafts
          if (batch.length > 0) await saveFacultyDrafts(created.id, batch)
        }
        onCreated?.(created)
      }
      setPendingFacultyName('')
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
        data-slot="institution-form"
        data-university={isUniversity}
        className="ex-admin__form ex-admin__institution-form"
        onKeyDown={(event) => {
          if (
            event.key === 'Enter' &&
            event.target instanceof HTMLInputElement &&
            event.target.closest('[data-slot="university-faculties"]')
          ) {
            event.preventDefault()
          }
        }}
        onSubmit={(event) => {
          if (document.activeElement?.closest('[data-slot="university-faculties"]')) {
            event.preventDefault()
            return
          }
          void handleSubmit(onSubmit)(event)
        }}
        {...{ noValidate: true }}
      >
        <div data-slot="institution-form-grid" className="ex-admin__institution-grid">
          <Grid columns={1} gap={3} data-slot="institution-form-fields" className="ex-admin__institution-fields">
            <Controller
              name="type"
              control={control}
              render={({ field }) => (
                <fieldset className="ex-admin__type-fieldset" data-slot="institution-type-group">
                  <legend id={typeLegendId} className="ex-form-label">Tipo de institución</legend>
                  <div role="radiogroup" aria-labelledby={typeLegendId} className="ex-admin__type-options">
                    {INSTITUTION_TYPES.map((optionType) => {
                      const itemId = `${typeGroupName}-${optionType}`
                      return (
                        <label key={optionType} htmlFor={itemId} className="ex-admin__type-option">
                          <input
                            type="radio"
                            id={itemId}
                            name={typeGroupName}
                            value={optionType}
                            checked={field.value === optionType}
                            onChange={() => field.onChange(optionType)}
                            className="ex-admin__type-radio"
                          />
                          <span aria-hidden="true" className="ex-admin__type-dot" />
                          <span className="ex-admin__type-label">{INSTITUTION_TYPE_LABELS[optionType]}</span>
                        </label>
                      )
                    })}
                  </div>
                </fieldset>
              )}
            />

            <div className="ex-admin__institution-identity">
              <div className="ex-admin__institution-name">
                <FormInput name="name" id="name" label="Nombre" required placeholder={placeholders.name} />
              </div>
              <div className="ex-admin__institution-abbr">
                <FormInput name="abbreviation" id="abbreviation" label="Abreviatura" placeholder={placeholders.abbreviation} />
              </div>
            </div>

            {isUniversity && (
              <UniversityFacultiesEditor
                institutionId={institution?.type === 'UNIVERSITY' ? institution.id : null}
                drafts={facultyDrafts}
                onDraftsChange={setFacultyDrafts}
                pendingName={pendingFacultyName}
                onPendingNameChange={setPendingFacultyName}
              />
            )}

            {formError && <div data-slot="institution-form-error" className="ex-admin__institution-error"><FormAlert>{formError}</FormAlert></div>}
          </Grid>
        </div>

        <Stack direction="row" wrap justify="end" gap={2} data-slot="institution-form-actions" className="ex-admin__form-actions ex-admin__institution-actions">
          <Button data-slot="button" data-form-dismiss type="button" tone="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button data-slot="button" type="submit" loading={isSubmitting} loadingText={isEditing ? 'Guardar cambios' : 'Crear institución'}>
            {isEditing ? 'Guardar cambios' : 'Crear institución'}
          </Button>
        </Stack>
      </Stack>
    </FormProvider>
  )
}
