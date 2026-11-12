import { useEffect, useState } from 'react'
import { CheckCircleIcon, InfoIcon } from '@phosphor-icons/react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Dialog } from '@/components/ui/Dialog'
import { Button } from '@/components/ui/Button'
import { Combobox, type ComboboxOption } from '@/components/ui/Combobox'
import { Input, FormField } from '@/components/ui/Input'
import { Switch } from '@/components/ui/Switch'
import { FormAlert } from '@/components/ui/FormAlert'
import { useCreateUser, useUpdateUser } from '@/hooks/useUsers'
import { useReniecLookup, useResearcher } from '@/hooks/useResearchers'
import {
  userCreateFormSchema,
  userEditPersonFormSchema,
  userEditLegacyFormSchema,
  type UserCreateFormValues,
  type UserEditPersonFormValues,
  type UserEditLegacyFormValues,
} from '@/schemas/user.schema'
import { getUserErrorMessage } from '@/pages/users/user-error-messages'
import { ASSIGNABLE_USER_ROLES, USER_ROLE_LABELS } from '@/pages/users/user-roles'
import {
  getReniecLookupMessage,
  isDuplicateResearcherError,
} from '@/pages/researchers/researcher-error-messages'
import type { Researcher, User } from '@/types/entities'

export function UserFormDialog({
  open,
  onClose,
  user,
}: {
  open: boolean
  onClose: () => void
  user: User | null
}) {
  return (
    <Dialog open={open} onClose={onClose} title={user ? 'Editar usuario' : 'Nuevo usuario'}>
      {open && (user ? (
        user.personId ? (
          <UserEditPerson key={user.id} user={user} onClose={onClose} />
        ) : (
          <UserEditLegacyFields key={user.id} user={user} onClose={onClose} />
        )
      ) : (
        <UserCreateFields onClose={onClose} />
      ))}
    </Dialog>
  )
}

function userRoleComboboxOptions(includeResearcher = true): ComboboxOption[] {
  return [
    ...ASSIGNABLE_USER_ROLES.map((role) => ({ id: role, label: USER_ROLE_LABELS[role] })),
    ...(includeResearcher
      ? [{ id: 'NONE', label: 'Solo investigador (sin acceso al panel)' }]
      : []),
  ]
}

function FormActions({ onClose, isSubmitting, disabled = false }: {
  onClose: () => void
  isSubmitting: boolean
  disabled?: boolean
}) {
  return (
    <div className="mt-1 flex justify-end gap-2 border-t border-border pt-4">
      <Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button>
      <Button type="submit" loading={isSubmitting} disabled={disabled}>Guardar</Button>
    </div>
  )
}

function UserCreateFields({ onClose }: { onClose: () => void }) {
  const [formError, setFormError] = useState<string | null>(null)
  const createUser = useCreateUser()
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<UserCreateFormValues>({
    resolver: zodResolver(userCreateFormSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: {
      dni: '', firstName: '', lastName: '', email: '', phone: '', role: 'OADI_USER', status: 'ACTIVE',
    },
  })

  const status = useWatch({ control, name: 'status' })
  const dni = useWatch({ control, name: 'dni' })
  const lookup = useReniecLookup(dni, true)
  const lookupError = lookup.isError ? lookup.error : null
  const lookupData = lookup.data
  const isDuplicate = lookupError !== null && isDuplicateResearcherError(lookupError)
  const isManualFallback = lookupError !== null && !isDuplicate
  const isLookingUp = lookup.isFetching
  const namesLocked = !isManualFallback
  const canSubmit = !isDuplicate && !isLookingUp && Boolean(lookupData || isManualFallback)

  useEffect(() => {
    setValue('firstName', '')
    setValue('lastName', '')
  }, [dni, setValue])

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

  const onSubmit = async (values: UserCreateFormValues) => {
    if (!canSubmit) return
    setFormError(null)
    try {
      await createUser.mutateAsync({
        dni: values.dni,
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email.trim(),
        phone: values.phone || undefined,
        role: values.role === 'NONE' ? null : values.role,
        status: values.status,
      })
      onClose()
    } catch (error) {
      setFormError(getUserErrorMessage(error))
    }
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
      <FormField
        label="Rol"
        htmlFor="role"
        hint="El rol OADI permite acceder al panel. Solo investigador permite consultar sus propios protocolos."
        error={errors.role?.message}
        required
      >
        <Controller
          control={control}
          name="role"
          render={({ field }) => (
            <Combobox
              label="rol"
              options={userRoleComboboxOptions()}
              value={field.value ?? ''}
              onChange={field.onChange}
              placeholder="Selecciona un rol"
              error={errors.role?.message}
            />
          )}
        />
      </FormField>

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
          placeholder="12345678"
          error={errors.dni?.message ?? (isDuplicate ? dniMessage : undefined)}
          {...register('dni')}
        />
      </FormField>

      {lookupData && (
        <p className="-mt-2 flex items-center gap-1.5 text-xs font-medium text-brand-700">
          <CheckCircleIcon size={16} weight="fill" aria-hidden />
          Datos obtenidos de RENIEC. Completa el correo (obligatorio) y el teléfono si lo tienes.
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

      <FormField
        label="Correo electrónico"
        htmlFor="email"
        hint="Será también el usuario con el que inicia sesión."
        error={errors.email?.message}
        required
      >
        <Input id="email" type="email" placeholder="jperez@ejemplo.com" error={errors.email?.message} {...register('email')} />
      </FormField>
      <FormField label="Teléfono" htmlFor="phone" error={errors.phone?.message}>
        <Input id="phone" maxLength={9} inputMode="numeric" placeholder="9 dígitos (opcional)" error={errors.phone?.message} {...register('phone')} />
      </FormField>

      <div className="flex items-start gap-2 rounded-lg bg-brand-50 px-3.5 py-2.5 text-sm text-brand-700">
        <InfoIcon size={18} className="shrink-0" />
        <span>Se enviará una contraseña temporal por correo, que deberá cambiar en su primer ingreso.</span>
      </div>
      <Switch
        checked={status === 'ACTIVE'}
        onChange={(checked) => setValue('status', checked ? 'ACTIVE' : 'INACTIVE')}
        label="Cuenta activa"
        description="Permite iniciar sesión en el sistema."
      />
      {formError && <FormAlert>{formError}</FormAlert>}
      <FormActions onClose={onClose} isSubmitting={isSubmitting} disabled={!canSubmit} />
    </form>
  )
}

function UserEditPerson({ user, onClose }: { user: User; onClose: () => void }) {
  const person = useResearcher(user.personId ?? null)

  if (!person.data || person.isError) {
    return (
      <div className="flex flex-col gap-4">
        {person.isError ? (
          <>
            <FormAlert>{getUserErrorMessage(person.error)}</FormAlert>
            <Button variant="secondary" onClick={() => void person.refetch()} loading={person.isFetching}>
              Reintentar
            </Button>
          </>
        ) : (
          <p role="status" className="text-sm text-text-muted">Cargando datos personales…</p>
        )}
        <Button variant="secondary" onClick={onClose}>Cancelar</Button>
      </div>
    )
  }

  return <UserEditPersonFields user={user} person={person.data} onClose={onClose} />
}

function UserEditPersonFields({ user, person, onClose }: { user: User; person: Researcher; onClose: () => void }) {
  const [formError, setFormError] = useState<string | null>(null)
  const updateUser = useUpdateUser()
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<UserEditPersonFormValues>({
    resolver: zodResolver(userEditPersonFormSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: {
      firstName: person.firstName,
      lastName: person.lastName,
      phone: person.phone ?? '',
      role: user.role ?? 'NONE',
      status: user.status,
    },
  })
  const status = useWatch({ control, name: 'status' })

  const onSubmit = async (values: UserEditPersonFormValues) => {
    setFormError(null)
    try {
      await updateUser.mutateAsync({
        id: user.id,
        payload: {
          firstName: values.firstName,
          lastName: values.lastName,
          phone: values.phone || null,
          role: values.role === 'NONE' ? null : values.role,
          status: values.status,
        },
      })
      onClose()
    } catch (error) {
      setFormError(getUserErrorMessage(error))
    }
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className="grid grid-cols-2 gap-4">
        <FormField label="Nombres" htmlFor="firstName" error={errors.firstName?.message} required>
          <Input id="firstName" autoFocus error={errors.firstName?.message} {...register('firstName')} />
        </FormField>
        <FormField label="Apellidos" htmlFor="lastName" error={errors.lastName?.message} required>
          <Input id="lastName" error={errors.lastName?.message} {...register('lastName')} />
        </FormField>
      </div>
      <FormField label="Teléfono" htmlFor="phone" error={errors.phone?.message}>
        <Input id="phone" maxLength={9} inputMode="numeric" placeholder="9 dígitos (opcional)" error={errors.phone?.message} {...register('phone')} />
      </FormField>
      <FormField label="Correo electrónico" htmlFor="email" hint="El usuario cambia su correo desde Ajustes.">
        <Input id="email" type="email" readOnly className="bg-wash" value={user.email} />
      </FormField>
      <FormField label="Rol" htmlFor="role" error={errors.role?.message} required>
        <Controller
          control={control}
          name="role"
          render={({ field }) => (
            <Combobox
              label="rol"
              options={userRoleComboboxOptions()}
              value={field.value ?? ''}
              onChange={field.onChange}
              placeholder="Selecciona un rol"
              error={errors.role?.message}
            />
          )}
        />
      </FormField>
      <Switch
        checked={status === 'ACTIVE'}
        onChange={(checked) => setValue('status', checked ? 'ACTIVE' : 'INACTIVE')}
        label="Cuenta activa"
        description="Permite iniciar sesión en el sistema."
      />
      {formError && <FormAlert>{formError}</FormAlert>}
      <FormActions onClose={onClose} isSubmitting={isSubmitting} />
    </form>
  )
}

function UserEditLegacyFields({ user, onClose }: { user: User; onClose: () => void }) {
  const [formError, setFormError] = useState<string | null>(null)
  const updateUser = useUpdateUser()
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<UserEditLegacyFormValues>({
    resolver: zodResolver(userEditLegacyFormSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: { fullName: user.fullName, email: user.email, role: user.role ?? undefined, status: user.status },
  })
  const status = useWatch({ control, name: 'status' })

  const onSubmit = async (values: UserEditLegacyFormValues) => {
    setFormError(null)
    try {
      await updateUser.mutateAsync({
        id: user.id,
        payload: { fullName: values.fullName.trim(), email: values.email.trim(), role: values.role, status: values.status },
      })
      onClose()
    } catch (error) {
      setFormError(getUserErrorMessage(error))
    }
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
      <FormField label="Nombre completo" htmlFor="fullName" error={errors.fullName?.message} required>
        <Input id="fullName" autoFocus placeholder="Juan Pérez" error={errors.fullName?.message} {...register('fullName')} />
      </FormField>
      <FormField label="Correo electrónico" htmlFor="email" error={errors.email?.message} required>
        <Input id="email" type="email" placeholder="jperez@ejemplo.com" error={errors.email?.message} {...register('email')} />
      </FormField>
      <FormField label="Rol" htmlFor="role" error={errors.role?.message} required>
        <Controller
          control={control}
          name="role"
          render={({ field }) => (
            <Combobox
              label="rol"
              options={userRoleComboboxOptions(false)}
              value={field.value ?? ''}
              onChange={field.onChange}
              placeholder="Selecciona un rol"
              error={errors.role?.message}
            />
          )}
        />
      </FormField>
      <Switch
        checked={status === 'ACTIVE'}
        onChange={(checked) => setValue('status', checked ? 'ACTIVE' : 'INACTIVE')}
        label="Cuenta activa"
        description="Permite iniciar sesión en el sistema."
      />
      {formError && <FormAlert>{formError}</FormAlert>}
      <FormActions onClose={onClose} isSubmitting={isSubmitting} />
    </form>
  )
}
