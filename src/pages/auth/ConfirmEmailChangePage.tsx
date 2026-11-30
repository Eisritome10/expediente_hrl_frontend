import { useEffect, useRef } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { notify } from '@/lib/notify'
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
      <Button asChild variant="outline" className="w-full">
        <Link to="/login">
          Ir a iniciar sesión
        </Link>
      </Button>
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

        <Button asChild variant="outline" className="w-full">
          <Link to={isAuthenticated ? '/ajustes' : '/login'}>
            {isAuthenticated ? 'Volver a Ajustes' : 'Volver a iniciar sesión'}
          </Link>
        </Button>
      </AuthScreen>
    )
  }

  if (isSuccess) {
    return (
      <AuthScreen
        title="Correo actualizado"
        description="Confirmamos tu nuevo correo electrónico. Te estamos redirigiendo a Ajustes."
      >
        <Button asChild variant="outline" className="w-full">
          <Link to={isAuthenticated ? '/ajustes' : '/login'}>
            {isAuthenticated ? 'Volver a Ajustes' : 'Ir a iniciar sesión'}
          </Link>
        </Button>
      </AuthScreen>
    )
  }

  return (
    <AuthScreen
      title="Confirmando tu nuevo correo…"
      description="Estamos aplicando el cambio. Esto toma unos segundos."
    >
      <div data-slot="auth-confirming" role="status" className="flex items-center gap-2 text-xs text-muted-foreground">
        <Loader2 aria-hidden="true" className="size-4 animate-spin" />
        Confirmando…
      </div>
    </AuthScreen>
  )
}
