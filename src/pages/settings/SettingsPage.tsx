import { ignoreNonUserBlur } from '@/lib/field-blur'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Check } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { COMMITTEE_COLOR_CLASSES } from '@/features/protocolos/components/committee-colors'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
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
    <Tabs value={active} onBlurCapture={ignoreNonUserBlur} onValueChange={setActive} className="mx-auto w-full max-w-2xl gap-6">
      <div data-slot="settings-sections" role="group" aria-label="Secciones de ajustes">
        <TabsList>
          <TabsTrigger value="cuenta">Cuenta</TabsTrigger>
          <TabsTrigger value="contrasena">Contraseña</TabsTrigger>
          <TabsTrigger value="correo">Correo</TabsTrigger>
        </TabsList>
      </div>
      <TabsContent value="cuenta" forceMount className="data-[state=inactive]:hidden">
        <AccountCard />
      </TabsContent>
      <TabsContent value="contrasena" forceMount className="data-[state=inactive]:hidden">
        <PasswordCard />
      </TabsContent>
      <TabsContent value="correo" forceMount className="data-[state=inactive]:hidden">
        <EmailCard />
      </TabsContent>
    </Tabs>
  )
}

function AccountCard() {
  const { user } = useAuth()
  const { data: profile, isLoading, isError } = useOwnProfile()

  const role = profile ? profile.role : user?.role
  const fullName = isLoading ? 'Cargando…' : (profile?.fullName ?? user?.username ?? '—')
  const email = isLoading ? 'Cargando…' : (profile?.email ?? user?.email ?? '—')

  return (
    <section data-slot="settings-section">
      <Card>
        <CardHeader>
          <h2 data-slot="settings-title" className="text-title font-semibold">Cuenta</h2>
          <p data-slot="settings-help" className="text-xs text-muted-foreground">Estos datos los administra el sistema. Para corregirlos, contacta al administrador.</p>
        </CardHeader>
        <CardContent>
          <div data-slot="settings-fields" className="flex flex-col gap-4">
            <dl data-slot="settings-details" className="grid grid-cols-[repeat(auto-fit,minmax(min(240px,100%),1fr))] gap-4">
              <div data-slot="settings-detail" className="flex min-w-0 flex-col gap-1">
                <dt data-slot="settings-label" className="font-mono text-xs font-medium tracking-wide text-muted-foreground uppercase">Nombre completo</dt>
                <dd data-slot="settings-value" className="min-w-0 text-sm [overflow-wrap:anywhere]">
                  <div data-slot="settings-name" className="flex min-w-0 items-center gap-2">
                    <Avatar size="sm" aria-hidden="true">
                      <AvatarFallback>
                        {fullName.replace(/[^\p{L}\s]/gu, ' ').split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]).join('').toUpperCase() || '?'}
                      </AvatarFallback>
                    </Avatar>
                    {fullName}
                  </div>
                </dd>
              </div>
              <div data-slot="settings-detail" className="flex min-w-0 flex-col gap-1">
                <dt data-slot="settings-label" className="font-mono text-xs font-medium tracking-wide text-muted-foreground uppercase">Correo electrónico</dt>
                <dd data-slot="settings-value" className="min-w-0 text-sm [overflow-wrap:anywhere]">{email}</dd>
              </div>
              <div data-slot="settings-detail" className="flex min-w-0 flex-col gap-1">
                <dt data-slot="settings-label" className="font-mono text-xs font-medium tracking-wide text-muted-foreground uppercase">Rol</dt>
                <dd data-slot="settings-value" className="min-w-0 text-sm [overflow-wrap:anywhere]">
                  <Badge className={role === 'CIC' || role === 'CIEI' ? COMMITTEE_COLOR_CLASSES[role] : undefined}>{role === null ? 'Investigador' : role ? ROLE_LABELS[role] : '—'}</Badge>
                </dd>
              </div>
            </dl>

            {isError && (
              <Alert role="status" className="bg-warning-soft text-warning-foreground">
                <AlertDescription className="block text-warning-foreground">
                  No se pudieron cargar los datos de tu cuenta; se muestra la información de la sesión.
                </AlertDescription>
              </Alert>
            )}
          </div>
        </CardContent>
      </Card>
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
    <section data-slot="settings-section">
      <Card>
        <CardHeader>
          <h2 data-slot="settings-title" className="text-title font-semibold">Contraseña</h2>
          <p data-slot="settings-help" className="text-xs text-muted-foreground">Ingresa tu contraseña actual y elige una nueva para tu cuenta.</p>
        </CardHeader>
        <CardContent>
          <form data-slot="settings-form" onSubmit={handleSubmit(onSubmit)} noValidate>
            <div data-slot="settings-fields" className="flex flex-col gap-4">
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
                <ul data-slot="settings-requirements" className="flex list-none flex-wrap gap-x-3 gap-y-1 text-xs" aria-label="Requisitos de la contraseña">
                  {passwordRequirements.map((requirement) => (
                    <li
                      key={requirement.label}
                      data-slot="settings-requirement"
                      className="flex items-center gap-1 text-muted-foreground data-[met=true]:text-success-foreground"
                      data-met={requirement.met}
                    >
                      {requirement.met ? <Check aria-hidden="true" className="size-[13px] shrink-0" /> : <span aria-hidden>•</span>}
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

              <Button type="submit" loading={isSubmitting} className="mt-1 self-start">
                {isSubmitting ? 'Guardando...' : 'Cambiar contraseña'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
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
    <section data-slot="settings-section">
      <Card>
        <CardHeader>
          <h2 data-slot="settings-title" className="text-title font-semibold">Correo electrónico</h2>
          <p data-slot="settings-help" className="text-xs text-muted-foreground">El cambio se confirma desde el correo nuevo: te enviaremos un enlace y tu cuenta seguirá igual hasta que lo abras.</p>
        </CardHeader>
        <CardContent>
          <form data-slot="settings-form" onSubmit={handleSubmit(onSubmit)} noValidate>
            <div data-slot="settings-fields" className="flex flex-col gap-4">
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
                <Alert role="status" className="bg-success-soft text-success-foreground">
                  <AlertDescription className="block text-success-foreground">
                    Te enviamos un enlace de confirmación a{' '}
                    <span data-slot="settings-email" className="font-medium [overflow-wrap:anywhere]">{sentTo}</span>. El cambio se aplicará cuando lo confirmes.
                  </AlertDescription>
                </Alert>
              )}

              {formError && <FormAlert>{formError}</FormAlert>}

              <Button type="submit" loading={isSubmitting} className="mt-1 self-start">
                {isSubmitting ? 'Enviando...' : 'Solicitar cambio de correo'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </section>
  )
}
