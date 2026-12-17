import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { AuthScreen } from '@/components/shared/AuthScreen'
import { Button, Icon, Stack } from '@hrl/core-ui'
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
      <Stack as="form" gap={4} data-slot="auth-form" className="ex-auth__form" onSubmit={handleSubmit(onSubmit)} {...{ noValidate: true }}>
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
          <Stack as="ul" direction="row" wrap gap={3} data-slot="auth-requirements" className="ex-auth__requirements" aria-label="Requisitos de la contraseña">
            {passwordRequirements.map((requirement) => (
              <Stack as="li" direction="row" align="center" gap={1}
                key={requirement.label}
                data-slot="auth-requirement" className="ex-auth__requirement"
                data-met={requirement.met}
              >
                {requirement.met ? <Icon name="sh-check" size={13} className="ex-auth__check" /> : <span aria-hidden>•</span>}
                {requirement.label}
              </Stack>
            ))}
          </Stack>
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

        <Button type="submit" tone="cta" loading={isSubmitting} loadingText="Guardando..." className="ex-auth__block">
          Guardar contraseña
        </Button>
      </Stack>

      <Button
        data-form-dismiss
        type="button"
        tone="plain"
        className="ex-auth__block"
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
