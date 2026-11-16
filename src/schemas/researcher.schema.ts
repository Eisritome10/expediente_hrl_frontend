import { z } from 'zod'

export const linkResearcherFormSchema = z.object({
  dni: z.string().regex(/^\d{8}$/, 'El DNI debe tener exactamente 8 dígitos.'),
  firstName: z
    .string()
    .min(1, 'Ingresa los nombres.')
    .max(150, 'Máximo 150 caracteres.'),
  lastName: z
    .string()
    .min(1, 'Ingresa los apellidos.')
    .max(150, 'Máximo 150 caracteres.'),
  phone: z
    .union([z.literal(''), z.string().regex(/^\d{9}$/, 'El teléfono debe tener exactamente 9 dígitos.')])
    .optional(),
})

export type LinkResearcherFormValues = z.infer<typeof linkResearcherFormSchema>
