import { useId, useState } from 'react'
import { FormProvider, useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Grid, Stack } from '@hrl/core-ui'
import { FormDialog } from '@/components/shared/FormDialog'
import { FormInput } from '@/components/shared/form/FormInput'
import { FormControlMessages } from '@/components/shared/form/FormInput'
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
  variant = 'sheet',
  onCreated,
}: {
  open: boolean
  onClose: () => void
  researchLine: ResearchLine | null
  type?: 'HRL' | 'META_2030'
  variant?: 'dialog' | 'sheet'
  onCreated?: (researchLine: ResearchLine) => void
}) {
  if (!open) return null

  return (
    <FormDialog variant={variant} onClose={onClose} title={researchLine ? 'Editar línea de investigación' : 'Nueva línea de investigación'}>
      <ResearchLineFormFields key={researchLine?.id ?? 'new'} researchLine={researchLine} onClose={onClose} defaultType={type} onCreated={onCreated} />
    </FormDialog>
  )
}

function ResearchLineFormFields({
  researchLine,
  onClose,
  defaultType,
  onCreated,
}: {
  researchLine: ResearchLine | null
  onClose: () => void
  defaultType?: 'HRL' | 'META_2030'
  onCreated?: (researchLine: ResearchLine) => void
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
        const created = await createResearchLine.mutateAsync(payload)
        onCreated?.(created)
      }
      onClose()
    } catch (error) {
      setFormError(getResearchLineErrorMessage(error))
    }
  }

  return (
    <FormProvider {...methods}>
      <Grid as="form" columns={1} gap={4} data-slot="catalog-form" className="ex-admin__form" onSubmit={handleSubmit(onSubmit)} {...{ noValidate: true }}>
        <FormInput name="name" label="Nombre" required autoFocus
          placeholder="Inteligencia Artificial" />
        <Controller name="type" control={control} render={({ field, fieldState }) => (
          <div data-slot="field" className="ex-form-field" data-invalid={Boolean(fieldState.error)} onBlur={(event) => {
            if (!event.currentTarget.contains(event.target)) return
            const trigger = event.currentTarget.querySelector('[data-combobox-trigger]')
            // El foco del popover pertenece al control aunque esté en un portal.
            if (trigger?.getAttribute('aria-expanded') === 'true') return
            if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return
            field.onBlur()
          }}>
            {/* hrl-nativo: etiqueta del control compuesto Combobox. */}
            <label data-slot="field-label" id={`${typeId}-label`} htmlFor={typeId} className="ex-form-label">Tipo
              <span data-slot="form-required" aria-hidden="true" className="ex-form-required"> *</span>
            </label>
            <Combobox id={typeId} ref={field.ref} options={typeOptions} value={field.value} onChange={field.onChange}
              label="tipo de línea" error={fieldState.error?.message} aria-labelledby={`${typeId}-label`}
              aria-required aria-invalid={Boolean(fieldState.error)}
              aria-describedby={fieldState.error ? `${typeId}-error` : undefined} />
            <FormControlMessages id={typeId} error={fieldState.error?.message} />
          </div>
        )} />

        {formError && <FormAlert>{formError}</FormAlert>}

        <Stack direction="row" wrap justify="end" gap={2} data-slot="catalog-form-actions" className="ex-admin__form-actions">
          <Button data-slot="button" data-form-dismiss type="button" tone="plain" onClick={onClose}>Cancelar</Button>
          <Button data-slot="button" type="submit" loading={isSubmitting} loadingText="Guardar">Guardar</Button>
        </Stack>
      </Grid>
    </FormProvider>
  )
}
