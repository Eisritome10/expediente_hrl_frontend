import { useId, useState } from 'react'
import { FormProvider, useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/button'
import { FormDialog } from '@/components/shared/FormDialog'
import { FormInput } from '@/components/shared/form/FormInput'
import { Field, FieldLabel, FieldError } from '@/components/ui/field'
import { Combobox, type ComboboxOption } from '@/components/shared/Combobox'
import { useCreateResearchLine, useUpdateResearchLine } from '@/hooks/useResearchLines'
import { researchLineFormSchema, type ResearchLineFormValues } from '@/schemas/research-line.schema'
import { getResearchLineErrorMessage } from '@/pages/research-lines/research-line-error-messages'
import type { ResearchLine } from '@/types/entities'
import { FormAlert } from '@/components/shared/FormAlert'

const typeOptions: ComboboxOption[] = [
  { id: 'HRL', label: 'HRL' },
  { id: 'META_2030', label: 'Meta 2030' },
]

export function ResearchLineFormDialog({
  open,
  onClose,
  researchLine,
  type,
}: {
  open: boolean
  onClose: () => void
  researchLine: ResearchLine | null
  type?: 'HRL' | 'META_2030'
}) {
  if (!open) return null

  return (
    <FormDialog variant="sheet" onClose={onClose} title={researchLine ? 'Editar línea de investigación' : 'Nueva línea de investigación'}>
      <ResearchLineFormFields key={researchLine?.id ?? 'new'} researchLine={researchLine} onClose={onClose} defaultType={type} />
    </FormDialog>
  )
}

function ResearchLineFormFields({
  researchLine,
  onClose,
  defaultType,
}: {
  researchLine: ResearchLine | null
  onClose: () => void
  defaultType?: 'HRL' | 'META_2030'
}) {
  const typeId = useId()
  const isEditing = Boolean(researchLine)
  const [formError, setFormError] = useState<string | null>(null)
  const createResearchLine = useCreateResearchLine()
  const updateResearchLine = useUpdateResearchLine()

  const methods = useForm<ResearchLineFormValues>({ mode: 'onTouched', reValidateMode: 'onChange',
    resolver: zodResolver(researchLineFormSchema),
    defaultValues: {
      name: researchLine?.name ?? '',
      type: researchLine?.type ?? defaultType ?? 'HRL',
    },
  })

  const { handleSubmit, control, formState: { isSubmitting } } = methods

  const onSubmit = async (values: ResearchLineFormValues) => {
    setFormError(null)
    const payload = { name: values.name.trim(), type: values.type }

    try {
      if (isEditing && researchLine) {
        await updateResearchLine.mutateAsync({ id: researchLine.id, payload })
      } else {
        await createResearchLine.mutateAsync(payload)
      }
      onClose()
    } catch (error) {
      setFormError(getResearchLineErrorMessage(error))
    }
  }

  return (
    <FormProvider {...methods}>
      <form data-slot="catalog-form" className="grid gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <FormInput name="name" label="Nombre" required autoFocus
          placeholder="Inteligencia Artificial" />
        <Controller name="type" control={control} render={({ field, fieldState }) => (
          <Field className="gap-1.5" data-invalid={Boolean(fieldState.error)} onBlur={(event) => {
            if (!event.currentTarget.contains(event.target)) return
            const trigger = event.currentTarget.querySelector('[data-combobox-trigger]')
            // El foco del popover pertenece al control aunque esté en un portal.
            if (trigger?.getAttribute('aria-expanded') === 'true') return
            if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return
            field.onBlur()
          }}>
            <FieldLabel id={`${typeId}-label`} htmlFor={typeId} className="text-xs font-medium">Tipo
              <span data-slot="form-required" aria-hidden="true" className="text-destructive"> *</span>
            </FieldLabel>
            <Combobox id={typeId} ref={field.ref} options={typeOptions} value={field.value} onChange={field.onChange}
              label="tipo de línea" error={fieldState.error?.message} aria-labelledby={`${typeId}-label`}
              aria-required aria-invalid={Boolean(fieldState.error)}
              aria-describedby={fieldState.error ? `${typeId}-error` : undefined} />
            {fieldState.error && <FieldError id={`${typeId}-error`} className="text-xs">{fieldState.error.message}</FieldError>}
          </Field>
        )} />

        {formError && <FormAlert>{formError}</FormAlert>}

        <div data-slot="catalog-form-actions" className="mt-1 flex flex-wrap justify-end gap-2 pt-4">
          <Button data-form-dismiss type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit" loading={isSubmitting}>Guardar</Button>
        </div>
      </form>
    </FormProvider>
  )
}
