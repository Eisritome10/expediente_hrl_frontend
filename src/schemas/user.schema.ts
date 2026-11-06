import { z } from 'zod'
import { STRONG_PASSWORD_MESSAGE, STRONG_PASSWORD_REGEX } from '@/lib/password-policy'

const userStatusSchema = z.enum(['ACTIVE', 'INACTIVE'])

const emailSchema = z
  .string()
  .trim()
  .min(1, 'Ingresa el correo electrónico.')
  .email('Ingresa un correo válido.')

export const userCreateFormSchema = z.object({
  fullName: z
    .string()
    .min(1, 'Ingresa el nombre completo.')
    .max(150, 'Máximo 150 caracteres.'),
  email: emailSchema,
  password: z.string().min(1, 'Ingresa la contraseña.').regex(STRONG_PASSWORD_REGEX, STRONG_PASSWORD_MESSAGE),
  role: z.enum(['OADI_ADMIN', 'OADI_USER']).optional(),
  status: userStatusSchema,
})

export type UserCreateFormValues = z.infer<typeof userCreateFormSchema>

export const userEditFormSchema = z.object({
  fullName: z
    .string()
    .min(1, 'Ingresa el nombre completo.')
    .max(150, 'Máximo 150 caracteres.'),
  email: emailSchema,
  status: userStatusSchema,
})

export type UserEditFormValues = z.infer<typeof userEditFormSchema>
