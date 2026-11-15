import { useEffect, useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Alert, Button, Dialog, Grid, Icon, Stack } from '@hrl/core-ui'
import { SharedDialogBody } from '@/components/shared/ConfirmDialog'
import { FormInput } from '@/components/shared/form/FormInput'
import { FormAlert } from '@/components/shared/FormAlert'
import { useAuth } from '@/hooks/useAuth'
import { useLinkUserAsResearcher, useReniecLookup } from '@/hooks/useResearchers'
import { splitFullName } from '@/lib/split-full-name'
import { linkResearcherFormSchema, type LinkResearcherFormValues } from '@/schemas/researcher.schema'
import {
  getReniecLookupMessage,
  getResearcherErrorMessage,
  isDuplicateResearcherError,
} from '@/pages/researchers/researcher-error-messages'
import type { User } from '@/types/entities'

export function LinkResearcherDialog({
  open,
  onClose,
  user,
}: {
  open: boolean
  onClose: () => void
  user: User | null
}) {
  if (!open || !user) return null

  return (
    <Dialog onClose={onClose} title="Vincular como investigador" maxWidth="calc(var(--space-6) * 16)">
      <SharedDialogBody onClose={onClose}>
        <LinkResearcherFormFields key={user.id} user={user} onClose={onClose} />
      </SharedDialogBody>
    </Dialog>
  )
}

function LinkResearcherFormFields({ user, onClose }: { user: User; onClose: () => void }) {
  const auth = useAuth()
  const { refreshSession } = auth
  const [formError, setFormError] = useState<string | null>(null)
  const linkResearcher = useLinkUserAsResearcher()
  const { firstName, lastName } = splitFullName(user.fullName)

  const methods = useForm<LinkResearcherFormValues>({
    resolver: zodResolver(linkResearcherFormSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: {
      dni: '',
      firstName,
      lastName,
      phone: '',
    },
  })
  const { handleSubmit, setValue, watch, formState: { errors, isSubmitting } } = methods

  const dni = watch('dni')
  const lookup = useReniecLookup(dni, true)
  const lookupError = lookup.isError ? lookup.error : null
  const lookupData = lookup.data
  const isDuplicate = lookupError !== null && isDuplicateResearcherError(lookupError)
  const isManualFallback = lookupError !== null && !isDuplicate
  const isLookingUp = lookup.isFetching
  const namesLocked = !isManualFallback
  const canSubmit = !isDuplicate && !isLookingUp && Boolean(lookupData || isManualFallback)

  useEffect(() => {
    setValue('firstName', firstName)
    setValue('lastName', lastName)
  }, [dni, firstName, lastName, setValue])

  useEffect(() => {
    if (!lookupData) return
    setValue('firstName', lookupData.firstName, { shouldValidate: true })
    setValue('lastName', lookupData.lastName, { shouldValidate: true })
  }, [dni, lookupData, setValue])

  const dniHint = isLookingUp
    ? 'Consultando RENIEC…'
    : lookupData || lookupError
      ? undefined
      : 'Al ingresar el DNI se completan los nombres y apellidos desde RENIEC.'
  const dniMessage = lookupError && !isLookingUp ? getReniecLookupMessage(lookupError) : undefined

  const onSubmit = async (values: LinkResearcherFormValues) => {
    if (!canSubmit) return
    setFormError(null)

    try {
      await linkResearcher.mutateAsync({
        userId: user.id,
        payload: {
          dni: values.dni,
          firstName: values.firstName,
          lastName: values.lastName,
          phone: values.phone || undefined,
        },
      })
      if (user.id === auth.user?.id) await refreshSession()
      onClose()
    } catch (error) {
      setFormError(getResearcherErrorMessage(error))
    }
  }

  return (
    <FormProvider {...methods}>
      {/* hrl-nativo: formulario semántico para el envío y la validación de react-hook-form. */}
      <form className="ex-link-researcher-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Stack gap={4}>
          <Alert tone="info">
            Se creará un investigador asociado a la cuenta <strong>{user.username}</strong> ({user.fullName});
            se mantienen su rol, correo y nombre actuales; no se genera ni envía ninguna contraseña nueva.
          </Alert>

          <FormInput name="dni" label="DNI" id="dni" maxLength={8} inputMode="numeric" autoFocus
            placeholder="12345678" hint={dniHint} required
            error={errors.dni?.message ?? (isDuplicate ? dniMessage : undefined)} />

          {lookupData && (
            <Stack direction="row" align="center" gap={2} className="ex-link-researcher-success">
              <Icon name="sh-ok" size={16} />
              <span>Datos obtenidos de RENIEC. Completa el teléfono si lo tienes.</span>
            </Stack>
          )}
          {isManualFallback && dniMessage && !isLookingUp && (
            <Stack as="p" role="status" direction="row" align="start" gap={2} className="ex-link-researcher-warning">
              <Icon name="sh-info" size={16} />
              <span>{dniMessage}</span>
            </Stack>
          )}

          <Grid columns={2} gap={4}>
            <FormInput name="firstName" label="Nombres" id="firstName" readOnly={namesLocked}
              placeholder={namesLocked ? 'Se completa con el DNI' : undefined} required />
            <FormInput name="lastName" label="Apellidos" id="lastName" readOnly={namesLocked}
              placeholder={namesLocked ? 'Se completa con el DNI' : undefined} required />
          </Grid>

          <FormInput name="phone" label="Teléfono" id="phone" maxLength={9} placeholder="9 dígitos (opcional)" />

          {formError && <FormAlert>{formError}</FormAlert>}

          <Stack direction="row" wrap justify="end" gap={2} className="ex-catalog-form-actions">
            <Button type="button" tone="ghost" onClick={onClose}>Cancelar</Button>
            <Button type="submit" loading={isSubmitting} loadingText="Guardar" disabled={!canSubmit}>Guardar</Button>
          </Stack>
        </Stack>
      </form>
    </FormProvider>
  )
}
