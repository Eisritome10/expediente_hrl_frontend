import { Alert, Button, Grid, Icon, Stack, Skeleton, Switch } from '@hrl/core-ui'
import { useEffect, useState } from 'react'
import { FormDialog } from '@/components/shared/FormDialog'
import { Controller, FormProvider, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { type ComboboxOption } from '@/components/shared/Combobox'
import { MultiCombobox } from '@/components/shared/MultiCombobox'
import { FormInput, FormKitControl } from '@/components/shared/form/FormInput'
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
  onCreated,
}: {
  open: boolean
  onClose: () => void
  user: User | null
  researcherOnly?: boolean
  onCreated?: (user: User) => void
}) {
  if (!open) return null

  return (
    <FormDialog variant="dialog" size="lg" onClose={onClose} title={user ? 'Editar usuario' : researcherOnly ? 'Nuevo investigador' : 'Nuevo usuario'}>
      {user ? (
        user.profileId ? (
          <UserEditPerson key={user.id} user={user} onClose={onClose} />
        ) : (
          <UserEditLegacyFields key={user.id} user={user} onClose={onClose} />
        )
      ) : (
        <UserCreateFields onClose={onClose} researcherOnly={researcherOnly} onCreated={onCreated} />
      )}
    </FormDialog>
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
    <Stack data-slot="catalog-form-actions" direction="row" wrap justify="end" gap={2} className="ex-admin__form-actions">
      <Button data-slot="button" data-form-dismiss type="button" tone="ghost" onClick={onClose}>Cancelar</Button>
      <Button data-slot="button" type="submit" loading={isSubmitting} loadingText="Guardar" disabled={disabled}>Guardar</Button>
    </Stack>
  )
}

function UserCreateFields({
  onClose,
  researcherOnly,
  onCreated,
}: {
  onClose: () => void
  researcherOnly: boolean
  onCreated?: (user: User) => void
}) {
  const { user: currentUser } = useAuth()
  const [formError, setFormError] = useState<string | null>(null)
  const createUser = useCreateUser()
  const methods = useForm<UserCreateFormValues>({ mode: 'onTouched', reValidateMode: 'onChange',
    resolver: zodResolver(userCreateFormSchema),
    defaultValues: {
      dni: '', firstName: '', lastName: '', email: '', phone: '', roles: researcherOnly ? ['INVESTIGADOR'] : [], status: 'ACTIVE',
    },
  })

  const { control, handleSubmit, getFieldState, setValue, formState: { errors, isSubmitting } } = methods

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
    setValue('firstName', lookupData.firstName, { shouldValidate: getFieldState('firstName').isTouched || Boolean(getFieldState('firstName').error) })
    setValue('lastName', lookupData.lastName, { shouldValidate: getFieldState('lastName').isTouched || Boolean(getFieldState('lastName').error) })
  }, [dni, lookupData, setValue, getFieldState])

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
      const created = await createUser.mutateAsync({
        dni: values.dni,
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email.trim(),
        phone: values.phone || undefined,
        role: null,
        roles: researcherOnly ? ['INVESTIGADOR'] : values.roles,
        status: researcherOnly ? 'ACTIVE' : values.status,
      })
      onCreated?.(created)
      onClose()
    } catch (error) {
      setFormError(getUserErrorMessage(error))
    }
  }

  return (
    <FormProvider {...methods}>
      <form data-slot="user-form" className="ex-admin__form ex-admin__user-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Stack data-slot="user-form-fields" gap={4} className="ex-admin__user-fields ex-admin__touch">
          {!researcherOnly && <Controller
            control={control}
            name="roles"
            render={({ field }) => (
              <div role="group" data-slot="field" className="ex-form-field" data-invalid={Boolean(errors.roles)} onBlur={(event) => {
                if (!event.currentTarget.contains(event.target)) return
                const trigger = event.currentTarget.querySelector('[data-combobox-trigger]')
                if (trigger?.getAttribute('aria-expanded') === 'true') return
                if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return
                field.onBlur()
              }}>
                <label data-slot="field-label" id="roles-label" htmlFor="roles" className="ex-form-label">Roles
                  <span data-slot="form-required" aria-hidden="true" className="ex-form-required"> *</span>
                </label>
                <MultiCombobox id="roles" ref={field.ref} label="roles"
                  aria-labelledby="roles-label" aria-required aria-invalid={errors.roles?.message ? true : undefined}
                  aria-describedby={[errors.roles?.message && 'roles-error', 'roles-hint'].filter(Boolean).join(' ')}
                  options={currentUser?.role === 'ADMIN' ? userRoleComboboxOptions().filter((option) => option.id === 'INVESTIGADOR') : userRoleComboboxOptions()} value={field.value ?? []}
                  onChange={field.onChange} placeholder="Agregar rol" />
                {errors.roles?.message && <p data-slot="field-error" role="alert" id="roles-error" className="ex-form-error">{errors.roles.message}</p>}
                <p data-slot="field-description" id="roles-hint" className="ex-form-hint">Selecciona uno o más roles.</p>
              </div>
            )}
          />}

          <FormInput name="dni" label="DNI" hint={dniHint} error={errors.dni?.message ?? (isDuplicate ? dniMessage : undefined)} required
            id="dni"
            maxLength={8}
            inputMode="numeric"
            placeholder="12345678" />

          {lookupData && (
            <p data-slot="user-form-success" className="ex-admin__reniec-success">
              <Icon name="sh-ok" aria-hidden="true" size={16} />
              Datos obtenidos de RENIEC. Completa el correo (obligatorio) y el teléfono si lo tienes.
            </p>
          )}
          {isManualFallback && dniMessage && !isLookingUp && (
            <p data-slot="reniec-warning" role="status" className="ex-admin__reniec-warning">
              <Icon name="sh-info" aria-hidden="true" size={16} />
              {dniMessage}
            </p>
          )}

          <Grid data-slot="user-name-fields" gap={4} className="ex-admin__user-names">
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

          <div data-slot="alert"><Alert tone="info">
            <span data-slot="alert-description">
              Se enviará una contraseña temporal por correo, que deberá cambiar en su primer ingreso.
            </span>
          </Alert></div>
          {!researcherOnly && <div role="group" data-slot="field" className="ex-form-field">
            <FormKitControl data-slot="user-status-control" controlRef={() => {}}
              attributes={{ id: 'status', 'data-slot': 'switch', 'aria-label': 'Cuenta activa', 'aria-describedby': 'status-description' }}>
              <Switch label="Cuenta activa" checked={status === 'ACTIVE'} description={<></>}
                onChange={(checked) => setValue('status', checked ? 'ACTIVE' : 'INACTIVE')} />
            </FormKitControl>
            <p data-slot="field-description" id="status-description" className="ex-form-hint">Permite iniciar sesión en el sistema.</p>
          </div>}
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
      <Stack data-slot="user-form-fields" gap={4} className="ex-admin__user-fields ex-admin__touch">
        {person.isError ? (
          <>
            <FormAlert>{getUserErrorMessage(person.error)}</FormAlert>
            <Button data-slot="button" type="button" tone="plain" onClick={() => void person.refetch()} loading={person.isFetching} loadingText="Reintentar">
              Reintentar
            </Button>
          </>
        ) : (
          <Stack data-slot="user-form-loading" gap={2}>
            <p data-slot="user-form-loading-message" role="status" className="ex-admin__user-loading">Cargando datos personales…</p>
            <span data-slot="skeleton"><Skeleton height={32} width="100%" /></span>
          </Stack>
        )}
        <Button data-slot="button" data-form-dismiss type="button" tone="ghost" onClick={onClose}>Cancelar</Button>
      </Stack>
    )
  }

  return <UserEditPersonFields user={user} person={person.data} onClose={onClose} />
}

function UserEditPersonFields({ user, person, onClose }: { user: User; person: Researcher; onClose: () => void }) {
  const [formError, setFormError] = useState<string | null>(null)
  const updateUser = useUpdateUser()
  const methods = useForm<UserEditPersonFormValues>({ mode: 'onTouched', reValidateMode: 'onChange',
    resolver: zodResolver(userEditPersonFormSchema),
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
      <form data-slot="user-form" className="ex-admin__form ex-admin__user-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Stack data-slot="user-form-fields" gap={4} className="ex-admin__user-fields ex-admin__touch">
          <Grid data-slot="user-name-fields" gap={4} className="ex-admin__user-names">
            <FormInput name="firstName" label="Nombres" error={errors.firstName?.message} required id="firstName" autoFocus />
            <FormInput name="lastName" label="Apellidos" error={errors.lastName?.message} required id="lastName" />
          </Grid>
          <FormInput name="phone" label="Teléfono" error={errors.phone?.message} id="phone" maxLength={9} inputMode="numeric" placeholder="9 dígitos (opcional)" />
          <div role="group" data-slot="field" className="ex-form-field">
            <label data-slot="field-label" htmlFor="email" className="ex-form-label">Correo electrónico</label>
            {/* hrl-nativo: Input del kit no reenvía id ni readOnly. */}
            <input className="ex-admin__input" id="email" type="email" readOnly value={user.email} aria-describedby="email-hint" />
            <p data-slot="field-description" id="email-hint" className="ex-form-hint">El usuario cambia su correo desde Ajustes.</p>
          </div>
          <Controller
            control={control}
            name="roles"
            render={({ field }) => (
              <div role="group" data-slot="field" className="ex-form-field" data-invalid={Boolean(errors.roles)} onBlur={(event) => {
                if (!event.currentTarget.contains(event.target)) return
                const trigger = event.currentTarget.querySelector('[data-combobox-trigger]')
                if (trigger?.getAttribute('aria-expanded') === 'true') return
                if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return
                field.onBlur()
              }}>
                <label data-slot="field-label" id="roles-label" htmlFor="roles" className="ex-form-label">Roles
                  <span data-slot="form-required" aria-hidden="true" className="ex-form-required"> *</span>
                </label>
                <MultiCombobox id="roles" ref={field.ref} label="roles"
                  aria-labelledby="roles-label" aria-required aria-invalid={errors.roles?.message ? true : undefined}
                  aria-describedby={[errors.roles?.message && 'roles-error', 'roles-hint'].filter(Boolean).join(' ')}
                  options={userRoleComboboxOptions()} value={field.value ?? []}
                  onChange={(roles) => field.onChange(user.roles?.includes('INVESTIGADOR') && !roles.includes('INVESTIGADOR') ? [...roles, 'INVESTIGADOR'] : roles)} placeholder="Agregar rol" />
                {errors.roles?.message && <p data-slot="field-error" role="alert" id="roles-error" className="ex-form-error">{errors.roles.message}</p>}
                <p data-slot="field-description" id="roles-hint" className="ex-form-hint">Selecciona uno o más roles.</p>
              </div>
            )}
          />
          <div role="group" data-slot="field" className="ex-form-field">
            <FormKitControl data-slot="user-status-control" controlRef={() => {}}
              attributes={{ id: 'status', 'data-slot': 'switch', 'aria-label': 'Cuenta activa', 'aria-describedby': 'status-description' }}>
              <Switch label="Cuenta activa" checked={status === 'ACTIVE'} description={<></>}
                onChange={(checked) => setValue('status', checked ? 'ACTIVE' : 'INACTIVE')} />
            </FormKitControl>
            <p data-slot="field-description" id="status-description" className="ex-form-hint">Permite iniciar sesión en el sistema.</p>
          </div>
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
  const methods = useForm<UserEditLegacyFormValues>({ mode: 'onTouched', reValidateMode: 'onChange',
    resolver: zodResolver(userEditLegacyFormSchema),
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
      <form data-slot="user-form" className="ex-admin__form ex-admin__user-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Stack data-slot="user-form-fields" gap={4} className="ex-admin__user-fields ex-admin__touch">
          <FormInput name="fullName" label="Nombre completo" error={errors.fullName?.message} required id="fullName" autoFocus placeholder="Juan Pérez" />
          <FormInput name="email" label="Correo electrónico" error={errors.email?.message} required id="email" type="email" placeholder="jperez@ejemplo.com" />
          <Controller
            control={control}
            name="roles"
            render={({ field }) => (
              <div role="group" data-slot="field" className="ex-form-field" data-invalid={Boolean(errors.roles)} onBlur={(event) => {
                if (!event.currentTarget.contains(event.target)) return
                const trigger = event.currentTarget.querySelector('[data-combobox-trigger]')
                if (trigger?.getAttribute('aria-expanded') === 'true') return
                if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return
                field.onBlur()
              }}>
                <label data-slot="field-label" id="roles-label" htmlFor="roles" className="ex-form-label">Roles
                  <span data-slot="form-required" aria-hidden="true" className="ex-form-required"> *</span>
                </label>
                <MultiCombobox id="roles" ref={field.ref} label="roles"
                  aria-labelledby="roles-label" aria-required aria-invalid={errors.roles?.message ? true : undefined}
                  aria-describedby={[errors.roles?.message && 'roles-error', 'roles-hint'].filter(Boolean).join(' ')}
                  options={userRoleComboboxOptions()} value={field.value ?? []}
                  onChange={(roles) => field.onChange(user.roles?.includes('INVESTIGADOR') && !roles.includes('INVESTIGADOR') ? [...roles, 'INVESTIGADOR'] : roles)} placeholder="Agregar rol" />
                {errors.roles?.message && <p data-slot="field-error" role="alert" id="roles-error" className="ex-form-error">{errors.roles.message}</p>}
                <p data-slot="field-description" id="roles-hint" className="ex-form-hint">Selecciona uno o más roles.</p>
              </div>
            )}
          />
          <div role="group" data-slot="field" className="ex-form-field">
            <FormKitControl data-slot="user-status-control" controlRef={() => {}}
              attributes={{ id: 'status', 'data-slot': 'switch', 'aria-label': 'Cuenta activa', 'aria-describedby': 'status-description' }}>
              <Switch label="Cuenta activa" checked={status === 'ACTIVE'} description={<></>}
                onChange={(checked) => setValue('status', checked ? 'ACTIVE' : 'INACTIVE')} />
            </FormKitControl>
            <p data-slot="field-description" id="status-description" className="ex-form-hint">Permite iniciar sesión en el sistema.</p>
          </div>
          {formError && <FormAlert>{formError}</FormAlert>}
          <FormActions onClose={onClose} isSubmitting={isSubmitting} />
        </Stack>
      </form>
    </FormProvider>
  )
}
