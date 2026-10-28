import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { PasswordInput, FormField } from '@/components/ui/Input'
import { FormAlert } from '@/components/ui/FormAlert'
import { useConfirmPasswordReset } from '@/hooks/usePasswordReset'
import { getPasswordResetErrorMessage } from '@/pages/auth/auth-error-messages'
import { resetPasswordSchema, type ResetPasswordFormValues } from '@/schemas/auth.schema'
import { ApiError } from '@/types/common'

const linkClassName =
  'inline-flex w-full items-center justify-center rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-medium text-brand-700 transition-colors hover:border-brand-300 hover:bg-brand-50'

interface FormError {
  message: string
  /** Un enlace vencido o ya usado solo se resuelve pidiendo uno nuevo. */
  showRequestNewLink: boolean
}

function isTokenLinkError(error: unknown) {
  if (!(error instanceof ApiError)) return false
  const code = error.body?.errorCode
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
    <Card className="p-6">
      <h1 className="mb-1 text-lg font-semibold text-text">Enlace no válido</h1>
      <p className="mb-5 text-sm text-text-muted">
        Este enlace no incluye un token de recuperación. Solicita uno nuevo para restablecer tu contraseña.
      </p>

      <Link to="/recuperar-contrasena" className={linkClassName}>
        Solicitar un nuevo enlace
      </Link>
    </Card>
  )
}

function ResetPasswordForm({ token }: { token: string }) {
  const confirmReset = useConfirmPasswordReset()
  const navigate = useNavigate()
  const [formError, setFormError] = useState<FormError | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormValues>({ resolver: zodResolver(resetPasswordSchema) })

  const onSubmit = async (values: ResetPasswordFormValues) => {
    setFormError(null)
    try {
      const response = await confirmReset.mutateAsync({ token, password: values.password })
      toast.success(response.message)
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
    <Card className="p-6">
      <h1 className="mb-1 text-lg font-semibold text-text">Restablecer contraseña</h1>
      <p className="mb-5 text-sm text-text-muted">Elige una contraseña nueva para tu cuenta.</p>

      <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <FormField
          label="Contraseña nueva"
          htmlFor="password"
          hint="Mínimo 8 caracteres."
          error={errors.password?.message}
          required
        >
          <PasswordInput
            id="password"
            autoComplete="new-password"
            autoFocus
            error={errors.password?.message}
            {...register('password')}
          />
        </FormField>

        <FormField
          label="Confirmar contraseña"
          htmlFor="confirmPassword"
          error={errors.confirmPassword?.message}
          required
        >
          <PasswordInput
            id="confirmPassword"
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />
        </FormField>

        {formError && (
          <FormAlert>
            <span className="block">{formError.message}</span>
            {formError.showRequestNewLink && (
              <Link to="/recuperar-contrasena" className="mt-1 inline-block font-medium underline">
                Solicitar un nuevo enlace
              </Link>
            )}
          </FormAlert>
        )}

        <Button type="submit" loading={isSubmitting} className="mt-1 w-full py-3">
          {isSubmitting ? 'Guardando...' : 'Guardar contraseña'}
        </Button>
      </form>

      <p className="mt-4 text-center text-sm">
        <Link to="/login" className="font-medium text-brand-700 hover:underline">
          Volver a iniciar sesión
        </Link>
      </p>
    </Card>
  )
}
