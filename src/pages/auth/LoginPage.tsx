import { useState } from 'react'
import { AuthScreen } from '@/components/shared/AuthScreen'
import { FormAlert } from '@/components/shared/FormAlert'
import { FormInput } from '@/components/shared/form/FormInput'
import { Button, Icon, Stack } from '@hrl/core-ui'
import { Link, Navigate, useNavigate, useLocation } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useAuth } from '@/hooks/useAuth'
import { FORCED_PASSWORD_CHANGE_PATH, homePathForRole } from '@/lib/role-home'
import { ApiError } from '@/types/common'
import { getAuthErrorMessage } from '@/pages/auth/auth-error-messages'

const loginSchema = z.object({
  email: z.string().trim().min(1, 'Ingresa tu correo electrónico.').email('Ingresa un correo válido.'),
  password: z.string().min(1, 'Ingresa tu contraseña.'),
})

type LoginFormValues = z.infer<typeof loginSchema>

export function LoginPage() {
  const { login, user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [formError, setFormError] = useState<string | null>(null)
  const { control, handleSubmit, formState: { isSubmitting } } = useForm<LoginFormValues>({ mode: 'onTouched', reValidateMode: 'onChange',
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  // Una contraseña temporal solo se puede cambiar desde la pantalla de cambio obligatorio.
  if (user) {
    return (
      <Navigate
        to={user.mustChangePassword ? FORCED_PASSWORD_CHANGE_PATH : homePathForRole(user.role)}
        replace
      />
    )
  }

  const onSubmit = async (values: LoginFormValues) => {
    setFormError(null)
    try {
      const sessionUser = await login(values.email, values.password)
      const from = (location.state as { from?: string } | null)?.from
      // Un investigador nunca aterriza en el panel administrativo, aunque haya llegado desde una ruta de admin.
      // Con contraseña temporal, la pantalla de cambio obligatorio es el único destino hasta cambiarla.
      const redirectTo = sessionUser.mustChangePassword
        ? FORCED_PASSWORD_CHANGE_PATH
        : sessionUser.role === null || sessionUser.role === 'CIC' || sessionUser.role === 'CIEI'
          ? homePathForRole(sessionUser.role)
          : (from ?? '/')
      navigate(redirectTo, { replace: true })
    } catch (error) {
      if (error instanceof ApiError) {
        setFormError(getAuthErrorMessage(error))
      } else if (error instanceof Error && error.message) {
        setFormError(error.message)
      } else {
        setFormError('No se pudo conectar con el servidor. Intenta nuevamente.')
      }
    }
  }

  return (
    <AuthScreen
      title="Iniciar sesión"
      description="Ingresa tus credenciales para continuar."
      back={
        <Link data-slot="login-back" to="/" className="ex-link ex-auth__link">
          <Icon name="sh-arrow-right" size={14} className="ex-icon--back" />
          Volver a la ventanilla
        </Link>
      }
      footer={
        <Link data-slot="login-recovery" to="/recuperar-contrasena" className="ex-link ex-auth__link">
          ¿Olvidaste tu contraseña?
        </Link>
      }
    >
      <Stack as="form" gap={4} data-slot="login-form" className="ex-auth__form" {...{ noValidate: true }} onSubmit={handleSubmit(onSubmit, () => setFormError(null))}>
        {formError && (
          <FormAlert>
            <span data-slot="login-error-title" className="ex-auth__error-title">No se pudo ingresar</span>
            <span data-slot="login-error-message" className="ex-auth__error-message">{formError}</span>
          </FormAlert>
        )}
        <FormInput control={control} name="email" label="Correo electrónico" type="email" autoComplete="email" autoFocus required />
        <FormInput control={control} name="password" label="Contraseña" type="password" autoComplete="current-password" required />
        <Button type="submit" tone="cta" loading={isSubmitting} loadingText="Ingresando..." className="ex-auth__block">
          Ingresar
        </Button>
      </Stack>
    </AuthScreen>
  )
}
