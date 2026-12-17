import { useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Grid, Stack } from '@hrl/core-ui'
import { FormDialog } from '@/components/shared/FormDialog'
import { FormInput } from '@/components/shared/form/FormInput'
import { useCreateAgreement, useUpdateAgreement } from '@/hooks/useAgreements'
import { agreementFormSchema, type AgreementFormValues } from '@/schemas/agreement.schema'
import { getAgreementErrorMessage } from '@/pages/agreements/agreement-error-messages'
import type { Agreement } from '@/types/entities'
import { FormAlert } from '@/components/shared/FormAlert'

export function AgreementFormDialog({
  open,
  onClose,
  agreement,
  variant = 'sheet',
  onCreated,
}: {
  open: boolean
  onClose: () => void
  agreement: Agreement | null
  variant?: 'dialog' | 'sheet'
  onCreated?: (agreement: Agreement) => void
}) {
  if (!open) return null

  return (
    <FormDialog variant={variant} onClose={onClose} title={agreement ? 'Editar convenio' : 'Nuevo convenio'}>
      <AgreementFormFields key={agreement?.id ?? 'new'} agreement={agreement} onClose={onClose} onCreated={onCreated} />
    </FormDialog>
  )
}

function AgreementFormFields({
  agreement,
  onClose,
  onCreated,
}: {
  agreement: Agreement | null
  onClose: () => void
  onCreated?: (agreement: Agreement) => void
}) {
  const isEditing = Boolean(agreement)
  const [formError, setFormError] = useState<string | null>(null)
  const createAgreement = useCreateAgreement()
  const updateAgreement = useUpdateAgreement()

  const methods = useForm<AgreementFormValues>({ mode: 'onTouched', reValidateMode: 'onChange',
    resolver: zodResolver(agreementFormSchema),
    defaultValues: {
      name: agreement?.name ?? '',
    },
  })

  const { handleSubmit, formState: { isSubmitting } } = methods

  const onSubmit = async (values: AgreementFormValues) => {
    setFormError(null)
    try {
      if (isEditing && agreement) {
        await updateAgreement.mutateAsync({ id: agreement.id, payload: values })
      } else {
        const created = await createAgreement.mutateAsync(values)
        onCreated?.(created)
      }
      onClose()
    } catch (error) {
      setFormError(getAgreementErrorMessage(error))
    }
  }

  return (
    <FormProvider {...methods}>
      <Grid as="form" columns={1} gap={4} data-slot="catalog-form" className="ex-admin__form" onSubmit={handleSubmit(onSubmit)} {...{ noValidate: true }}>
        <FormInput name="name" label="Nombre del convenio" required autoFocus
          placeholder="Convenio Marco Instituto Nacional de Salud - HRL" />

        {formError && <FormAlert>{formError}</FormAlert>}

        <Stack direction="row" wrap justify="end" gap={2} data-slot="catalog-form-actions" className="ex-admin__form-actions">
          <Button data-slot="button" data-form-dismiss type="button" tone="plain" onClick={onClose}>Cancelar</Button>
          <Button data-slot="button" type="submit" loading={isSubmitting} loadingText="Guardar">Guardar</Button>
        </Stack>
      </Grid>
    </FormProvider>
  )
}
