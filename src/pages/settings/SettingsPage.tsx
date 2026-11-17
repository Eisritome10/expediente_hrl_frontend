import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { notify } from '@/lib/notify'
import { Alert, Avatar, Badge, Button, Card, Grid, Icon, Stack, Tabs } from '@hrl/core-ui'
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
    <Stack gap={5} className="ex-settings">
      <Stack gap={1} role="group" aria-label="Secciones de ajustes">
        <Tabs
          tabs={[
            { key: 'cuenta', label: 'Cuenta' },
            { key: 'contrasena', label: 'Contraseña' },
            { key: 'correo', label: 'Correo' },
          ]}
          active={active}
          onChange={setActive}
        />
      </Stack>
      {/* hrl-nativo: el kit no incluye paneles de Tabs; hidden conserva los formularios montados. */}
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
    <Card
      title="Cuenta"
      subtitle="Estos datos los administra el sistema. Para corregirlos, contacta al administrador."
    >
      <Stack gap={4}>
        <Grid as="dl" gap={4} className="ex-settings-details">
          <Stack gap={1}>
            {/* hrl-nativo: dt/dd conservan la semántica de los datos de solo lectura, sin equivalente en el kit. */}
            <dt className="ex-settings-label">Nombre completo</dt>
            <dd className="ex-settings-value">
              <Stack direction="row" gap={2} align="center">
                <Avatar name={fullName} size="sm" />
                {fullName}
              </Stack>
            </dd>
          </Stack>
          <Stack gap={1}>
            {/* hrl-nativo: etiqueta y valor de la lista de datos de la cuenta. */}
            <dt className="ex-settings-label">Correo electrónico</dt>
            <dd className="ex-settings-value">{email}</dd>
          </Stack>
          <Stack gap={1}>
            {/* hrl-nativo: etiqueta y valor de la lista de datos de la cuenta. */}
            <dt className="ex-settings-label">Rol</dt>
            <dd className="ex-settings-value">
              <Badge label={role === null ? 'Investigador' : role ? ROLE_LABELS[role] : '—'} />
            </dd>
          </Stack>
        </Grid>

        {isError && (
          <Alert tone="warning">
            No se pudieron cargar los datos de tu cuenta; se muestra la información de la sesión.
          </Alert>
        )}
      </Stack>
    </Card>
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
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    mode: 'onChange',
    reValidateMode: 'onChange',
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
      notify.success('Contraseña actualizada. Inicia sesión con tu nueva contraseña.')
      reset()
      logout()
    } catch (error) {
      setFormError(getChangePasswordErrorMessage(error))
    }
  }

  return (
    <Card
      title="Contraseña"
      subtitle="Ingresa tu contraseña actual y elige una nueva para tu cuenta."
    >
      {/* hrl-nativo: form conserva el envío accesible con Enter y la validación de react-hook-form. */}
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Stack gap={4}>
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
            // hrl-nativo: ul/li y el punto decorativo expresan la lista de requisitos; el kit no tiene checklist.
            <ul className="ex-settings-requirements" aria-label="Requisitos de la contraseña">
              {passwordRequirements.map((requirement) => (
                <li
                  key={requirement.label}
                  className="ex-settings-requirement"
                  data-met={requirement.met}
                >
                  {requirement.met ? <Icon name="sh-ok" size={13} /> : <span aria-hidden>•</span>}
                  {requirement.label}
                </li>
              ))}
            </ul>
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

          <Button type="submit" loading={isSubmitting} loadingText="Guardando..." className="ex-settings-submit">
            {isSubmitting ? 'Guardando...' : 'Cambiar contraseña'}
          </Button>
        </Stack>
      </form>
    </Card>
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
  } = useForm<ChangeEmailFormValues>({
    resolver: zodResolver(changeEmailSchema),
    mode: 'onChange',
    reValidateMode: 'onChange',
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
    <Card
      title="Correo electrónico"
      subtitle="El cambio se confirma desde el correo nuevo: te enviaremos un enlace y tu cuenta seguirá igual hasta que lo abras."
    >
      {/* hrl-nativo: form conserva el envío accesible con Enter y la validación de react-hook-form. */}
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Stack gap={4}>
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
              {/* hrl-nativo: énfasis en el correo de destino dentro del aviso del kit. */}
              <span className="ex-settings-email">{sentTo}</span>. El cambio se aplicará cuando lo confirmes.
            </Alert>
          )}

          {formError && <FormAlert>{formError}</FormAlert>}

          <Button type="submit" loading={isSubmitting} loadingText="Enviando..." className="ex-settings-submit">
            {isSubmitting ? 'Enviando...' : 'Solicitar cambio de correo'}
          </Button>
        </Stack>
      </form>
    </Card>
  )
}
