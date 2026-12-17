import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { LinkButton } from '@/components/shared/LinkButton'
import { AuthScreen } from '@/components/shared/AuthScreen'
import { Button, Stack } from '@hrl/core-ui'
import { FormInput } from '@/components/shared/form/FormInput'
import { FormAlert } from '@/components/shared/FormAlert'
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
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<ForgotPasswordFormValues>({ mode: 'onTouched', reValidateMode: 'onChange', resolver: zodResolver(forgotPasswordSchema) })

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
      <AuthScreen
        title="Revisa tu correo"
        description={
          <>
            Si el correo está registrado, recibirás un enlace para restablecer tu contraseña. Revisa también tu
            carpeta de spam.
          </>
        }
      >
        {resendError && (
          <FormAlert>{resendError}</FormAlert>
        )}

        <Button
          type="button"
          tone="plain"
          className="ex-auth__block"
          loading={requestReset.isPending}
          loadingText="Reenviar enlace"
          disabled={secondsLeft > 0 || requestReset.isPending}
          onClick={handleResend}
        >
          <span data-slot="auth-resend-label" className={secondsLeft > 0 ? 'ex-auth__resend-label' : undefined}>
            {secondsLeft > 0 ? `Puedes reenviar en ${secondsLeft}s` : 'Reenviar enlace'}
          </span>
        </Button>

        <LinkButton to="/login" tone="ghost" className="ex-auth__block">
          Volver a iniciar sesión
        </LinkButton>
      </AuthScreen>
    )
  }

  return (
    <AuthScreen
      title="¿Olvidaste tu contraseña?"
      description="Ingresa tu correo electrónico y te enviaremos un enlace para restablecerla."
      footer={<Link to="/login" data-slot="auth-recovery" className="ex-link ex-auth__link">Volver a iniciar sesión</Link>}
    >
      <Stack as="form" gap={4} data-slot="auth-form" className="ex-auth__form" onSubmit={handleSubmit(onSubmit)} {...{ noValidate: true }}>
        <FormInput
          control={control}
          name="email"
          label="Correo electrónico"
          id="email"
          type="email"
          autoComplete="email"
          autoFocus
          required
        />

        {formError && <FormAlert>{formError}</FormAlert>}

        <Button type="submit" tone="cta" loading={isSubmitting} loadingText="Enviando..." className="ex-auth__block">
          Enviar enlace
        </Button>
      </Stack>
    </AuthScreen>
  )
}
