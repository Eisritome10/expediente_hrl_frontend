import { Icon, LoginScreen, Stack } from '@hrl/core-ui'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import {
  parseLoginCredentials,
  resolveAuthenticatedRedirect,
  resolveLoginSubmitError,
  resolvePostLoginRedirect,
} from '@/pages/auth/login-helpers'

export function LoginPage() {
  const { login, user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  // Una contraseña temporal solo se puede cambiar desde la pantalla de cambio obligatorio.
  if (user) {
    return <Navigate to={resolveAuthenticatedRedirect(user)} replace />
  }

  const handleSubmit = async ({ username, password }: { username: string; password: string }) => {
    const credentials = parseLoginCredentials(username, password)
    let sessionUser
    try {
      sessionUser = await login(credentials.email, credentials.password)
    } catch (error) {
      throw new Error(resolveLoginSubmitError(error))
    }

    const from = (location.state as { from?: string } | null)?.from
    navigate(resolvePostLoginRedirect(sessionUser, from), { replace: true })
  }

  return (
    <LoginScreen
      backdrop="auto"
      systemName="OADI · Expediente"
      labels={{ username: 'Correo electrónico' }}
      onSubmit={handleSubmit}
      footer={
        <Stack gap={1} align="center" data-slot="login-footer" className="ex-auth__login-footer">
          <Link data-slot="login-recovery" to="/recuperar-contrasena" className="ex-link ex-auth__link ex-auth__login-link">
            ¿Olvidaste tu contraseña?
          </Link>
          <Link data-slot="login-back" to="/" className="ex-link ex-auth__link ex-auth__login-link">
            <Icon name="sh-arrow-right" size={14} className="ex-icon--back" />
            Volver a la ventanilla
          </Link>
        </Stack>
      }
    />
  )
}
