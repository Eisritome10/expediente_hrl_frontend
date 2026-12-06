import { useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { FormDialog } from '@/components/shared/FormDialog'
import { FormInput } from '@/components/shared/form/FormInput'
import { FormSwitch } from '@/components/shared/form/FormSwitch'
import { FormAlert } from '@/components/shared/FormAlert'
import { useCreateRequestableDocument, useUpdateRequestableDocument } from '@/hooks/useRequestableDocuments'
import { getRequestableDocumentErrorMessage } from '@/pages/requestable-documents/requestable-document-error-messages'
import type { RequestableDocument } from '@/types/entities'

const requestableDocumentFormSchema = z.object({
  name: z.string().trim().toUpperCase()
    .min(1, 'Ingresa el nombre del documento solicitable.')
    .max(200, 'Máximo 200 caracteres.'),
  active: z.boolean(),
  order: z.number({ error: 'Ingresa un número entero entre 0 y 9999.' })
    .int('Ingresa un número entero.')
    .min(0, 'El orden debe ser mayor o igual a 0.')
    .max(9999, 'El orden debe ser menor o igual a 9999.'),
})

type RequestableDocumentFormValues = z.infer<typeof requestableDocumentFormSchema>

export function RequestableDocumentFormDialog({ open, onClose, requestableDocument }: {
  open: boolean
  onClose: () => void
  requestableDocument: RequestableDocument | null
}) {
  if (!open) return null

  return (
    <FormDialog variant="sheet" onClose={onClose}
      title={requestableDocument ? 'Editar documento solicitable' : 'Nuevo documento solicitable'}>
      <RequestableDocumentFormFields key={requestableDocument?.id ?? 'new'}
        requestableDocument={requestableDocument} onClose={onClose} />
    </FormDialog>
  )
}

function RequestableDocumentFormFields({ requestableDocument, onClose }: {
  requestableDocument: RequestableDocument | null
  onClose: () => void
}) {
  const [formError, setFormError] = useState<string | null>(null)
  const createRequestableDocument = useCreateRequestableDocument()
  const updateRequestableDocument = useUpdateRequestableDocument()
  const methods = useForm<RequestableDocumentFormValues>({
    mode: 'onTouched', reValidateMode: 'onChange',
    resolver: zodResolver(requestableDocumentFormSchema),
    defaultValues: {
      name: requestableDocument?.name ?? '',
      active: requestableDocument?.active ?? true,
      order: requestableDocument?.order ?? 0,
    },
  })
  const { handleSubmit, formState: { isSubmitting } } = methods

  const onSubmit = async (values: RequestableDocumentFormValues) => {
    setFormError(null)
    try {
      if (requestableDocument) {
        await updateRequestableDocument.mutateAsync({ id: requestableDocument.id, payload: values })
      } else {
        await createRequestableDocument.mutateAsync(values)
      }
      onClose()
    } catch (error) {
      setFormError(getRequestableDocumentErrorMessage(error))
    }
  }

  return (
    <FormProvider {...methods}>
      <form data-slot="catalog-form"
        className="grid gap-4 [&_input]:min-h-11 [&_button]:min-h-11 [&_[data-slot=form-toggle-control]]:min-h-11"
        onSubmit={handleSubmit(onSubmit)} noValidate>
        <FormInput name="name" label="Nombre" required autoFocus maxLength={200}
          placeholder="CONSENTIMIENTO INFORMADO" hint="Se guardará en mayúsculas." />
        <FormSwitch name="active" label="Activo" />
        <FormInput name="order" label="Orden" required type="number" inputMode="numeric"
          min={0} max={9999} step={1} />

        {formError && <FormAlert>{formError}</FormAlert>}

        <div data-slot="catalog-form-actions" className="mt-1 flex flex-wrap justify-end gap-2 pt-4">
          <Button data-form-dismiss type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit" loading={isSubmitting}>Guardar</Button>
        </div>
      </form>
    </FormProvider>
  )
}
