import { useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Dialog, Stack } from '@hrl/core-ui'
import { SharedDialogBody } from '@/components/shared/ConfirmDialog'
import { FormInput } from '@/components/shared/form/FormInput'
import { useCreateDestination, useUpdateDestination } from '@/hooks/useDestinations'
import { destinationFormSchema, type DestinationFormValues } from '@/schemas/destination.schema'
import { getDestinationErrorMessage } from '@/pages/destinations/destination-error-messages'
import type { CreateDestinationInput, Destination, UpdateDestinationInput } from '@/types/entities'
import { FormAlert } from '@/components/shared/FormAlert'

export function DestinationFormDialog({
  open,
  onClose,
  destination,
}: {
  open: boolean
  onClose: () => void
  destination: Destination | null
}) {
  if (!open) return null

  return (
    <Dialog maxWidth="calc(var(--space-6) * 16)" onClose={onClose} title={destination ? 'Editar destino' : 'Nuevo destino'}>
      <SharedDialogBody onClose={onClose}>
        <DestinationFormFields key={destination?.id ?? 'new'} destination={destination} onClose={onClose} />
      </SharedDialogBody>
    </Dialog>
  )
}

function DestinationFormFields({ destination, onClose }: { destination: Destination | null; onClose: () => void }) {
  const isEditing = Boolean(destination)
  const [formError, setFormError] = useState<string | null>(null)
  const createDestination = useCreateDestination()
  const updateDestination = useUpdateDestination()

  const methods = useForm<DestinationFormValues>({
    resolver: zodResolver(destinationFormSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: {
      description: destination?.description ?? '',
      departmentHead: destination?.departmentHead ?? '',
    },
  })

  const { handleSubmit, formState: { isSubmitting } } = methods

  const onSubmit = async (values: DestinationFormValues) => {
    setFormError(null)
    const departmentHead = values.departmentHead?.trim() ? values.departmentHead : null
    const payload: CreateDestinationInput = { description: values.description, departmentHead }
    try {
      if (isEditing && destination) {
        const updatePayload: UpdateDestinationInput = payload
        await updateDestination.mutateAsync({ id: destination.id, payload: updatePayload })
      } else {
        await createDestination.mutateAsync(payload)
      }
      onClose()
    } catch (error) {
      setFormError(getDestinationErrorMessage(error))
    }
  }

  return (
    <FormProvider {...methods}>
      {/* hrl-nativo: formulario semántico para el envío y la validación de react-hook-form. */}
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Stack gap={4}>
          <FormInput name="description" label="Descripción" required autoFocus placeholder="Comité de Ética" />
          <FormInput name="departmentHead" label="Jefe de departamento" placeholder="Dr. Juan Pérez" />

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
