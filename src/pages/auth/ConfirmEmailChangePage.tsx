import { useEffect, useRef } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Card } from '@/components/ui/Card'
import { FormAlert } from '@/components/ui/FormAlert'
import { useAuth } from '@/hooks/useAuth'
import { useConfirmEmailChange } from '@/hooks/useSettings'
import { getConfirmEmailChangeErrorMessage } from '@/pages/auth/auth-error-messages'

const linkClassName =
  'inline-flex w-full items-center justify-center rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-medium text-brand-700 transition-colors hover:border-brand-300 hover:bg-brand-50'

/** Confirmación del cambio de correo (doble opt-in): `POST /auth/confirm-email-change` al montar. */
export function ConfirmEmailChangePage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')

  if (!token) return <MissingTokenCard />

  return <ConfirmEmailChange token={token} />
}

function MissingTokenCard() {
  return (
    <Card className="p-6">
      <h1 className="mb-1 text-lg font-semibold text-text">Enlace no válido</h1>
      <p className="mb-5 text-sm text-text-muted">
        Este enlace no incluye un token de confirmación. Solicita el cambio de correo nuevamente desde Ajustes.
      </p>

      <Link to="/login" className={linkClassName}>
        Ir a iniciar sesión
      </Link>
    </Card>
  )
}

function ConfirmEmailChange({ token }: { token: string }) {
  const { isAuthenticated, logout, refreshSession } = useAuth()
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

    if (data.passwordReset) {
      // La contraseña anterior ya no sirve: la sesión se cierra ANTES de navegar a login,
      // así LoginPage no rebota a un usuario que ya no puede operar.
      logout()
      toast.success('Tu correo se actualizó. Te enviamos una contraseña temporal al correo nuevo.')
      return
    }

    toast.success('Tu correo se actualizó correctamente.')
    if (isAuthenticated) {
      void refreshSession().then(() => navigate('/ajustes', { replace: true }))
    } else {
      navigate('/login', { replace: true })
    }
  }, [isSuccess, data, isAuthenticated, logout, refreshSession, navigate])

  if (isError) {
    return (
      <Card className="p-6">
        <h1 className="mb-1 text-lg font-semibold text-text">No pudimos confirmar el cambio</h1>
        <p className="mb-5 text-sm text-text-muted">El enlace de confirmación no se pudo aplicar.</p>

        <FormAlert>{getConfirmEmailChangeErrorMessage(error)}</FormAlert>

        <Link to={isAuthenticated ? '/ajustes' : '/login'} className={`${linkClassName} mt-4`}>
          {isAuthenticated ? 'Volver a Ajustes' : 'Volver a iniciar sesión'}
        </Link>
      </Card>
    )
  }

  if (isSuccess && data?.passwordReset) {
    return (
      <Card className="p-6">
        <h1 className="mb-1 text-lg font-semibold text-text">Correo actualizado</h1>
        <p className="mb-5 text-sm text-text-muted">
          Confirmamos tu nuevo correo electrónico. Te enviamos una contraseña temporal al correo nuevo: inicia sesión
          con ella y cámbiala.
        </p>

        <Link to="/login" className={linkClassName}>
          Ir a iniciar sesión
        </Link>
      </Card>
    )
  }

  return (
    <Card className="p-6">
      <h1 className="mb-1 text-lg font-semibold text-text">
        {isSuccess ? 'Correo actualizado' : 'Confirmando tu nuevo correo…'}
      </h1>
      <p className="mb-5 text-sm text-text-muted">
        {isSuccess ? 'Te estamos redirigiendo a Ajustes.' : 'Estamos aplicando el cambio. Esto toma unos segundos.'}
      </p>

      {!isSuccess && (
        <div role="status" className="flex items-center gap-2 text-sm text-text-muted">
          <span
            className="size-4 animate-spin rounded-full border-2 border-brand-500 border-t-transparent"
            aria-hidden
          />
          <span>Confirmando…</span>
        </div>
      )}
    </Card>
  )
}
