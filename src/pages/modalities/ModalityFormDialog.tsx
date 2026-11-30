import { useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/button'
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
}: {
  open: boolean
  onClose: () => void
  modality: Modality | null
}) {
  if (!open) return null

  return (
    <FormDialog variant="sheet" onClose={onClose} title={modality ? 'Editar modalidad' : 'Nueva modalidad'}>
      <ModalityFormFields key={modality?.id ?? 'new'} modality={modality} onClose={onClose} />
    </FormDialog>
  )
}

function ModalityFormFields({ modality, onClose }: { modality: Modality | null; onClose: () => void }) {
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
        await createModality.mutateAsync(values)
      }
      onClose()
    } catch (error) {
      setFormError(getModalityErrorMessage(error))
    }
  }

  return (
    <FormProvider {...methods}>
      <form data-slot="catalog-form" className="grid gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <FormInput name="name" label="Nombre" required autoFocus
          placeholder="Investigación con financiamiento" />
        <FormInput name="fee" label="Costo" type="number" valueAsNumber required
          step="0.01" min="0" placeholder="150.50" />

        {formError && <FormAlert>{formError}</FormAlert>}

        <div data-slot="catalog-form-actions" className="mt-1 flex flex-wrap justify-end gap-2 pt-4">
          <Button data-form-dismiss type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit" loading={isSubmitting}>Guardar</Button>
        </div>
      </form>
    </FormProvider>
  )
}
