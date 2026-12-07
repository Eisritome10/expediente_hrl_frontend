import { useEffect, useRef } from 'react'
import { Spinner } from '@hrl/core-ui'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { notify } from '@/lib/notify'
import { LinkButton } from '@/components/shared/LinkButton'
import { AuthScreen } from '@/components/shared/AuthScreen'
import { FormAlert } from '@/components/shared/FormAlert'
import { useAuth } from '@/hooks/useAuth'
import { useConfirmEmailChange } from '@/hooks/useSettings'
import { getConfirmEmailChangeErrorMessage } from '@/pages/auth/auth-error-messages'

/** Confirmación del cambio de correo (doble opt-in): `POST /auth/confirm-email-change` al montar. */
export function ConfirmEmailChangePage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')

  if (!token) return <MissingTokenCard />

  return <ConfirmEmailChange token={token} />
}

function MissingTokenCard() {
  return (
    <AuthScreen
      title="Enlace no válido"
      description="Este enlace no incluye un token de confirmación. Solicita el cambio de correo nuevamente desde Ajustes."
    >
      <LinkButton to="/login" tone="ghost" className="ex-auth__block">
        Ir a iniciar sesión
      </LinkButton>
    </AuthScreen>
  )
}

function ConfirmEmailChange({ token }: { token: string }) {
  const { isAuthenticated, refreshSession } = useAuth()
  const navigate = useNavigate()
  const { mutate, isSuccess, isError, data, error } = useConfirmEmailChange()

  // El token es de un solo uso: se confirma una única vez, aunque StrictMode monte el efecto dos veces.
  const startedRef = useRef(false)
  const handledRef = useRef(false)

  useEffect(() => {
    if (startedRef.current) return
    startedRef.current = true
    mutate(token)
  }, [mutate, token])

  useEffect(() => {
    if (!isSuccess || !data || handledRef.current) return
    handledRef.current = true

    notify.success('Tu correo se actualizó correctamente.')
    if (isAuthenticated) {
      void refreshSession().then(() => navigate('/ajustes', { replace: true }))
    } else {
      navigate('/login', { replace: true })
    }
  }, [isSuccess, data, isAuthenticated, refreshSession, navigate])

  if (isError) {
    return (
      <AuthScreen
        title="No pudimos confirmar el cambio"
        description="El enlace de confirmación no se pudo aplicar."
      >
        <FormAlert>{getConfirmEmailChangeErrorMessage(error)}</FormAlert>

        <LinkButton to={isAuthenticated ? '/ajustes' : '/login'} tone="ghost" className="ex-auth__block">
          {isAuthenticated ? 'Volver a Ajustes' : 'Volver a iniciar sesión'}
        </LinkButton>
      </AuthScreen>
    )
  }

  if (isSuccess) {
    return (
      <AuthScreen
        title="Correo actualizado"
        description="Confirmamos tu nuevo correo electrónico. Te estamos redirigiendo a Ajustes."
      >
        <LinkButton to={isAuthenticated ? '/ajustes' : '/login'} tone="ghost" className="ex-auth__block">
          {isAuthenticated ? 'Volver a Ajustes' : 'Ir a iniciar sesión'}
        </LinkButton>
      </AuthScreen>
    )
  }

  return (
    <AuthScreen
      title="Confirmando tu nuevo correo…"
      description="Estamos aplicando el cambio. Esto toma unos segundos."
    >
      <div data-slot="auth-confirming" className="ex-auth__confirming"><Spinner text={'Confirmando\u2026'} height={0} /></div>
    </AuthScreen>
  )
}
