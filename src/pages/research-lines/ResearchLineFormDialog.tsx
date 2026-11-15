import { useState } from 'react'
import { FormProvider, useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Dialog, Stack } from '@hrl/core-ui'
import { SharedDialogBody } from '@/components/shared/ConfirmDialog'
import { FormInput } from '@/components/shared/form/FormInput'
import { FormComboboxField } from '@/components/shared/form/FormCombobox'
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
    <Dialog maxWidth="calc(var(--space-6) * 16)" onClose={onClose} title={researchLine ? 'Editar línea de investigación' : 'Nueva línea de investigación'}>
      <SharedDialogBody onClose={onClose}>
        <ResearchLineFormFields key={researchLine?.id ?? 'new'} researchLine={researchLine} onClose={onClose} defaultType={type} />
      </SharedDialogBody>
    </Dialog>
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
  const isEditing = Boolean(researchLine)
  const [formError, setFormError] = useState<string | null>(null)
  const createResearchLine = useCreateResearchLine()
  const updateResearchLine = useUpdateResearchLine()

  const methods = useForm<ResearchLineFormValues>({
    resolver: zodResolver(researchLineFormSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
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
      {/* hrl-nativo: formulario semántico para el envío y la validación de react-hook-form. */}
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Stack gap={4}>
          <FormInput name="name" label="Nombre" required autoFocus
            placeholder="Inteligencia Artificial" />
          <Controller name="type" control={control} render={({ field, fieldState }) => (
            <FormComboboxField label="Tipo" required error={fieldState.error?.message}
              controlRef={field.ref} onBlur={field.onBlur}>
              <Combobox options={typeOptions} value={field.value} onChange={field.onChange}
                label="tipo de línea" error={fieldState.error?.message} />
            </FormComboboxField>
          )} />

          {formError && <FormAlert>{formError}</FormAlert>}

          <Stack direction="row" wrap justify="end" gap={2} className="ex-catalog-form-actions">
            <Button type="button" tone="ghost" onClick={onClose}>Cancelar</Button>
            <Button type="submit" loading={isSubmitting} loadingText="Guardar">Guardar</Button>
          </Stack>
        </Stack>
      </form>
    </FormProvider>
  )
}
