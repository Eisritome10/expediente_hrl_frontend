import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { AuthScreen } from '@/components/shared/AuthScreen'
import { Button } from '@/components/ui/button'
import { FormInput } from '@/components/shared/form/FormInput'
import { FormAlert } from '@/components/shared/FormAlert'
import { useConfirmPasswordReset } from '@/hooks/usePasswordReset'
import { getPasswordResetErrorMessage } from '@/pages/auth/auth-error-messages'
import { resetPasswordSchema, type ResetPasswordFormValues } from '@/schemas/auth.schema'
import { ApiError } from '@/types/common'

interface FormError {
  message: string
  /** Un enlace vencido o ya usado solo se resuelve pidiendo uno nuevo. */
  showRequestNewLink: boolean
}

function isTokenLinkError(error: unknown) {
  if (!(error instanceof ApiError)) return false
  const code = error.body?.code
  return code === 'PASSWORD_RESET_TOKEN_INVALID' || code === 'PASSWORD_RESET_TOKEN_EXPIRED'
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')

  if (!token) return <MissingTokenCard />

  return <ResetPasswordForm token={token} />
}

function MissingTokenCard() {
  return (
    <AuthScreen
      title="Enlace no válido"
      description="Este enlace no incluye un token de recuperación. Solicita uno nuevo para restablecer tu contraseña."
    >
      <Button asChild variant="outline" className="w-full">
        <Link to="/recuperar-contrasena">
          Solicitar un nuevo enlace
        </Link>
      </Button>
    </AuthScreen>
  )
}

function ResetPasswordForm({ token }: { token: string }) {
  const confirmReset = useConfirmPasswordReset()
  const navigate = useNavigate()
  const [formError, setFormError] = useState<FormError | null>(null)

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<ResetPasswordFormValues>({ mode: 'onTouched', reValidateMode: 'onChange', resolver: zodResolver(resetPasswordSchema) })

  const onSubmit = async (values: ResetPasswordFormValues) => {
    setFormError(null)
    try {
      await confirmReset.mutateAsync({ token, password: values.password })
      // No se inicia sesión automáticamente: el usuario entra con su contraseña nueva.
      navigate('/login', { replace: true })
    } catch (error) {
      setFormError({
        message: getPasswordResetErrorMessage(error),
        showRequestNewLink: isTokenLinkError(error),
      })
    }
  }

  return (
    <AuthScreen
      title="Restablecer contraseña"
      description="Elige una contraseña nueva para tu cuenta."
      footer={<Link to="/login" data-slot="auth-recovery" className="text-xs font-medium text-muted-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2">Volver a iniciar sesión</Link>}
    >
      <form data-slot="auth-form" className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <FormInput
          control={control}
          name="password"
          label="Contraseña nueva"
          id="password"
          type="password"
          autoComplete="new-password"
          autoFocus
          hint="Mínimo 8 caracteres."
          required
        />

        <FormInput
          control={control}
          name="confirmPassword"
          label="Confirmar contraseña"
          id="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
        />

        {formError && (
          <FormAlert>
            <span data-slot="auth-error-message" className="block">{formError.message}</span>
            {formError.showRequestNewLink && (
              <Link to="/recuperar-contrasena" data-slot="auth-error-link" className="mt-1 inline-block font-medium underline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2">
                Solicitar un nuevo enlace
              </Link>
            )}
          </FormAlert>
        )}

        <Button type="submit" loading={isSubmitting} className="w-full">
          {isSubmitting ? 'Guardando...' : 'Guardar contraseña'}
        </Button>
      </form>
    </AuthScreen>
  )
}
