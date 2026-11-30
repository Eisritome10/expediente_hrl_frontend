import { useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/button'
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
}: {
  open: boolean
  onClose: () => void
  agreement: Agreement | null
}) {
  if (!open) return null

  return (
    <FormDialog variant="sheet" onClose={onClose} title={agreement ? 'Editar convenio' : 'Nuevo convenio'}>
      <AgreementFormFields key={agreement?.id ?? 'new'} agreement={agreement} onClose={onClose} />
    </FormDialog>
  )
}

function AgreementFormFields({ agreement, onClose }: { agreement: Agreement | null; onClose: () => void }) {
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
        await createAgreement.mutateAsync(values)
      }
      onClose()
    } catch (error) {
      setFormError(getAgreementErrorMessage(error))
    }
  }

  return (
    <FormProvider {...methods}>
      <form data-slot="catalog-form" className="grid gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <FormInput name="name" label="Nombre del convenio" required autoFocus
          placeholder="Convenio Marco Instituto Nacional de Salud - HRL" />

        {formError && <FormAlert>{formError}</FormAlert>}

        <div data-slot="catalog-form-actions" className="mt-1 flex flex-wrap justify-end gap-2 pt-4">
          <Button data-form-dismiss type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit" loading={isSubmitting}>Guardar</Button>
        </div>
      </form>
    </FormProvider>
  )
}
