import { useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Grid, Stack } from '@hrl/core-ui'
import { FormDialog } from '@/components/shared/FormDialog'
import { FormInput } from '@/components/shared/form/FormInput'
import { FormSelect } from '@/components/shared/form/FormSelect'
import { DESTINATION_TYPES, DESTINATION_TYPE_LABELS } from '@/pages/destinations/destination-types'
import { useCreateDestination, useUpdateDestination } from '@/hooks/useDestinations'
import { destinationFormSchema, type DestinationFormValues } from '@/schemas/destination.schema'
import { getDestinationErrorMessage } from '@/pages/destinations/destination-error-messages'
import type { CreateDestinationInput, Destination, UpdateDestinationInput } from '@/types/entities'
import { FormAlert } from '@/components/shared/FormAlert'

export function DestinationFormDialog({
  open,
  onClose,
  destination,
  variant = 'sheet',
  onCreated,
}: {
  open: boolean
  onClose: () => void
  destination: Destination | null
  variant?: 'dialog' | 'sheet'
  onCreated?: (destination: Destination) => void
}) {
  if (!open) return null

  return (
    <FormDialog variant={variant} onClose={onClose} title={destination ? 'Editar destino' : 'Nuevo destino'}>
      <DestinationFormFields key={destination?.id ?? 'new'} destination={destination} onClose={onClose} onCreated={onCreated} />
    </FormDialog>
  )
}

function DestinationFormFields({
  destination,
  onClose,
  onCreated,
}: {
  destination: Destination | null
  onClose: () => void
  onCreated?: (destination: Destination) => void
}) {
  const isEditing = Boolean(destination)
  const [formError, setFormError] = useState<string | null>(null)
  const createDestination = useCreateDestination()
  const updateDestination = useUpdateDestination()

  const methods = useForm<DestinationFormValues>({ mode: 'onTouched', reValidateMode: 'onChange',
    resolver: zodResolver(destinationFormSchema),
    defaultValues: {
      description: destination?.description ?? '',
      departmentHead: destination?.departmentHead ?? '',
      type: destination?.type ?? '',
    },
  })

  const { control, handleSubmit, formState: { isSubmitting } } = methods

  const onSubmit = async (values: DestinationFormValues) => {
    setFormError(null)
    const departmentHead = values.departmentHead?.trim() ? values.departmentHead : null
    const payload: CreateDestinationInput = { description: values.description, departmentHead, type: values.type || null }
    try {
      if (isEditing && destination) {
        const updatePayload: UpdateDestinationInput = payload
        await updateDestination.mutateAsync({ id: destination.id, payload: updatePayload })
      } else {
        const created = await createDestination.mutateAsync(payload)
        onCreated?.(created)
      }
      onClose()
    } catch (error) {
      setFormError(getDestinationErrorMessage(error))
    }
  }

  return (
    <FormProvider {...methods}>
      <Grid as="form" columns={1} gap={4} data-slot="catalog-form" className="ex-admin__form" onSubmit={handleSubmit(onSubmit)} {...{ noValidate: true }}>
        <FormInput name="description" label="Descripción" required autoFocus placeholder="Comité de Ética" />
        <FormInput name="departmentHead" label="Jefe de departamento" placeholder="Dr. Juan Pérez" />
        <FormSelect control={control} name="type" id="destination-type" label="Tipo" placeholder="Sin tipo"
          options={DESTINATION_TYPES.map((value) => ({ value, label: DESTINATION_TYPE_LABELS[value] }))} />

        {formError && <FormAlert>{formError}</FormAlert>}

        <Stack direction="row" wrap justify="end" gap={2} data-slot="catalog-form-actions" className="ex-admin__form-actions">
          <Button data-slot="button" data-form-dismiss type="button" tone="plain" onClick={onClose}>Cancelar</Button>
          <Button data-slot="button" type="submit" loading={isSubmitting} loadingText="Guardar">Guardar</Button>
        </Stack>
      </Grid>
    </FormProvider>
  )
}
