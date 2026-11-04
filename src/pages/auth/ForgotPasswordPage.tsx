import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input, FormField } from '@/components/ui/Input'
import { FormAlert } from '@/components/ui/FormAlert'
import { useRequestPasswordReset } from '@/hooks/usePasswordReset'
import { getPasswordResetErrorMessage } from '@/pages/auth/auth-error-messages'
import { forgotPasswordSchema, type ForgotPasswordFormValues } from '@/schemas/auth.schema'

const RESEND_COOLDOWN_SECONDS = 120

export function ForgotPasswordPage() {
  const requestReset = useRequestPasswordReset()
  const [formError, setFormError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [sentEmail, setSentEmail] = useState('')
  const [secondsLeft, setSecondsLeft] = useState(0)
  const [resendError, setResendError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({ resolver: zodResolver(forgotPasswordSchema) })

  useEffect(() => {
    if (secondsLeft <= 0) return

    const interval = setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1))
    }, 1000)

    return () => clearInterval(interval)
  }, [secondsLeft > 0])

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    setFormError(null)
    try {
      await requestReset.mutateAsync(values.email)
      setSentEmail(values.email)
      setSecondsLeft(RESEND_COOLDOWN_SECONDS)
      setSent(true)
    } catch (error) {
      setFormError(getPasswordResetErrorMessage(error))
    }
  }

  const handleResend = async () => {
    if (secondsLeft > 0 || requestReset.isPending) return

    setResendError(null)
    try {
      await requestReset.mutateAsync(sentEmail)
      setSecondsLeft(RESEND_COOLDOWN_SECONDS)
    } catch (error) {
      setResendError(getPasswordResetErrorMessage(error))
    }
  }

  if (sent) {
    return (
      <Card className="p-6">
        <h1 className="mb-1 text-lg font-semibold text-text">Revisa tu correo</h1>
        <p className="mb-5 text-sm text-text-muted">
          Si el correo está registrado, recibirás un enlace para restablecer tu contraseña. Revisa también tu
          carpeta de spam.
        </p>

        {resendError && (
          <div className="mb-3">
            <FormAlert>{resendError}</FormAlert>
          </div>
        )}

        <Button
          type="button"
          variant="secondary"
          className="mb-3 w-full"
          loading={requestReset.isPending}
          disabled={secondsLeft > 0}
          onClick={handleResend}
        >
          {secondsLeft > 0 ? `Puedes reenviar en ${secondsLeft}s` : 'Reenviar enlace'}
        </Button>

        <Link
          to="/login"
          className="inline-flex w-full items-center justify-center rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-medium text-brand-700 transition-colors hover:border-brand-300 hover:bg-brand-50"
        >
          Volver a iniciar sesión
        </Link>
      </Card>
    )
  }

  return (
    <Card className="p-6">
      <h1 className="mb-1 text-lg font-semibold text-text">¿Olvidaste tu contraseña?</h1>
      <p className="mb-5 text-sm text-text-muted">
        Ingresa tu correo electrónico y te enviaremos un enlace para restablecerla.
      </p>

      <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <FormField
          label="Correo electrónico"
          htmlFor="email"
          error={errors.email?.message}
          required
        >
          <Input
            id="email"
            type="email"
            autoComplete="email"
            autoFocus
            error={errors.email?.message}
            {...register('email')}
          />
        </FormField>

        {formError && <FormAlert>{formError}</FormAlert>}

        <Button type="submit" loading={isSubmitting} className="mt-1 w-full py-3">
          {isSubmitting ? 'Enviando...' : 'Enviar enlace'}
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
