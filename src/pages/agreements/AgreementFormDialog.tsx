import { useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Dialog, Stack } from '@hrl/core-ui'
import { SharedDialogBody } from '@/components/shared/ConfirmDialog'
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
}: {
  open: boolean
  onClose: () => void
  agreement: Agreement | null
}) {
  if (!open) return null

  return (
    <Dialog maxWidth="calc(var(--space-6) * 16)" onClose={onClose} title={agreement ? 'Editar convenio' : 'Nuevo convenio'}>
      <SharedDialogBody onClose={onClose}>
        <AgreementFormFields key={agreement?.id ?? 'new'} agreement={agreement} onClose={onClose} />
      </SharedDialogBody>
    </Dialog>
  )
}

function AgreementFormFields({ agreement, onClose }: { agreement: Agreement | null; onClose: () => void }) {
  const isEditing = Boolean(agreement)
  const [formError, setFormError] = useState<string | null>(null)
  const createAgreement = useCreateAgreement()
  const updateAgreement = useUpdateAgreement()

  const methods = useForm<AgreementFormValues>({
    resolver: zodResolver(agreementFormSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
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
        await createAgreement.mutateAsync(values)
      }
      onClose()
    } catch (error) {
      setFormError(getAgreementErrorMessage(error))
    }
  }

  return (
    <FormProvider {...methods}>
      {/* hrl-nativo: formulario semántico para el envío y la validación de react-hook-form. */}
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Stack gap={4}>
          <FormInput name="name" label="Nombre del convenio" required autoFocus
            placeholder="Convenio Marco Instituto Nacional de Salud - HRL" />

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
