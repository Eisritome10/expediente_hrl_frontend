import { useEffect, useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { CheckCircle2, Info } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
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
      <form data-slot="link-researcher-form" className="[&_input[readonly]]:bg-muted [&_input[readonly]]:text-muted-foreground [&_input[id=dni]]:font-mono [&_input[id=dni]]:tabular-nums" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div data-slot="link-researcher-fields" className="flex flex-col gap-4">
          <Alert role="status">
            <AlertDescription className="block">
              Se creará un investigador asociado a la cuenta <strong>{user.username}</strong> ({user.fullName});
              se mantienen su rol, correo y nombre actuales; no se genera ni envía ninguna contraseña nueva.
            </AlertDescription>
          </Alert>

          <FormInput name="dni" label="DNI" id="dni" maxLength={8} inputMode="numeric" autoFocus
            placeholder="12345678" hint={dniHint} required
            error={errors.dni?.message ?? (isDuplicate ? dniMessage : undefined)} />

          {lookupData && (
            <div data-slot="link-researcher-success" className="flex items-center gap-2 text-[11px] font-medium text-success-foreground">
              <CheckCircle2 aria-hidden="true" className="size-4 shrink-0" />
              <span>Datos obtenidos de RENIEC. Completa el teléfono si lo tienes.</span>
            </div>
          )}
          {isManualFallback && dniMessage && !isLookingUp && (
            <p data-slot="reniec-warning" role="status" className="m-0 flex items-start gap-2 text-[11px] text-warning-foreground">
              <Info aria-hidden="true" className="size-4 shrink-0" />
              <span>{dniMessage}</span>
            </p>
          )}

          <div data-slot="user-name-fields" className="grid grid-cols-1 gap-4 sm:grid-cols-2 [&>*]:min-w-0">
            <FormInput name="firstName" label="Nombres" id="firstName" readOnly={namesLocked}
              placeholder={namesLocked ? 'Se completa con el DNI' : undefined} required />
            <FormInput name="lastName" label="Apellidos" id="lastName" readOnly={namesLocked}
              placeholder={namesLocked ? 'Se completa con el DNI' : undefined} required />
          </div>

          <FormInput name="phone" label="Teléfono" id="phone" maxLength={9} placeholder="9 dígitos (opcional)" />

          {formError && <FormAlert>{formError}</FormAlert>}

          <div data-slot="catalog-form-actions" className="mt-1 flex flex-wrap justify-end gap-2 pt-4">
            <Button data-form-dismiss type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
            <Button type="submit" loading={isSubmitting} disabled={!canSubmit}>Guardar</Button>
          </div>
        </div>
      </form>
    </FormProvider>
  )
}
