import { useEffect, useState } from 'react'
import { Alert, Button, Dialog, Grid, Icon, Input, Stack, Switch } from '@hrl/core-ui'
import { Controller, FormProvider, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { type ComboboxOption } from '@/components/shared/Combobox'
import { MultiCombobox } from '@/components/shared/MultiCombobox'
import { SharedDialogBody } from '@/components/shared/ConfirmDialog'
import { FormInput, FormKitControl } from '@/components/shared/form/FormInput'
import { FormComboboxField } from '@/components/shared/form/FormCombobox'
import { FormAlert } from '@/components/shared/FormAlert'
import { useCreateUser, useUpdateUser } from '@/hooks/useUsers'
import { useAuth } from '@/hooks/useAuth'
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
import { ASSIGNABLE_USER_ROLES, USER_ROLE_DESCRIPTIONS, USER_ROLE_LABELS } from '@/pages/users/user-roles'
import {
  getReniecLookupMessage,
  isDuplicateResearcherError,
} from '@/pages/researchers/researcher-error-messages'
import type { Researcher, User } from '@/types/entities'

export function UserFormDialog({
  open,
  onClose,
  user,
  researcherOnly = false,
}: {
  open: boolean
  onClose: () => void
  user: User | null
  researcherOnly?: boolean
}) {
  if (!open) return null

  return (
    <Dialog maxWidth="calc(var(--space-6) * 16)" onClose={onClose} title={user ? 'Editar usuario' : researcherOnly ? 'Nuevo investigador' : 'Nuevo usuario'}>
      <SharedDialogBody onClose={onClose}>
        {user ? (
          user.profileId ? (
            <UserEditPerson key={user.id} user={user} onClose={onClose} />
          ) : (
            <UserEditLegacyFields key={user.id} user={user} onClose={onClose} />
          )
        ) : (
          <UserCreateFields onClose={onClose} researcherOnly={researcherOnly} />
        )}
      </SharedDialogBody>
    </Dialog>
  )
}

function userRoleComboboxOptions(): ComboboxOption[] {
  return ASSIGNABLE_USER_ROLES.map((role) => ({ id: role, label: USER_ROLE_LABELS[role], meta: USER_ROLE_DESCRIPTIONS[role] }))
}

function FormActions({ onClose, isSubmitting, disabled = false }: {
  onClose: () => void
  isSubmitting: boolean
  disabled?: boolean
}) {
  return (
    <Stack direction="row" wrap justify="end" gap={2} className="ex-catalog-form-actions">
      <Button type="button" tone="ghost" onClick={onClose}>Cancelar</Button>
      <Button type="submit" loading={isSubmitting} loadingText="Guardar" disabled={disabled}>Guardar</Button>
    </Stack>
  )
}

function UserCreateFields({ onClose, researcherOnly }: { onClose: () => void; researcherOnly: boolean }) {
  const { user: currentUser } = useAuth()
  const [formError, setFormError] = useState<string | null>(null)
  const createUser = useCreateUser()
  const methods = useForm<UserCreateFormValues>({
    resolver: zodResolver(userCreateFormSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: {
      dni: '', firstName: '', lastName: '', email: '', phone: '', roles: researcherOnly ? ['INVESTIGADOR'] : [], status: 'ACTIVE',
    },
  })

  const { control, handleSubmit, setValue, formState: { errors, isSubmitting } } = methods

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
        role: null,
        roles: researcherOnly ? ['INVESTIGADOR'] : values.roles,
        status: researcherOnly ? 'ACTIVE' : values.status,
      })
      onClose()
    } catch (error) {
      setFormError(getUserErrorMessage(error))
    }
  }

  return (
    <FormProvider {...methods}>
      {/* hrl-nativo: formulario semantico para envio y validacion de react-hook-form. */}
      <form className="ex-user-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Stack gap={4}>
          {!researcherOnly && <Controller
            control={control}
            name="roles"
            render={({ field }) => (
              <FormComboboxField id="roles" label="Roles" required error={errors.roles?.message}
                hint="Selecciona uno o más roles." controlRef={field.ref} onBlur={field.onBlur}>
                <MultiCombobox label="roles" options={currentUser?.role === 'ADMIN' ? userRoleComboboxOptions().filter((option) => option.id === 'INVESTIGADOR') : userRoleComboboxOptions()} value={field.value ?? []}
                  onChange={field.onChange} placeholder="Agregar rol" />
              </FormComboboxField>
            )}
          />}

          <FormInput name="dni" label="DNI" hint={dniHint} error={errors.dni?.message ?? (isDuplicate ? dniMessage : undefined)} required
            id="dni"
            maxLength={8}
            inputMode="numeric"
            placeholder="12345678" />

          {lookupData && (
            <Stack as="p" direction="row" align="center" gap={2} className="ex-user-form-success">
              <Icon name="sh-ok" size={16} />
              Datos obtenidos de RENIEC. Completa el correo (obligatorio) y el teléfono si lo tienes.
            </Stack>
          )}
          {isManualFallback && dniMessage && !isLookingUp && (
            <Stack as="p" role="status" direction="row" align="start" gap={2} className="ex-user-form-warning">
              <Icon name="sh-info" size={16} />
              {dniMessage}
            </Stack>
          )}

          <Grid columns={2} gap={4}>
            <FormInput name="firstName" label="Nombres" error={errors.firstName?.message} required
              id="firstName"
              readOnly={namesLocked}
              placeholder={namesLocked ? 'Se completa con el DNI' : undefined} />
            <FormInput name="lastName" label="Apellidos" error={errors.lastName?.message} required
              id="lastName"
              readOnly={namesLocked}
              placeholder={namesLocked ? 'Se completa con el DNI' : undefined} />
          </Grid>

          <FormInput name="email" label="Correo electrónico" hint="Será también el usuario con el que inicia sesión." error={errors.email?.message} required id="email" type="email" placeholder="jperez@ejemplo.com" />
          <FormInput name="phone" label="Teléfono" error={errors.phone?.message} id="phone" maxLength={9} inputMode="numeric" placeholder="9 dígitos (opcional)" />

          <Alert tone="info">
            Se enviará una contraseña temporal por correo, que deberá cambiar en su primer ingreso.
          </Alert>
          {!researcherOnly && <Switch
            checked={status === 'ACTIVE'}
            onChange={(checked) => setValue('status', checked ? 'ACTIVE' : 'INACTIVE')}
            label="Cuenta activa"
            description="Permite iniciar sesión en el sistema."
          />}
          {formError && <FormAlert>{formError}</FormAlert>}
          <FormActions onClose={onClose} isSubmitting={isSubmitting} disabled={!canSubmit} />
        </Stack>
      </form>
    </FormProvider>
  )
}

function UserEditPerson({ user, onClose }: { user: User; onClose: () => void }) {
  const person = useResearcher(user.profileId ?? null)

  if (!person.data || person.isError) {
    return (
      <Stack gap={4}>
        {person.isError ? (
          <>
            <FormAlert>{getUserErrorMessage(person.error)}</FormAlert>
            <Button tone="ghost" onClick={() => void person.refetch()} loading={person.isFetching}>
              Reintentar
            </Button>
          </>
        ) : (
          <Stack as="p" role="status" className="ex-user-form-loading">Cargando datos personales…</Stack>
        )}
        <Button tone="ghost" onClick={onClose}>Cancelar</Button>
      </Stack>
    )
  }

  return <UserEditPersonFields user={user} person={person.data} onClose={onClose} />
}

function UserEditPersonFields({ user, person, onClose }: { user: User; person: Researcher; onClose: () => void }) {
  const [formError, setFormError] = useState<string | null>(null)
  const updateUser = useUpdateUser()
  const methods = useForm<UserEditPersonFormValues>({
    resolver: zodResolver(userEditPersonFormSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: {
      firstName: person.firstName,
      lastName: person.lastName,
      phone: person.phone ?? '',
      roles: user.roles?.length ? user.roles : user.role ? [user.role] : ['INVESTIGADOR'],
      status: user.status,
    },
  })
  const { control, handleSubmit, setValue, formState: { errors, isSubmitting } } = methods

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
          roles: values.roles,
          status: values.status,
        },
      })
      onClose()
    } catch (error) {
      setFormError(getUserErrorMessage(error))
    }
  }

  return (
    <FormProvider {...methods}>
      {/* hrl-nativo: formulario semantico para envio y validacion de react-hook-form. */}
      <form className="ex-user-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Stack gap={4}>
          <Grid columns={2} gap={4}>
            <FormInput name="firstName" label="Nombres" error={errors.firstName?.message} required id="firstName" autoFocus />
            <FormInput name="lastName" label="Apellidos" error={errors.lastName?.message} required id="lastName" />
          </Grid>
          <FormInput name="phone" label="Teléfono" error={errors.phone?.message} id="phone" maxLength={9} inputMode="numeric" placeholder="9 dígitos (opcional)" />
          <FormKitControl controlRef={() => { }} onBlur={() => { }}
            attributes={{ id: 'email', type: 'email', readonly: true }}>
            <Input label="Correo electrónico" hint="El usuario cambia su correo desde Ajustes." value={user.email} />
          </FormKitControl>
          <Controller
            control={control}
            name="roles"
            render={({ field }) => (
              <FormComboboxField id="roles" label="Roles" required error={errors.roles?.message}
                hint="Selecciona uno o más roles." controlRef={field.ref} onBlur={field.onBlur}>
                <MultiCombobox label="roles" options={userRoleComboboxOptions()} value={field.value ?? []}
                  onChange={(roles) => field.onChange(user.roles?.includes('INVESTIGADOR') && !roles.includes('INVESTIGADOR') ? [...roles, 'INVESTIGADOR'] : roles)} placeholder="Agregar rol" />
              </FormComboboxField>
            )}
          />
          <Switch
            checked={status === 'ACTIVE'}
            onChange={(checked) => setValue('status', checked ? 'ACTIVE' : 'INACTIVE')}
            label="Cuenta activa"
            description="Permite iniciar sesión en el sistema."
          />
          {formError && <FormAlert>{formError}</FormAlert>}
          <FormActions onClose={onClose} isSubmitting={isSubmitting} />
        </Stack>
      </form>
    </FormProvider>
  )
}

function UserEditLegacyFields({ user, onClose }: { user: User; onClose: () => void }) {
  const [formError, setFormError] = useState<string | null>(null)
  const updateUser = useUpdateUser()
  const methods = useForm<UserEditLegacyFormValues>({
    resolver: zodResolver(userEditLegacyFormSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: { fullName: user.fullName, email: user.email, roles: user.roles?.length ? user.roles : user.role ? [user.role] : ['INVESTIGADOR'], status: user.status },
  })
  const { control, handleSubmit, setValue, formState: { errors, isSubmitting } } = methods

  const status = useWatch({ control, name: 'status' })

  const onSubmit = async (values: UserEditLegacyFormValues) => {
    setFormError(null)
    try {
      await updateUser.mutateAsync({
        id: user.id,
        payload: { fullName: values.fullName.trim(), email: values.email.trim(), roles: values.roles, status: values.status },
      })
      onClose()
    } catch (error) {
      setFormError(getUserErrorMessage(error))
    }
  }

  return (
    <FormProvider {...methods}>
      {/* hrl-nativo: formulario semantico para envio y validacion de react-hook-form. */}
      <form className="ex-user-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Stack gap={4}>
          <FormInput name="fullName" label="Nombre completo" error={errors.fullName?.message} required id="fullName" autoFocus placeholder="Juan Pérez" />
          <FormInput name="email" label="Correo electrónico" error={errors.email?.message} required id="email" type="email" placeholder="jperez@ejemplo.com" />
          <Controller
            control={control}
            name="roles"
            render={({ field }) => (
              <FormComboboxField id="roles" label="Roles" required error={errors.roles?.message}
                hint="Selecciona uno o más roles." controlRef={field.ref} onBlur={field.onBlur}>
                <MultiCombobox label="roles" options={userRoleComboboxOptions()} value={field.value ?? []}
                  onChange={(roles) => field.onChange(user.roles?.includes('INVESTIGADOR') && !roles.includes('INVESTIGADOR') ? [...roles, 'INVESTIGADOR'] : roles)} placeholder="Agregar rol" />
              </FormComboboxField>
            )}
          />
          <Switch
            checked={status === 'ACTIVE'}
            onChange={(checked) => setValue('status', checked ? 'ACTIVE' : 'INACTIVE')}
            label="Cuenta activa"
            description="Permite iniciar sesión en el sistema."
          />
          {formError && <FormAlert>{formError}</FormAlert>}
          <FormActions onClose={onClose} isSubmitting={isSubmitting} />
        </Stack>
      </form>
    </FormProvider>
  )
}
