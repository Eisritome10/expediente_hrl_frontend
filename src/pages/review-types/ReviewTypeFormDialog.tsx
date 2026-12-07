import { useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Grid, Stack } from '@hrl/core-ui'
import { FormDialog } from '@/components/shared/FormDialog'
import { FormInput } from '@/components/shared/form/FormInput'
import { FormTextarea } from '@/components/shared/form'
import { useCreateReviewType, useUpdateReviewType } from '@/hooks/useReviewTypes'
import { reviewTypeFormSchema, type ReviewTypeFormValues } from '@/schemas/review-type.schema'
import { getReviewTypeErrorMessage } from '@/pages/review-types/review-type-error-messages'
import type { ReviewType } from '@/types/entities'
import { FormAlert } from '@/components/shared/FormAlert'

export function ReviewTypeFormDialog({
  open,
  onClose,
  reviewType,
}: {
  open: boolean
  onClose: () => void
  reviewType: ReviewType | null
}) {
  if (!open) return null

  return (
    <FormDialog variant="sheet" onClose={onClose} title={reviewType ? 'Editar tipo de revisión' : 'Nuevo tipo de revisión'}>
      <ReviewTypeFormFields key={reviewType?.id ?? 'new'} reviewType={reviewType} onClose={onClose} />
    </FormDialog>
  )
}

function ReviewTypeFormFields({ reviewType, onClose }: { reviewType: ReviewType | null; onClose: () => void }) {
  const isEditing = Boolean(reviewType)
  const [formError, setFormError] = useState<string | null>(null)
  const createReviewType = useCreateReviewType()
  const updateReviewType = useUpdateReviewType()

  const methods = useForm<ReviewTypeFormValues>({ mode: 'onTouched', reValidateMode: 'onChange',
    resolver: zodResolver(reviewTypeFormSchema),
    defaultValues: {
      name: reviewType?.name ?? '',
      description: reviewType?.description ?? '',
    },
  })

  const { handleSubmit, formState: { isSubmitting } } = methods

  const onSubmit = async (values: ReviewTypeFormValues) => {
    setFormError(null)
    try {
      if (isEditing && reviewType) {
        await updateReviewType.mutateAsync({ id: reviewType.id, payload: values })
      } else {
        await createReviewType.mutateAsync(values)
      }
      onClose()
    } catch (error) {
      setFormError(getReviewTypeErrorMessage(error))
    }
  }

  return (
    <FormProvider {...methods}>
      <Grid as="form" columns={1} gap={4} data-slot="catalog-form" className="ex-admin__form" onSubmit={handleSubmit(onSubmit)} {...{ noValidate: true }}>
        <FormInput name="name" label="Nombre del tipo de revisión" required autoFocus
          placeholder="Tipo de revisión Marco Instituto Nacional de Salud - HRL" />
        <FormTextarea name="description" label="Descripción" id="description" rows={3} control={methods.control} />

        {formError && <FormAlert>{formError}</FormAlert>}

        <Stack direction="row" wrap justify="end" gap={2} data-slot="catalog-form-actions" className="ex-admin__form-actions">
          <Button data-slot="button" data-form-dismiss type="button" tone="plain" onClick={onClose}>Cancelar</Button>
          <Button data-slot="button" type="submit" loading={isSubmitting} loadingText="Guardar">Guardar</Button>
        </Stack>
      </Grid>
    </FormProvider>
  )
}
