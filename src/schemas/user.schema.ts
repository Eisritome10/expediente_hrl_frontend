import { z } from 'zod'

const userStatusSchema = z.enum(['ACTIVE', 'INACTIVE'])
const roleSchema = z.enum(['SUPERADMIN', 'ADMIN', 'CIC', 'CIEI', 'INVESTIGADOR'])
const rolesSchema = z.array(roleSchema).min(1, 'Selecciona al menos un rol.')
const personFields = {
  firstName: z.string().trim().min(1, 'Ingresa los nombres.').max(150, 'Máximo 150 caracteres.'),
  lastName: z.string().trim().min(1, 'Ingresa los apellidos.').max(150, 'Máximo 150 caracteres.'),
  phone: z
    .union([z.literal(''), z.string().regex(/^\d{9}$/, 'El teléfono debe tener exactamente 9 dígitos.')])
    .optional(),
}

const emailSchema = z
  .string()
  .trim()
  .min(1, 'Ingresa el correo electrónico.')
  .email('Ingresa un correo válido.')

export const userCreateFormSchema = z.object({
  dni: z.string().regex(/^\d{8}$/, 'El DNI debe tener exactamente 8 dígitos.'),
  ...personFields,
  email: emailSchema,
  roles: rolesSchema,
  status: userStatusSchema,
})

export type UserCreateFormValues = z.infer<typeof userCreateFormSchema>

export const userEditPersonFormSchema = z.object({
  ...personFields,
  roles: rolesSchema,
  status: userStatusSchema,
})

export type UserEditPersonFormValues = z.infer<typeof userEditPersonFormSchema>

export const userEditLegacyFormSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, 'Ingresa el nombre completo.')
    .max(150, 'Máximo 150 caracteres.'),
  email: emailSchema,
  roles: rolesSchema,
  status: userStatusSchema,
})

export type UserEditLegacyFormValues = z.infer<typeof userEditLegacyFormSchema>
