import { useEffect, useState } from 'react'
import { CheckCircle2, Info } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { FormDialog } from '@/components/shared/FormDialog'
import { Controller, FormProvider, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { type ComboboxOption } from '@/components/shared/Combobox'
import { MultiCombobox } from '@/components/shared/MultiCombobox'
import { FormInput } from '@/components/shared/form/FormInput'
import { Field, FieldLabel, FieldDescription, FieldError } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Skeleton } from '@/components/ui/skeleton'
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
    <FormDialog variant="dialog" size="lg" onClose={onClose} title={user ? 'Editar usuario' : researcherOnly ? 'Nuevo investigador' : 'Nuevo usuario'}>
      {user ? (
        user.profileId ? (
          <UserEditPerson key={user.id} user={user} onClose={onClose} />
        ) : (
          <UserEditLegacyFields key={user.id} user={user} onClose={onClose} />
        )
      ) : (
        <UserCreateFields onClose={onClose} researcherOnly={researcherOnly} />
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
    <div data-slot="catalog-form-actions" className="mt-1 flex flex-wrap justify-end gap-2 pt-4">
      <Button data-form-dismiss type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
      <Button type="submit" loading={isSubmitting} disabled={disabled}>Guardar</Button>
    </div>
  )
}

function UserCreateFields({ onClose, researcherOnly }: { onClose: () => void; researcherOnly: boolean }) {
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
      <form data-slot="user-form" className="[&_input[readonly]]:bg-muted [&_input[readonly]]:text-muted-foreground [&_input[id=dni]]:font-mono [&_input[id=dni]]:tabular-nums" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div data-slot="user-form-fields" className="flex flex-col gap-4">
          {!researcherOnly && <Controller
            control={control}
            name="roles"
            render={({ field }) => (
              <Field className="gap-1.5" data-invalid={Boolean(errors.roles)} onBlur={(event) => {
                if (!event.currentTarget.contains(event.target)) return
                const trigger = event.currentTarget.querySelector('[data-combobox-trigger]')
                if (trigger?.getAttribute('aria-expanded') === 'true') return
                if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return
                field.onBlur()
              }}>
                <FieldLabel id="roles-label" htmlFor="roles" className="text-[11px] font-medium">Roles
                  <span data-slot="form-required" aria-hidden="true" className="text-destructive"> *</span>
                </FieldLabel>
                <MultiCombobox id="roles" ref={field.ref} label="roles"
                  aria-labelledby="roles-label" aria-required aria-invalid={errors.roles?.message ? true : undefined}
                  aria-describedby={[errors.roles?.message && 'roles-error', 'roles-hint'].filter(Boolean).join(' ')}
                  options={currentUser?.role === 'ADMIN' ? userRoleComboboxOptions().filter((option) => option.id === 'INVESTIGADOR') : userRoleComboboxOptions()} value={field.value ?? []}
                  onChange={field.onChange} placeholder="Agregar rol" />
                {errors.roles?.message && <FieldError id="roles-error" className="text-[11px]">{errors.roles.message}</FieldError>}
                <FieldDescription id="roles-hint" className="text-[11px]">Selecciona uno o más roles.</FieldDescription>
              </Field>
            )}
          />}

          <FormInput name="dni" label="DNI" hint={dniHint} error={errors.dni?.message ?? (isDuplicate ? dniMessage : undefined)} required
            id="dni"
            maxLength={8}
            inputMode="numeric"
            placeholder="12345678" />

          {lookupData && (
            <p data-slot="user-form-success" className="m-0 flex items-center gap-2 text-[11px] font-medium text-success-foreground">
              <CheckCircle2 aria-hidden="true" className="size-4 shrink-0" />
              Datos obtenidos de RENIEC. Completa el correo (obligatorio) y el teléfono si lo tienes.
            </p>
          )}
          {isManualFallback && dniMessage && !isLookingUp && (
            <p data-slot="reniec-warning" role="status" className="m-0 flex items-start gap-2 text-[11px] text-warning-foreground">
              <Info aria-hidden="true" className="size-4 shrink-0" />
              {dniMessage}
            </p>
          )}

          <div data-slot="user-name-fields" className="grid grid-cols-1 gap-4 sm:grid-cols-2 [&>*]:min-w-0">
            <FormInput name="firstName" label="Nombres" error={errors.firstName?.message} required
              id="firstName"
              readOnly={namesLocked}
              placeholder={namesLocked ? 'Se completa con el DNI' : undefined} />
            <FormInput name="lastName" label="Apellidos" error={errors.lastName?.message} required
              id="lastName"
              readOnly={namesLocked}
              placeholder={namesLocked ? 'Se completa con el DNI' : undefined} />
          </div>

          <FormInput name="email" label="Correo electrónico" hint="Será también el usuario con el que inicia sesión." error={errors.email?.message} required id="email" type="email" placeholder="jperez@ejemplo.com" />
          <FormInput name="phone" label="Teléfono" error={errors.phone?.message} id="phone" maxLength={9} inputMode="numeric" placeholder="9 dígitos (opcional)" />

          <Alert role="status">
            <AlertDescription className="block">
              Se enviará una contraseña temporal por correo, que deberá cambiar en su primer ingreso.
            </AlertDescription>
          </Alert>
          {!researcherOnly && <Field className="gap-1.5">
            <div data-slot="user-status-control" className="flex min-h-8 items-center gap-2">
              <Switch id="status" checked={status === 'ACTIVE'}
                onCheckedChange={(checked) => setValue('status', checked ? 'ACTIVE' : 'INACTIVE')}
                aria-describedby="status-description" />
              <FieldLabel htmlFor="status" className="text-[11px] font-medium">Cuenta activa</FieldLabel>
            </div>
            <FieldDescription id="status-description" className="text-[11px]">Permite iniciar sesión en el sistema.</FieldDescription>
          </Field>}
          {formError && <FormAlert>{formError}</FormAlert>}
          <FormActions onClose={onClose} isSubmitting={isSubmitting} disabled={!canSubmit} />
        </div>
      </form>
    </FormProvider>
  )
}

function UserEditPerson({ user, onClose }: { user: User; onClose: () => void }) {
  const person = useResearcher(user.profileId ?? null)

  if (!person.data || person.isError) {
    return (
      <div data-slot="user-form-fields" className="flex flex-col gap-4">
        {person.isError ? (
          <>
            <FormAlert>{getUserErrorMessage(person.error)}</FormAlert>
            <Button type="button" variant="ghost" onClick={() => void person.refetch()} loading={person.isFetching}>
              Reintentar
            </Button>
          </>
        ) : (
          <div data-slot="user-form-loading" className="flex flex-col gap-2">
            <p data-slot="user-form-loading-message" role="status" className="m-0 text-[13px] text-muted-foreground">Cargando datos personales…</p>
            <Skeleton className="h-8 w-full" />
          </div>
        )}
        <Button data-form-dismiss type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
      </div>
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
      <form data-slot="user-form" className="[&_input[readonly]]:bg-muted [&_input[readonly]]:text-muted-foreground [&_input[id=dni]]:font-mono [&_input[id=dni]]:tabular-nums" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div data-slot="user-form-fields" className="flex flex-col gap-4">
          <div data-slot="user-name-fields" className="grid grid-cols-1 gap-4 sm:grid-cols-2 [&>*]:min-w-0">
            <FormInput name="firstName" label="Nombres" error={errors.firstName?.message} required id="firstName" autoFocus />
            <FormInput name="lastName" label="Apellidos" error={errors.lastName?.message} required id="lastName" />
          </div>
          <FormInput name="phone" label="Teléfono" error={errors.phone?.message} id="phone" maxLength={9} inputMode="numeric" placeholder="9 dígitos (opcional)" />
          <Field className="gap-1.5">
            <FieldLabel htmlFor="email" className="text-[11px] font-medium">Correo electrónico</FieldLabel>
            <Input id="email" type="email" readOnly value={user.email} aria-describedby="email-hint" />
            <FieldDescription id="email-hint" className="text-[11px]">El usuario cambia su correo desde Ajustes.</FieldDescription>
          </Field>
          <Controller
            control={control}
            name="roles"
            render={({ field }) => (
              <Field className="gap-1.5" data-invalid={Boolean(errors.roles)} onBlur={(event) => {
                if (!event.currentTarget.contains(event.target)) return
                const trigger = event.currentTarget.querySelector('[data-combobox-trigger]')
                if (trigger?.getAttribute('aria-expanded') === 'true') return
                if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return
                field.onBlur()
              }}>
                <FieldLabel id="roles-label" htmlFor="roles" className="text-[11px] font-medium">Roles
                  <span data-slot="form-required" aria-hidden="true" className="text-destructive"> *</span>
                </FieldLabel>
                <MultiCombobox id="roles" ref={field.ref} label="roles"
                  aria-labelledby="roles-label" aria-required aria-invalid={errors.roles?.message ? true : undefined}
                  aria-describedby={[errors.roles?.message && 'roles-error', 'roles-hint'].filter(Boolean).join(' ')}
                  options={userRoleComboboxOptions()} value={field.value ?? []}
                  onChange={(roles) => field.onChange(user.roles?.includes('INVESTIGADOR') && !roles.includes('INVESTIGADOR') ? [...roles, 'INVESTIGADOR'] : roles)} placeholder="Agregar rol" />
                {errors.roles?.message && <FieldError id="roles-error" className="text-[11px]">{errors.roles.message}</FieldError>}
                <FieldDescription id="roles-hint" className="text-[11px]">Selecciona uno o más roles.</FieldDescription>
              </Field>
            )}
          />
          <Field className="gap-1.5">
            <div data-slot="user-status-control" className="flex min-h-8 items-center gap-2">
              <Switch id="status" checked={status === 'ACTIVE'}
                onCheckedChange={(checked) => setValue('status', checked ? 'ACTIVE' : 'INACTIVE')}
                aria-describedby="status-description" />
              <FieldLabel htmlFor="status" className="text-[11px] font-medium">Cuenta activa</FieldLabel>
            </div>
            <FieldDescription id="status-description" className="text-[11px]">Permite iniciar sesión en el sistema.</FieldDescription>
          </Field>
          {formError && <FormAlert>{formError}</FormAlert>}
          <FormActions onClose={onClose} isSubmitting={isSubmitting} />
        </div>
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
      <form data-slot="user-form" className="[&_input[readonly]]:bg-muted [&_input[readonly]]:text-muted-foreground [&_input[id=dni]]:font-mono [&_input[id=dni]]:tabular-nums" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div data-slot="user-form-fields" className="flex flex-col gap-4">
          <FormInput name="fullName" label="Nombre completo" error={errors.fullName?.message} required id="fullName" autoFocus placeholder="Juan Pérez" />
          <FormInput name="email" label="Correo electrónico" error={errors.email?.message} required id="email" type="email" placeholder="jperez@ejemplo.com" />
          <Controller
            control={control}
            name="roles"
            render={({ field }) => (
              <Field className="gap-1.5" data-invalid={Boolean(errors.roles)} onBlur={(event) => {
                if (!event.currentTarget.contains(event.target)) return
                const trigger = event.currentTarget.querySelector('[data-combobox-trigger]')
                if (trigger?.getAttribute('aria-expanded') === 'true') return
                if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return
                field.onBlur()
              }}>
                <FieldLabel id="roles-label" htmlFor="roles" className="text-[11px] font-medium">Roles
                  <span data-slot="form-required" aria-hidden="true" className="text-destructive"> *</span>
                </FieldLabel>
                <MultiCombobox id="roles" ref={field.ref} label="roles"
                  aria-labelledby="roles-label" aria-required aria-invalid={errors.roles?.message ? true : undefined}
                  aria-describedby={[errors.roles?.message && 'roles-error', 'roles-hint'].filter(Boolean).join(' ')}
                  options={userRoleComboboxOptions()} value={field.value ?? []}
                  onChange={(roles) => field.onChange(user.roles?.includes('INVESTIGADOR') && !roles.includes('INVESTIGADOR') ? [...roles, 'INVESTIGADOR'] : roles)} placeholder="Agregar rol" />
                {errors.roles?.message && <FieldError id="roles-error" className="text-[11px]">{errors.roles.message}</FieldError>}
                <FieldDescription id="roles-hint" className="text-[11px]">Selecciona uno o más roles.</FieldDescription>
              </Field>
            )}
          />
          <Field className="gap-1.5">
            <div data-slot="user-status-control" className="flex min-h-8 items-center gap-2">
              <Switch id="status" checked={status === 'ACTIVE'}
                onCheckedChange={(checked) => setValue('status', checked ? 'ACTIVE' : 'INACTIVE')}
                aria-describedby="status-description" />
              <FieldLabel htmlFor="status" className="text-[11px] font-medium">Cuenta activa</FieldLabel>
            </div>
            <FieldDescription id="status-description" className="text-[11px]">Permite iniciar sesión en el sistema.</FieldDescription>
          </Field>
          {formError && <FormAlert>{formError}</FormAlert>}
          <FormActions onClose={onClose} isSubmitting={isSubmitting} />
        </div>
      </form>
    </FormProvider>
  )
}
