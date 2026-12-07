import { Alert, Button, Grid, Icon, Stack } from '@hrl/core-ui'
import { useEffect, useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { FormDialog } from '@/components/shared/FormDialog'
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
    <FormDialog variant="dialog" size="lg" onClose={onClose} title="Vincular con perfil">
      <LinkResearcherFormFields key={user.id} user={user} onClose={onClose} />
    </FormDialog>
  )
}

function LinkResearcherFormFields({ user, onClose }: { user: User; onClose: () => void }) {
  const auth = useAuth()
  const { refreshSession } = auth
  const [formError, setFormError] = useState<string | null>(null)
  const linkResearcher = useLinkUserAsResearcher()
  const { firstName, lastName } = splitFullName(user.fullName)

  const methods = useForm<LinkResearcherFormValues>({ mode: 'onTouched', reValidateMode: 'onChange',
    resolver: zodResolver(linkResearcherFormSchema),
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
      <form data-slot="link-researcher-form" className="ex-admin__form ex-admin__user-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Stack data-slot="link-researcher-fields" gap={4} className="ex-admin__user-fields ex-admin__touch">
          <div data-slot="alert" role="status"><Alert tone="info">
            <span data-slot="alert-description">
              Se creará un investigador asociado a la cuenta <strong>{user.username}</strong> ({user.fullName});
              se mantienen su rol, correo y nombre actuales; no se genera ni envía ninguna contraseña nueva.
            </span>
          </Alert></div>

          <FormInput name="dni" label="DNI" id="dni" maxLength={8} inputMode="numeric" autoFocus
            placeholder="12345678" hint={dniHint} required
            error={errors.dni?.message ?? (isDuplicate ? dniMessage : undefined)} />

          {lookupData && (
            <div data-slot="link-researcher-success" className="ex-admin__reniec-success">
              <Icon name="sh-ok" aria-hidden="true" size={16} />
              <span>Datos obtenidos de RENIEC. Completa el teléfono si lo tienes.</span>
            </div>
          )}
          {isManualFallback && dniMessage && !isLookingUp && (
            <p data-slot="reniec-warning" role="status" className="ex-admin__reniec-warning">
              <Icon name="sh-info" aria-hidden="true" size={16} />
              <span>{dniMessage}</span>
            </p>
          )}

          <Grid data-slot="user-name-fields" gap={4} className="ex-admin__user-names">
            <FormInput name="firstName" label="Nombres" id="firstName" readOnly={namesLocked}
              placeholder={namesLocked ? 'Se completa con el DNI' : undefined} required />
            <FormInput name="lastName" label="Apellidos" id="lastName" readOnly={namesLocked}
              placeholder={namesLocked ? 'Se completa con el DNI' : undefined} required />
          </Grid>

          <FormInput name="phone" label="Teléfono" id="phone" maxLength={9} placeholder="9 dígitos (opcional)" />

          {formError && <FormAlert>{formError}</FormAlert>}

          <Stack data-slot="catalog-form-actions" direction="row" wrap justify="end" gap={2} className="ex-admin__form-actions">
            <Button data-slot="button" data-form-dismiss type="button" tone="plain" onClick={onClose}>Cancelar</Button>
            <Button data-slot="button" type="submit" loading={isSubmitting} loadingText="Guardar" disabled={!canSubmit}>Guardar</Button>
          </Stack>
        </Stack>
      </form>
    </FormProvider>
  )
}
