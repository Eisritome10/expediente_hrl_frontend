import { useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Grid, Stack } from '@hrl/core-ui'
import { FormDialog } from '@/components/shared/FormDialog'
import { FormInput } from '@/components/shared/form/FormInput'
import { useCreateModality, useUpdateModality } from '@/hooks/useModalities'
import { modalityFormSchema, type ModalityFormValues } from '@/schemas/modality.schema'
import { getModalityErrorMessage } from '@/pages/modalities/modality-error-messages'
import type { Modality } from '@/types/entities'
import { FormAlert } from '@/components/shared/FormAlert'

export function ModalityFormDialog({
  open,
  onClose,
  modality,
  variant = 'sheet',
  onCreated,
}: {
  open: boolean
  onClose: () => void
  modality: Modality | null
  variant?: 'dialog' | 'sheet'
  onCreated?: (modality: Modality) => void
}) {
  if (!open) return null

  return (
    <FormDialog variant={variant} onClose={onClose} title={modality ? 'Editar modalidad' : 'Nueva modalidad'}>
      <ModalityFormFields key={modality?.id ?? 'new'} modality={modality} onClose={onClose} onCreated={onCreated} />
    </FormDialog>
  )
}

function ModalityFormFields({
  modality,
  onClose,
  onCreated,
}: {
  modality: Modality | null
  onClose: () => void
  onCreated?: (modality: Modality) => void
}) {
  const isEditing = Boolean(modality)
  const [formError, setFormError] = useState<string | null>(null)
  const createModality = useCreateModality()
  const updateModality = useUpdateModality()

  const methods = useForm<ModalityFormValues>({ mode: 'onTouched', reValidateMode: 'onChange',
    resolver: zodResolver(modalityFormSchema),
    defaultValues: {
      name: modality?.name ?? '',
      fee: modality?.fee ?? 0,
    },
  })

  const { handleSubmit, formState: { isSubmitting } } = methods

  const onSubmit = async (values: ModalityFormValues) => {
    setFormError(null)
    try {
      if (isEditing && modality) {
        await updateModality.mutateAsync({ id: modality.id, payload: values })
      } else {
        const created = await createModality.mutateAsync(values)
        onCreated?.(created)
      }
      onClose()
    } catch (error) {
      setFormError(getModalityErrorMessage(error))
    }
  }

  return (
    <FormProvider {...methods}>
      <Grid as="form" columns={1} gap={4} data-slot="catalog-form" className="ex-admin__form" onSubmit={handleSubmit(onSubmit)} {...{ noValidate: true }}>
        <FormInput name="name" label="Nombre" required autoFocus
          placeholder="Investigación con financiamiento" />
        <FormInput name="fee" label="Costo" type="number" valueAsNumber required
          step="0.01" min="0" placeholder="150.50" />

        {formError && <FormAlert>{formError}</FormAlert>}

        <Stack direction="row" wrap justify="end" gap={2} data-slot="catalog-form-actions" className="ex-admin__form-actions">
          <Button data-slot="button" data-form-dismiss type="button" tone="plain" onClick={onClose}>Cancelar</Button>
          <Button data-slot="button" type="submit" loading={isSubmitting} loadingText="Guardar">Guardar</Button>
        </Stack>
      </Grid>
    </FormProvider>
  )
}
