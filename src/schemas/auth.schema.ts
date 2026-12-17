import { z } from 'zod'
import { STRONG_PASSWORD_MESSAGE, STRONG_PASSWORD_REGEX } from '@/lib/password-policy'

export const forgotPasswordSchema = z.object({
  email: z.string().min(1, 'Ingresa tu correo electrónico.').trim().email('Ingresa un correo válido.'),
})

export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(1, 'Ingresa tu contraseña nueva.')
      .regex(STRONG_PASSWORD_REGEX, STRONG_PASSWORD_MESSAGE),
    confirmPassword: z.string().min(1, 'Confirma tu contraseña.'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Las contraseñas no coinciden.',
  })

export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Ingresa tu contraseña actual.'),
    newPassword: z
      .string()
      .min(1, 'Ingresa tu contraseña nueva.')
      .regex(STRONG_PASSWORD_REGEX, STRONG_PASSWORD_MESSAGE),
    confirmPassword: z.string().min(1, 'Confirma la nueva contraseña.'),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Las contraseñas no coinciden.',
  })
  .refine((values) => values.newPassword !== values.currentPassword, {
    path: ['newPassword'],
    message: 'La nueva contraseña debe ser distinta de la actual.',
  })

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>

export const forcedPasswordChangeSchema = z
  .object({
    newPassword: z
      .string()
      .min(1, 'Ingresa tu contraseña nueva.')
      .regex(STRONG_PASSWORD_REGEX, STRONG_PASSWORD_MESSAGE),
    confirmPassword: z.string().min(1, 'Confirma la nueva contraseña.'),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Las contraseñas no coinciden.',
  })

export type ForcedPasswordChangeFormValues = z.infer<typeof forcedPasswordChangeSchema>

export const changeEmailSchema = z.object({
  email: z.string().min(1, 'Ingresa tu correo electrónico.').trim().email('Ingresa un correo válido.'),
})

export type ChangeEmailFormValues = z.infer<typeof changeEmailSchema>
