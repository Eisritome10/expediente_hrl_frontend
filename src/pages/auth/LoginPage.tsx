import { LoginScreen, Stack } from '@hrl/core-ui'
import { Link, Navigate, useNavigate, useLocation } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useAuth } from '@/hooks/useAuth'
import { FORCED_PASSWORD_CHANGE_PATH, homePathForRole } from '@/lib/role-home'
import { ApiError } from '@/types/common'
import { getAuthErrorMessage } from '@/pages/auth/auth-error-messages'

const loginSchema = z.object({
  email: z.string().min(1, 'Ingresa tu correo electrónico.').email('Ingresa un correo válido.'),
  password: z.string().min(1, 'Ingresa tu contraseña.'),
})

type LoginFormValues = z.infer<typeof loginSchema>

export function LoginPage() {
  const { login, user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const { setValue, handleSubmit } = useForm<LoginFormValues>({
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
        throw new Error(getAuthErrorMessage(error))
      } else if (error instanceof Error && error.message) {
        throw error
      } else {
        throw new Error('No se pudo conectar con el servidor. Intenta nuevamente.')
      }
    }
  }

  return (
    <LoginScreen
      systemName="Iniciar sesión"
      labels={{
        username: 'Correo electrónico',
        password: 'Contraseña',
        submit: 'Ingresar',
        submitting: 'Ingresando...',
      }}
      // GAP-KIT: LoginScreen fija texto/autocomplete="username" y recorta username;
      // no permite type="email" ni autocomplete="email". Se adapta username a email.
      onSubmit={async ({ username, password }) => {
        setValue('email', username)
        setValue('password', password)
        // GAP-KIT: no expone campos ni errores individuales; conserva RHF + zod
        // al enviar y muestra sus mensajes en el aviso del kit. LoginScreen espera
        // esta promesa para mantener la carga y bloquear el botón durante el envío.
        await handleSubmit(onSubmit, (errors) => {
          throw new Error(
            [errors.email?.message, errors.password?.message].filter(Boolean).join(' '),
          )
        })()
      }}
      // GAP-KIT: sin slots de título/descripción; systemName conserva el título
      // y footer aloja la descripción y el enlace de recuperación.
      footer={
        <Stack gap={3} align="center">
          <Stack as="p" className="ex-login-description">
            Ingresa tus credenciales para continuar.
          </Stack>
          <Link to="/recuperar-contrasena" className="ex-login-recovery">
            ¿Olvidaste tu contraseña?
          </Link>
        </Stack>
      }
    />
  )
}
