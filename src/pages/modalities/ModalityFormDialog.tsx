import { useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Dialog, Stack } from '@hrl/core-ui'
import { SharedDialogBody } from '@/components/shared/ConfirmDialog'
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
}: {
  open: boolean
  onClose: () => void
  modality: Modality | null
}) {
  if (!open) return null

  return (
    <Dialog maxWidth="calc(var(--space-6) * 16)" onClose={onClose} title={modality ? 'Editar modalidad' : 'Nueva modalidad'}>
      <SharedDialogBody onClose={onClose}>
        <ModalityFormFields key={modality?.id ?? 'new'} modality={modality} onClose={onClose} />
      </SharedDialogBody>
    </Dialog>
  )
}

function ModalityFormFields({ modality, onClose }: { modality: Modality | null; onClose: () => void }) {
  const isEditing = Boolean(modality)
  const [formError, setFormError] = useState<string | null>(null)
  const createModality = useCreateModality()
  const updateModality = useUpdateModality()

  const methods = useForm<ModalityFormValues>({
    resolver: zodResolver(modalityFormSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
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
        await createModality.mutateAsync(values)
      }
      onClose()
    } catch (error) {
      setFormError(getModalityErrorMessage(error))
    }
  }

  return (
    <FormProvider {...methods}>
      {/* hrl-nativo: formulario semántico para el envío y la validación de react-hook-form. */}
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Stack gap={4}>
          <FormInput name="name" label="Nombre" required autoFocus
            placeholder="Investigación con financiamiento" />
          <FormInput name="fee" label="Costo" type="number" valueAsNumber required
            step="0.01" min="0" placeholder="150.50" />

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
