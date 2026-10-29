import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { CheckCircleIcon } from '@phosphor-icons/react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { FormField, PasswordInput } from '@/components/ui/Input'
import { FormAlert } from '@/components/ui/FormAlert'
import { useAuth } from '@/hooks/useAuth'
import { useForceChangeOwnPassword } from '@/hooks/useSettings'
import { getChangePasswordErrorMessage } from '@/pages/auth/auth-error-messages'
import { STRONG_PASSWORD_MESSAGE } from '@/lib/password-policy'
import { homePathForRole } from '@/lib/role-home'
import { forcedPasswordChangeSchema, type ForcedPasswordChangeFormValues } from '@/schemas/auth.schema'

/**
 * Cambio de contraseña obligatorio (primer ingreso o contraseña restablecida).
 * Pantalla mínima: solo nueva contraseña + confirmación, sin accesos al resto del panel.
 */
export function ForcedPasswordChangePage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const forceChange = useForceChangeOwnPassword()
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ForcedPasswordChangeFormValues>({
    resolver: zodResolver(forcedPasswordChangeSchema),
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

  const onSubmit = async (values: ForcedPasswordChangeFormValues) => {
    setFormError(null)
    try {
      await forceChange.mutateAsync(values.newPassword)
      toast.success('Contraseña actualizada. Inicia sesión con tu nueva contraseña.')
      logout()
      navigate('/login', { replace: true })
    } catch (error) {
      setFormError(getChangePasswordErrorMessage(error))
    }
  }

  // Sin contraseña pendiente no hay nada que hacer acá: vuelve al inicio de su rol.
  if (user && !user.mustChangePassword) {
    return <Navigate to={homePathForRole(user.role)} replace />
  }

  // RequireAuth se encarga de la sesión ausente.
  if (!user) return null

  return (
    <Card className="p-6">
      <h1 className="mb-1 text-lg font-semibold text-text">Crea tu nueva contraseña</h1>
      <p className="mb-5 text-sm text-text-muted">
        Es tu primer ingreso o tu contraseña fue restablecida. Elige una contraseña nueva para continuar.
      </p>

      <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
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
            autoFocus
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

        <Button type="submit" loading={isSubmitting} className="mt-1 w-full py-3">
          {isSubmitting ? 'Guardando...' : 'Guardar contraseña'}
        </Button>
      </form>

      <Button
        type="button"
        variant="secondary"
        className="mt-3 w-full"
        onClick={() => {
          logout()
          navigate('/login', { replace: true })
        }}
      >
        Cerrar sesión
      </Button>
    </Card>
  )
}
