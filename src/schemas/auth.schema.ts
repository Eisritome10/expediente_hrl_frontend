import { z } from 'zod'

export const forgotPasswordSchema = z.object({
  email: z.string().min(1, 'Ingresa tu correo electrónico.').email('Ingresa un correo válido.'),
})

export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>

export const resetPasswordSchema = z
  .object({
    password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres.'),
    confirmPassword: z.string().min(1, 'Confirma tu contraseña.'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Las contraseñas no coinciden.',
  })

export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>
