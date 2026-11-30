import { useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/button'
import { FormDialog } from '@/components/shared/FormDialog'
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
    <FormDialog variant="sheet" onClose={onClose} title={destination ? 'Editar destino' : 'Nuevo destino'}>
      <DestinationFormFields key={destination?.id ?? 'new'} destination={destination} onClose={onClose} />
    </FormDialog>
  )
}

function DestinationFormFields({ destination, onClose }: { destination: Destination | null; onClose: () => void }) {
  const isEditing = Boolean(destination)
  const [formError, setFormError] = useState<string | null>(null)
  const createDestination = useCreateDestination()
  const updateDestination = useUpdateDestination()

  const methods = useForm<DestinationFormValues>({ mode: 'onTouched', reValidateMode: 'onChange',
    resolver: zodResolver(destinationFormSchema),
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
      <form data-slot="catalog-form" className="grid gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <FormInput name="description" label="Descripción" required autoFocus placeholder="Comité de Ética" />
        <FormInput name="departmentHead" label="Jefe de departamento" placeholder="Dr. Juan Pérez" />

        {formError && <FormAlert>{formError}</FormAlert>}

        <div data-slot="catalog-form-actions" className="mt-1 flex flex-wrap justify-end gap-2 pt-4">
          <Button data-form-dismiss type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit" loading={isSubmitting}>Guardar</Button>
        </div>
      </form>
    </FormProvider>
  )
}
