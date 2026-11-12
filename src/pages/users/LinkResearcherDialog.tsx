import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { CheckCircleIcon, InfoIcon } from '@phosphor-icons/react'
import { Dialog } from '@/components/ui/Dialog'
import { Button } from '@/components/ui/Button'
import { Input, FormField } from '@/components/ui/Input'
import { FormAlert } from '@/components/ui/FormAlert'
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
  return (
    <Dialog open={open} onClose={onClose} title="Vincular como investigador">
      {open && user && <LinkResearcherFormFields key={user.id} user={user} onClose={onClose} />}
    </Dialog>
  )
}

function LinkResearcherFormFields({ user, onClose }: { user: User; onClose: () => void }) {
  const auth = useAuth()
  const { refreshSession } = auth
  const [formError, setFormError] = useState<string | null>(null)
  const linkResearcher = useLinkUserAsResearcher()
  const { firstName, lastName } = splitFullName(user.fullName)

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<LinkResearcherFormValues>({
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
    <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className="flex items-start gap-2 rounded-lg bg-brand-50 px-3.5 py-2.5 text-sm text-brand-700">
        <InfoIcon size={18} className="shrink-0" />
        <span>
          Se creará un investigador asociado a la cuenta <strong>{user.username}</strong> ({user.fullName});
          se mantienen su rol, correo y nombre actuales; no se genera ni envía ninguna contraseña nueva.
        </span>
      </div>

      <FormField
        label="DNI"
        htmlFor="dni"
        hint={dniHint}
        error={errors.dni?.message ?? (isDuplicate ? dniMessage : undefined)}
        required
      >
        <Input
          id="dni"
          maxLength={8}
          inputMode="numeric"
          autoFocus
          placeholder="12345678"
          error={errors.dni?.message ?? (isDuplicate ? dniMessage : undefined)}
          {...register('dni')}
        />
      </FormField>

      {lookupData && (
        <p className="-mt-2 flex items-center gap-1.5 text-xs font-medium text-brand-700">
          <CheckCircleIcon size={16} weight="fill" aria-hidden />
          Datos obtenidos de RENIEC. Completa el teléfono si lo tienes.
        </p>
      )}
      {isManualFallback && dniMessage && !isLookingUp && (
        <p role="status" className="-mt-2 flex items-start gap-1.5 text-xs text-amber-700">
          <InfoIcon size={16} className="mt-px shrink-0" aria-hidden />
          {dniMessage}
        </p>
      )}

      <div className="grid grid-cols-2 gap-4">
        <FormField label="Nombres" htmlFor="firstName" error={errors.firstName?.message} required>
          <Input
            id="firstName"
            readOnly={namesLocked}
            placeholder={namesLocked ? 'Se completa con el DNI' : undefined}
            className={namesLocked ? 'bg-wash' : undefined}
            error={errors.firstName?.message}
            {...register('firstName')}
          />
        </FormField>
        <FormField label="Apellidos" htmlFor="lastName" error={errors.lastName?.message} required>
          <Input
            id="lastName"
            readOnly={namesLocked}
            placeholder={namesLocked ? 'Se completa con el DNI' : undefined}
            className={namesLocked ? 'bg-wash' : undefined}
            error={errors.lastName?.message}
            {...register('lastName')}
          />
        </FormField>
      </div>

      <FormField label="Teléfono" htmlFor="phone" error={errors.phone?.message}>
        <Input
          id="phone"
          maxLength={9}
          placeholder="9 dígitos (opcional)"
          error={errors.phone?.message}
          {...register('phone')}
        />
      </FormField>

      {formError && <FormAlert>{formError}</FormAlert>}

      <div className="mt-1 flex justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="secondary" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="submit" loading={isSubmitting} disabled={!canSubmit}>
          Guardar
        </Button>
      </div>
    </form>
  )
}
