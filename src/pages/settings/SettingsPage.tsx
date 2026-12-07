import { ignoreNonUserBlur } from '@/lib/field-blur'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Alert, Avatar, Badge, Button, Grid, Icon, Stack, Tabs } from '@hrl/core-ui'
import { FormInput } from '@/components/shared/form/FormInput'
import { FormAlert } from '@/components/shared/FormAlert'
import { useAuth } from '@/hooks/useAuth'
import { useChangeOwnPassword, useOwnProfile, useRequestEmailChange } from '@/hooks/useSettings'
import { getChangePasswordErrorMessage, getEmailChangeErrorMessage } from '@/pages/auth/auth-error-messages'
import { STRONG_PASSWORD_MESSAGE } from '@/lib/password-policy'
import {
  changeEmailSchema,
  changePasswordSchema,
  type ChangeEmailFormValues,
  type ChangePasswordFormValues,
} from '@/schemas/auth.schema'
import type { UserRole } from '@/types/auth'

const ROLE_LABELS: Record<UserRole, string> = {
  SUPERADMIN: 'SUPER ADMINISTRADOR',
  ADMIN: 'ADMINISTRADOR',
  CIC: 'CIC',
  CIEI: 'CIEI',
  INVESTIGADOR: 'Investigador',
}

/** Pantalla de autoservicio de la cuenta: datos, contraseña y correo. */
export function SettingsPage() {
  const [active, setActive] = useState('cuenta')

  return (
    <Stack gap={5} className="ex-admin__settings" onBlurCapture={ignoreNonUserBlur}>
      <div data-slot="settings-sections" role="group" aria-label="Secciones de ajustes">
        <Tabs tabs={[{ key: 'cuenta', label: 'Cuenta' }, { key: 'contrasena', label: 'Contraseña' }, { key: 'correo', label: 'Correo' }]} active={active} onChange={setActive} />
      </div>
      <div hidden={active !== 'cuenta'}>
        <AccountCard />
      </div>
      <div hidden={active !== 'contrasena'}>
        <PasswordCard />
      </div>
      <div hidden={active !== 'correo'}>
        <EmailCard />
      </div>
    </Stack>
  )
}

function AccountCard() {
  const { user } = useAuth()
  const { data: profile, isLoading, isError } = useOwnProfile()

  const role = profile ? profile.role : user?.role
  const fullName = isLoading ? 'Cargando…' : (profile?.fullName ?? user?.username ?? '—')
  const email = isLoading ? 'Cargando…' : (profile?.email ?? user?.email ?? '—')

  return (
    <section data-slot="settings-section" className="ex-surface ex-admin__settings-section">
      <Stack gap={2} className="ex-admin__settings-header">
        <h2 data-slot="settings-title" className="ex-admin__settings-title">Cuenta</h2>
        <p data-slot="settings-help" className="ex-admin__settings-help">Estos datos los administra el sistema. Para corregirlos, contacta al administrador.</p>
      </Stack>
      <div>
        <Stack gap={4} data-slot="settings-fields" className="ex-admin__settings-fields">
          <Grid as="dl" min={240} gap={4} data-slot="settings-details" className="ex-admin__settings-details">
            <Stack gap={1} data-slot="settings-detail" className="ex-admin__settings-detail">
              <dt data-slot="settings-label" className="ex-admin__settings-label">Nombre completo</dt>
              <dd data-slot="settings-value" className="ex-admin__settings-value">
                <Stack direction="row" align="center" gap={2} data-slot="settings-name" className="ex-admin__settings-name">
                  <Avatar size="sm" name={fullName} />
                  {fullName}
                </Stack>
              </dd>
            </Stack>
            <Stack gap={1} data-slot="settings-detail" className="ex-admin__settings-detail">
              <dt data-slot="settings-label" className="ex-admin__settings-label">Correo electrónico</dt>
              <dd data-slot="settings-value" className="ex-admin__settings-value">{email}</dd>
            </Stack>
            <Stack gap={1} data-slot="settings-detail" className="ex-admin__settings-detail">
              <dt data-slot="settings-label" className="ex-admin__settings-label">Rol</dt>
              <dd data-slot="settings-value" className="ex-admin__settings-value">
                <Badge tone={role === 'CIC' ? 'info' : role === 'CIEI' ? 'warn' : 'none'} label={role === null ? 'Investigador' : role ? ROLE_LABELS[role] : '—'} />
              </dd>
            </Stack>
          </Grid>

          {isError && (
            <Alert tone="warning">
                No se pudieron cargar los datos de tu cuenta; se muestra la información de la sesión.
            </Alert>
          )}
        </Stack>
      </div>
    </section>
  )
}

function PasswordCard() {
  const { logout } = useAuth()
  const changePassword = useChangeOwnPassword()
  const [formError, setFormError] = useState<string | null>(null)

  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { isSubmitting },
  } = useForm<ChangePasswordFormValues>({ mode: 'onTouched', reValidateMode: 'onChange',
    resolver: zodResolver(changePasswordSchema),
  })

  const newPassword = watch('newPassword') ?? ''

  const passwordRequirements = [
    { label: '8 caracteres o más', met: newPassword.length >= 8 },
    { label: 'Una mayúscula', met: /[A-Z]/.test(newPassword) },
    { label: 'Una minúscula', met: /[a-z]/.test(newPassword) },
    { label: 'Un número', met: /\d/.test(newPassword) },
    { label: 'Un símbolo especial', met: /[^A-Za-z0-9]/.test(newPassword) },
  ]

  const onSubmit = async (values: ChangePasswordFormValues) => {
    setFormError(null)
    try {
      await changePassword.mutateAsync({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      })
      reset()
      logout()
    } catch (error) {
      setFormError(getChangePasswordErrorMessage(error))
    }
  }

  return (
    <section data-slot="settings-section" className="ex-surface ex-admin__settings-section">
      <Stack gap={2} className="ex-admin__settings-header">
        <h2 data-slot="settings-title" className="ex-admin__settings-title">Contraseña</h2>
        <p data-slot="settings-help" className="ex-admin__settings-help">Ingresa tu contraseña actual y elige una nueva para tu cuenta.</p>
      </Stack>
      <div>
        <form data-slot="settings-form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <Stack gap={4} data-slot="settings-fields" className="ex-admin__settings-fields">
            <FormInput
              control={control}
              name="currentPassword"
              label="Contraseña actual"
              id="currentPassword"
              type="password"
              autoComplete="current-password"
              required
            />

            <FormInput
              control={control}
              name="newPassword"
              label="Contraseña nueva"
              id="newPassword"
              type="password"
              autoComplete="new-password"
              hint={STRONG_PASSWORD_MESSAGE}
              required
            />

            {newPassword.length > 0 && (
              <Stack as="ul" direction="row" wrap gap={1} data-slot="settings-requirements" className="ex-admin__settings-requirements" aria-label="Requisitos de la contraseña">
                {passwordRequirements.map((requirement) => (
                  <Stack as="li" direction="row" align="center" gap={1}
                    key={requirement.label}
                    data-slot="settings-requirement"
                    className="ex-admin__settings-requirement"
                    data-met={requirement.met}
                  >
                    {requirement.met ? <Icon name="sh-check" size={13} /> : <span aria-hidden>•</span>}
                    {requirement.label}
                  </Stack>
                ))}
              </Stack>
            )}

            <FormInput
              control={control}
              name="confirmPassword"
              label="Confirmar contraseña nueva"
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              required
            />

            {formError && <FormAlert>{formError}</FormAlert>}

            <Button type="submit" loading={isSubmitting} loadingText="Guardando..." className="ex-admin__settings-submit">
              {isSubmitting ? 'Guardando...' : 'Cambiar contraseña'}
            </Button>
          </Stack>
        </form>
      </div>
    </section>
  )
}

function EmailCard() {
  const requestEmailChange = useRequestEmailChange()
  const [formError, setFormError] = useState<string | null>(null)
  const [sentTo, setSentTo] = useState<string | null>(null)

  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<ChangeEmailFormValues>({ mode: 'onTouched', reValidateMode: 'onChange',
    resolver: zodResolver(changeEmailSchema),
  })

  const onSubmit = async (values: ChangeEmailFormValues) => {
    setFormError(null)
    setSentTo(null)
    try {
      await requestEmailChange.mutateAsync(values.email)
      setSentTo(values.email)
      reset()
    } catch (error) {
      setFormError(getEmailChangeErrorMessage(error))
    }
  }

  return (
    <section data-slot="settings-section" className="ex-surface ex-admin__settings-section">
      <Stack gap={2} className="ex-admin__settings-header">
        <h2 data-slot="settings-title" className="ex-admin__settings-title">Correo electrónico</h2>
        <p data-slot="settings-help" className="ex-admin__settings-help">El cambio se confirma desde el correo nuevo: te enviaremos un enlace y tu cuenta seguirá igual hasta que lo abras.</p>
      </Stack>
      <div>
        <form data-slot="settings-form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <Stack gap={4} data-slot="settings-fields" className="ex-admin__settings-fields">
            <FormInput
              control={control}
              name="email"
              label="Correo nuevo"
              id="email"
              type="email"
              autoComplete="email"
              hint="Debe ser un correo al que tengas acceso: ahí llegará el enlace de confirmación."
              required
            />

            {sentTo && (
              <Alert tone="success">
                  Te enviamos un enlace de confirmación a{' '}
                  <span data-slot="settings-email" className="ex-admin__settings-email">{sentTo}</span>. El cambio se aplicará cuando lo confirmes.
              </Alert>
            )}

            {formError && <FormAlert>{formError}</FormAlert>}

            <Button type="submit" loading={isSubmitting} loadingText="Enviando..." className="ex-admin__settings-submit">
              {isSubmitting ? 'Enviando...' : 'Solicitar cambio de correo'}
            </Button>
          </Stack>
        </form>
      </div>
    </section>
  )
}
