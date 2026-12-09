import { useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button, Grid, Stack } from '@hrl/core-ui'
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

export function RequestableDocumentFormDialog({
  open,
  onClose,
  requestableDocument,
  variant = 'sheet',
  onCreated,
  onUpdated,
}: {
  open: boolean
  onClose: () => void
  requestableDocument: RequestableDocument | null
  variant?: 'dialog' | 'sheet'
  onCreated?: (created: RequestableDocument) => void
  onUpdated?: (updated: RequestableDocument) => void
}) {
  if (!open) return null

  const title = requestableDocument
    ? 'Editar documento solicitable'
    : variant === 'dialog'
      ? 'Nuevo tipo de documento'
      : 'Nuevo documento solicitable'

  return (
    <FormDialog variant={variant} size="md" onClose={onClose} title={title}>
      <RequestableDocumentFormFields key={requestableDocument?.id ?? 'new'}
        requestableDocument={requestableDocument} onClose={onClose} onCreated={onCreated} onUpdated={onUpdated} />
    </FormDialog>
  )
}

function RequestableDocumentFormFields({ requestableDocument, onClose, onCreated, onUpdated }: {
  requestableDocument: RequestableDocument | null
  onClose: () => void
  onCreated?: (created: RequestableDocument) => void
  onUpdated?: (updated: RequestableDocument) => void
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
        const updated = await updateRequestableDocument.mutateAsync({ id: requestableDocument.id, payload: values })
        onUpdated?.(updated)
      } else {
        const created = await createRequestableDocument.mutateAsync(values)
        onCreated?.(created)
      }
      onClose()
    } catch (error) {
      setFormError(getRequestableDocumentErrorMessage(error))
    }
  }

  return (
    <FormProvider {...methods}>
      <Grid as="form" columns={1} gap={4} data-slot="catalog-form" className="ex-admin__form ex-admin__touch" onSubmit={handleSubmit(onSubmit)} {...{ noValidate: true }}>
        <FormInput name="name" label="Nombre" required autoFocus maxLength={200}
          placeholder="CONSENTIMIENTO INFORMADO" hint="Se guardará en mayúsculas." />
        <FormSwitch name="active" label="Activo" />
        <FormInput name="order" label="Orden" required type="number" inputMode="numeric"
          min={0} max={9999} step={1} />

        {formError && <FormAlert>{formError}</FormAlert>}

        <Stack direction="row" wrap justify="end" gap={2} data-slot="catalog-form-actions" className="ex-admin__form-actions">
          <Button data-slot="button" data-form-dismiss type="button" tone="ghost" onClick={onClose}>Cancelar</Button>
          <Button data-slot="button" type="submit" loading={isSubmitting} loadingText="Guardar">Guardar</Button>
        </Stack>
      </Grid>
    </FormProvider>
  )
}
