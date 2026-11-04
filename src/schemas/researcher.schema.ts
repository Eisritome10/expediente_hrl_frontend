import { z } from 'zod'

const emailSchema = z
  .string()
  .trim()
  .min(1, 'Ingresa el correo electrónico.')
  .email('Ingresa un correo válido.')

export const researcherFormSchema = z.object({
  dni: z.string().regex(/^\d{8}$/, 'El DNI debe tener exactamente 8 dígitos.'),
  firstName: z
    .string()
    .min(1, 'Ingresa los nombres.')
    .max(150, 'Máximo 150 caracteres.'),
  lastName: z
    .string()
    .min(1, 'Ingresa los apellidos.')
    .max(150, 'Máximo 150 caracteres.'),
  email: emailSchema,
  phone: z
    .union([z.literal(''), z.string().regex(/^\d{9}$/, 'El teléfono debe tener exactamente 9 dígitos.')])
    .optional(),
})

export type ResearcherFormValues = z.infer<typeof researcherFormSchema>
