import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { CheckCircleIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input, FormField, PasswordInput } from '@/components/ui/Input'
import { FormAlert } from '@/components/ui/FormAlert'
import { useAuth } from '@/hooks/useAuth'
import { useChangeOwnPassword, useOwnProfile, useRequestEmailChange } from '@/hooks/useSettings'
import { getChangePasswordErrorMessage, getEmailChangeErrorMessage } from '@/pages/auth/auth-error-messages'
import { STRONG_PASSWORD_MESSAGE } from '@/lib/password-policy'
import {
  changeEmailSchema,
  changePasswordSchema,
  type ChangeEmailFormValues,
  type ChangePasswordFormValues,
} from '@/schemas/auth.schema'
import type { UserRole } from '@/types/auth'

const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: 'Administrador',
  RESEARCHER: 'Investigador',
}

/** Pantalla de autoservicio de la cuenta: datos, contraseña y correo. */
export function SettingsPage() {
  const { user } = useAuth()
  // Mientras el flag siga activo solo se permite cambiar la contraseña temporal.
  const mustChangePassword = user?.mustChangePassword === true

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-text">Ajustes</h1>
        <p className="mt-1 text-sm text-text-muted">Administra tu cuenta y tu forma de acceder al sistema.</p>
      </div>

      {mustChangePassword && <PasswordChangeRequiredNotice />}

      {!mustChangePassword && <AccountCard />}
      <PasswordCard />
      {!mustChangePassword && <EmailCard />}
    </div>
  )
}

function PasswordChangeRequiredNotice() {
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-3 text-sm font-medium text-amber-800"
    >
      <WarningCircleIcon size={18} weight="fill" className="mt-px shrink-0 text-amber-600" aria-hidden />
      <span>Por seguridad debes cambiar tu contraseña temporal antes de continuar.</span>
    </div>
  )
}

function AccountCard() {
  const { user } = useAuth()
  const { data: profile, isLoading, isError } = useOwnProfile()

  const role = profile?.role ?? user?.role
  const fullName = isLoading ? 'Cargando…' : (profile?.fullName ?? user?.username ?? '—')
  const email = isLoading ? 'Cargando…' : (profile?.email ?? user?.email ?? '—')

  return (
    <Card className="p-6">
      <h2 className="text-lg font-semibold text-text">Cuenta</h2>
      <p className="mt-1 mb-5 text-sm text-text-muted">
        Estos datos los administra el sistema. Para corregirlos, contacta al administrador.
      </p>

      <dl className="grid gap-4 sm:grid-cols-2">
        <div>
          <dt className="text-xs font-medium tracking-wide text-text-muted uppercase">Nombre completo</dt>
          <dd className="mt-1 text-sm text-text">{fullName}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium tracking-wide text-text-muted uppercase">Correo electrónico</dt>
          <dd className="mt-1 break-words text-sm text-text">{email}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium tracking-wide text-text-muted uppercase">Rol</dt>
          <dd className="mt-1 text-sm text-text">{role ? ROLE_LABELS[role] : '—'}</dd>
        </div>
      </dl>

      {isError && (
        <p className="mt-4 text-xs text-amber-700">
          No se pudieron cargar los datos de tu cuenta; se muestra la información de la sesión.
        </p>
      )}
    </Card>
  )
}

function PasswordCard() {
  const { refreshSession } = useAuth()
  const changePassword = useChangeOwnPassword()
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    mode: 'onChange',
    reValidateMode: 'onChange',
  })

  const newPassword = watch('newPassword') ?? ''

  const passwordRequirements = [
    { label: '8 caracteres o más', met: newPassword.length >= 8 },
    { label: 'Una mayúscula', met: /[A-Z]/.test(newPassword) },
    { label: 'Una minúscula', met: /[a-z]/.test(newPassword) },
    { label: 'Un número', met: /\d/.test(newPassword) },
    { label: 'Un símbolo especial', met: /[^A-Za-z0-9]/.test(newPassword) },
  ]

  const onSubmit = async (values: ChangePasswordFormValues) => {
    setFormError(null)
    try {
      await changePassword.mutateAsync({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      })
      toast.success('Contraseña actualizada.')
      reset()
      // `refreshSession` relee el perfil: limpia el flag de contraseña temporal.
      await refreshSession()
    } catch (error) {
      setFormError(getChangePasswordErrorMessage(error))
    }
  }

  return (
    <Card className="p-6">
      <h2 className="text-lg font-semibold text-text">Contraseña</h2>
      <p className="mt-1 mb-5 text-sm text-text-muted">
        Ingresa tu contraseña actual y elige una nueva para tu cuenta.
      </p>

      <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <FormField
          label="Contraseña actual"
          htmlFor="currentPassword"
          error={errors.currentPassword?.message}
          required
        >
          <PasswordInput
            id="currentPassword"
            autoComplete="current-password"
            error={errors.currentPassword?.message}
            {...register('currentPassword')}
          />
        </FormField>

        <FormField
          label="Contraseña nueva"
          htmlFor="newPassword"
          hint={STRONG_PASSWORD_MESSAGE}
          error={errors.newPassword?.message}
          required
        >
          <PasswordInput
            id="newPassword"
            autoComplete="new-password"
            error={errors.newPassword?.message}
            {...register('newPassword')}
          />
        </FormField>

        {newPassword.length > 0 && (
          <ul className="-mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs" aria-label="Requisitos de la contraseña">
            {passwordRequirements.map((requirement) => (
              <li
                key={requirement.label}
                className={requirement.met ? 'flex items-center gap-1 text-emerald-700' : 'flex items-center gap-1 text-text-muted'}
              >
                {requirement.met ? <CheckCircleIcon size={13} weight="fill" aria-hidden /> : <span aria-hidden>•</span>}
                {requirement.label}
              </li>
            ))}
          </ul>
        )}

        <FormField
          label="Confirmar contraseña nueva"
          htmlFor="confirmPassword"
          error={errors.confirmPassword?.message}
          required
        >
          <PasswordInput
            id="confirmPassword"
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />
        </FormField>

        {formError && <FormAlert>{formError}</FormAlert>}

        <Button type="submit" loading={isSubmitting} className="mt-1 self-start">
          {isSubmitting ? 'Guardando...' : 'Cambiar contraseña'}
        </Button>
      </form>
    </Card>
  )
}

function EmailCard() {
  const { user } = useAuth()
  const requestEmailChange = useRequestEmailChange()
  const [formError, setFormError] = useState<string | null>(null)
  const [sentTo, setSentTo] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangeEmailFormValues>({
    resolver: zodResolver(changeEmailSchema),
    mode: 'onChange',
    reValidateMode: 'onChange',
  })

  const onSubmit = async (values: ChangeEmailFormValues) => {
    setFormError(null)
    setSentTo(null)
    try {
      await requestEmailChange.mutateAsync(values.email)
      setSentTo(values.email)
      reset()
    } catch (error) {
      setFormError(getEmailChangeErrorMessage(error))
    }
  }

  return (
    <Card className="p-6">
      <h2 className="text-lg font-semibold text-text">Correo electrónico</h2>
      <p className="mt-1 mb-5 text-sm text-text-muted">
        El cambio se confirma desde el correo nuevo: te enviaremos un enlace y tu cuenta seguirá igual hasta que lo
        abras.
      </p>

      {user?.role === 'RESEARCHER' && (
        <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm text-amber-800">
          <WarningCircleIcon size={18} weight="fill" className="mt-px shrink-0 text-amber-600" aria-hidden />
          <span>
            Al confirmar el cambio se generará una contraseña temporal nueva que llegará al correo nuevo; deberás
            iniciar sesión de nuevo con ella.
          </span>
        </div>
      )}

      <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <FormField
          label="Correo nuevo"
          htmlFor="email"
          hint="Debe ser un correo al que tengas acceso: ahí llegará el enlace de confirmación."
          error={errors.email?.message}
          required
        >
          <Input
            id="email"
            type="email"
            autoComplete="email"
            error={errors.email?.message}
            {...register('email')}
          />
        </FormField>

        {sentTo && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800"
          >
            <CheckCircleIcon size={18} weight="fill" className="mt-px shrink-0 text-emerald-600" aria-hidden />
            <span>
              Te enviamos un enlace de confirmación a <span className="font-medium">{sentTo}</span>. El cambio se
              aplicará cuando lo confirmes.
            </span>
          </div>
        )}

        {formError && <FormAlert>{formError}</FormAlert>}

        <Button type="submit" loading={isSubmitting} className="mt-1 self-start">
          {isSubmitting ? 'Enviando...' : 'Solicitar cambio de correo'}
        </Button>
      </form>
    </Card>
  )
}
