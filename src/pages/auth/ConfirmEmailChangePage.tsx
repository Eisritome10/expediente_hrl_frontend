import { useEffect, useRef } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { AuthFormPanel } from '@/components/layout/AuthFormPanel'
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
    <AuthFormPanel
      title="Enlace no válido"
      description="Este enlace no incluye un token de confirmación. Solicita el cambio de correo nuevamente desde Ajustes."
    >
      <Link to="/login" className={linkClassName}>
        Ir a iniciar sesión
      </Link>
    </AuthFormPanel>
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

    toast.success('Tu correo se actualizó correctamente.')
    if (isAuthenticated) {
      void refreshSession().then(() => navigate('/ajustes', { replace: true }))
    } else {
      navigate('/login', { replace: true })
    }
  }, [isSuccess, data, isAuthenticated, refreshSession, navigate])

  if (isError) {
    return (
      <AuthFormPanel
        title="No pudimos confirmar el cambio"
        description="El enlace de confirmación no se pudo aplicar."
      >
        <FormAlert>{getConfirmEmailChangeErrorMessage(error)}</FormAlert>

        <Link to={isAuthenticated ? '/ajustes' : '/login'} className={`${linkClassName} mt-4`}>
          {isAuthenticated ? 'Volver a Ajustes' : 'Volver a iniciar sesión'}
        </Link>
      </AuthFormPanel>
    )
  }

  if (isSuccess) {
    return (
      <AuthFormPanel
        title="Correo actualizado"
        description="Confirmamos tu nuevo correo electrónico. Te estamos redirigiendo a Ajustes."
      >
        <Link to={isAuthenticated ? '/ajustes' : '/login'} className={linkClassName}>
          {isAuthenticated ? 'Volver a Ajustes' : 'Ir a iniciar sesión'}
        </Link>
      </AuthFormPanel>
    )
  }

  return (
    <AuthFormPanel
      title="Confirmando tu nuevo correo…"
      description="Estamos aplicando el cambio. Esto toma unos segundos."
    >
      <div role="status" className="flex items-center gap-2 text-sm text-text-muted">
        <span
          className="size-4 animate-spin rounded-full border-2 border-brand-500 border-t-transparent"
          aria-hidden
        />
        <span>Confirmando…</span>
      </div>
    </AuthFormPanel>
  )
}
