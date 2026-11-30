import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { AuthScreen } from '@/components/shared/AuthScreen'
import { Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FormInput } from '@/components/shared/form/FormInput'
import { FormAlert } from '@/components/shared/FormAlert'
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
    control,
    handleSubmit,
    watch,
    formState: { isSubmitting },
  } = useForm<ForcedPasswordChangeFormValues>({ mode: 'onTouched', reValidateMode: 'onChange',
    resolver: zodResolver(forcedPasswordChangeSchema),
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
    <AuthScreen
      title="Crea tu nueva contraseña"
      description="Es tu primer ingreso o tu contraseña fue restablecida. Elige una contraseña nueva para continuar."
    >
      <form data-slot="auth-form" className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <FormInput
          control={control}
          name="newPassword"
          label="Contraseña nueva"
          id="newPassword"
          type="password"
          autoComplete="new-password"
          autoFocus
          hint={STRONG_PASSWORD_MESSAGE}
          required
        />

        {newPassword.length > 0 && (
          <ul data-slot="auth-requirements" className="flex list-none flex-wrap gap-x-3 gap-y-1 text-xs" aria-label="Requisitos de la contraseña">
            {passwordRequirements.map((requirement) => (
              <li
                key={requirement.label}
                data-slot="auth-requirement" className="flex items-center gap-1 text-muted-foreground data-[met=true]:text-success-foreground"
                data-met={requirement.met}
              >
                {requirement.met ? <Check aria-hidden="true" className="size-[13px] shrink-0 text-success-foreground" /> : <span aria-hidden>•</span>}
                {requirement.label}
              </li>
            ))}
          </ul>
        )}

        <FormInput
          control={control}
          name="confirmPassword"
          label="Confirmar contraseña nueva"
          id="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
        />

        {formError && <FormAlert>{formError}</FormAlert>}

        <Button type="submit" loading={isSubmitting} className="w-full">
          {isSubmitting ? 'Guardando...' : 'Guardar contraseña'}
        </Button>
      </form>

      <Button
        data-form-dismiss
        type="button"
        variant="ghost"
        className="w-full"
        onClick={() => {
          logout()
          navigate('/login', { replace: true })
        }}
      >
        Cerrar sesión
      </Button>
    </AuthScreen>
  )
}
