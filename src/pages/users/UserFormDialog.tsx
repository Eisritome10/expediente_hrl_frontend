import { useState } from 'react'
import { Link } from 'react-router-dom'
import { InfoIcon } from '@phosphor-icons/react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Dialog } from '@/components/ui/Dialog'
import { Button } from '@/components/ui/Button'
import { Input, FormField, Select } from '@/components/ui/Input'
import { Switch } from '@/components/ui/Switch'
import { useCreateUser, useUpdateUser } from '@/hooks/useUsers'
import { userCreateFormSchema, userEditFormSchema, type UserCreateFormValues, type UserEditFormValues } from '@/schemas/user.schema'
import { getUserErrorMessage } from '@/pages/users/user-error-messages'
import { ASSIGNABLE_USER_ROLES, USER_ROLE_LABELS } from '@/pages/users/user-roles'
import { STRONG_PASSWORD_MESSAGE } from '@/lib/password-policy'
import type { User } from '@/types/entities'
import { FormAlert } from '@/components/ui/FormAlert'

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
      {open &&
        (user ? (
          <UserEditFields key={user.id} user={user} onClose={onClose} />
        ) : (
          <UserCreateFields onClose={onClose} />
        ))}
    </Dialog>
  )
}

function UserCreateFields({ onClose }: { onClose: () => void }) {
  const [formError, setFormError] = useState<string | null>(null)
  const createUser = useCreateUser()

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<UserCreateFormValues>({
    resolver: zodResolver(userCreateFormSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: { fullName: '', email: '', password: '', role: 'OADI_ADMIN', status: 'ACTIVE' },
  })

  const status = watch('status')

  const onSubmit = async (values: UserCreateFormValues) => {
    setFormError(null)
    try {
      await createUser.mutateAsync({
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        password: values.password,
        role: values.role,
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
        hint="Los investigadores se registran desde el módulo de Investigadores."
        required
      >
        <Controller
          control={control}
          name="role"
          render={({ field }) => (
            <Select id="role" error={errors.role?.message} autoFocus {...field}>
              {ASSIGNABLE_USER_ROLES.map((role) => (
                <option key={role} value={role}>
                  {USER_ROLE_LABELS[role]}
                </option>
              ))}
            </Select>
          )}
        />
      </FormField>

      <FormField label="Nombre completo" htmlFor="fullName" error={errors.fullName?.message} required>
        <Input id="fullName" placeholder="Juan Pérez" error={errors.fullName?.message} {...register('fullName')} />
      </FormField>

      <FormField
        label="Correo electrónico"
        htmlFor="email"
        hint="Será también el usuario con el que inicia sesión."
        error={errors.email?.message}
        required
      >
        <Input id="email" type="email" placeholder="jperez@ejemplo.com" error={errors.email?.message} {...register('email')} />
      </FormField>

      <FormField
        label="Contraseña"
        htmlFor="password"
        hint={STRONG_PASSWORD_MESSAGE}
        error={errors.password?.message}
        required
      >
        <Input
          id="password"
          type="password"
          autoComplete="new-password"
          placeholder="Mín. 8, con mayúscula, número y símbolo"
          error={errors.password?.message}
          {...register('password')}
        />
      </FormField>

      <div className="flex items-start gap-2 rounded-lg bg-brand-50 px-3.5 py-2.5 text-sm text-brand-700">
        <InfoIcon size={18} className="shrink-0" />
        <span>La cuenta deberá cambiar la contraseña en su primer ingreso.</span>
      </div>

      <Switch
        checked={status === 'ACTIVE'}
        onChange={(checked) => setValue('status', checked ? 'ACTIVE' : 'INACTIVE')}
        label="Cuenta activa"
        description="Permite iniciar sesión en el panel administrativo."
      />

      {formError && (
        <FormAlert>{formError}</FormAlert>
      )}

      <div className="mt-1 flex justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="secondary" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="submit" loading={isSubmitting}>
          Guardar
        </Button>
      </div>
    </form>
  )
}

function UserEditFields({ user, onClose }: { user: User; onClose: () => void }) {
  const [formError, setFormError] = useState<string | null>(null)
  const updateUser = useUpdateUser()
  // Las cuentas vinculadas a una persona/investigador toman su perfil del módulo de Investigadores / Personas.
  const isProfileLinked = Boolean(user.personId || user.researcherId)

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<UserEditFormValues>({
    resolver: zodResolver(userEditFormSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: { fullName: user.fullName, email: user.email, status: user.status },
  })

  const status = watch('status')

  const onSubmit = async (values: UserEditFormValues) => {
    setFormError(null)
    try {
      await updateUser.mutateAsync({
        id: user.id,
        payload: isProfileLinked
          ? { status: values.status }
          : { fullName: values.fullName.trim(), email: values.email.trim(), status: values.status },
      })
      onClose()
    } catch (error) {
      setFormError(getUserErrorMessage(error))
    }
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
      {isProfileLinked && (
        <div className="flex items-start gap-2 rounded-lg bg-brand-50 px-3.5 py-2.5 text-sm text-brand-700">
          <InfoIcon size={18} className="shrink-0" />
          <span>
            Esta cuenta está vinculada a un investigador. El perfil personal, el nombre completo y los datos de contacto
            se gestionan desde el módulo de Investigadores / Personas.{' '}
            <Link
              to={`/investigadores?q=${encodeURIComponent(user.username)}`}
              className="font-medium underline"
              onClick={onClose}
            >
              Ver investigador
            </Link>
          </span>
        </div>
      )}

      <FormField
        label="Nombre completo"
        htmlFor="fullName"
        hint={isProfileLinked ? 'Se obtiene del registro de la persona vinculada.' : undefined}
        error={errors.fullName?.message}
        required
      >
        <Input
          id="fullName"
          autoFocus={!isProfileLinked}
          readOnly={isProfileLinked}
          className={isProfileLinked ? 'bg-wash' : undefined}
          error={errors.fullName?.message}
          {...register('fullName')}
        />
      </FormField>

      <FormField
        label="Correo electrónico"
        htmlFor="editEmail"
        hint={isProfileLinked ? 'Se obtiene del registro de la persona vinculada.' : undefined}
        error={errors.email?.message}
        required
      >
        <Input
          id="editEmail"
          type="email"
          readOnly={isProfileLinked}
          className={isProfileLinked ? 'bg-wash' : undefined}
          error={errors.email?.message}
          {...register('email')}
        />
      </FormField>

      <FormField
        label="Rol"
        htmlFor="editRole"
        hint={isProfileLinked ? 'El rol de una cuenta vinculada a un investigador no se puede cambiar.' : undefined}
      >
        <Input id="editRole" readOnly disabled value={USER_ROLE_LABELS[user.role]} />
      </FormField>

      <Switch
        checked={status === 'ACTIVE'}
        onChange={(checked) => setValue('status', checked ? 'ACTIVE' : 'INACTIVE')}
        label="Cuenta activa"
        description="Permite iniciar sesión en el panel administrativo."
      />

      {formError && (
        <FormAlert>{formError}</FormAlert>
      )}

      <div className="mt-1 flex justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="secondary" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="submit" loading={isSubmitting}>
          Guardar
        </Button>
      </div>
    </form>
  )
}
