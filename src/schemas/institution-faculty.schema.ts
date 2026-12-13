import { z } from 'zod'

export const institutionFacultySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Ingresa el nombre de la facultad.')
    .max(150, 'Máximo 150 caracteres.'),
})

export type InstitutionFacultyFormValues = z.infer<typeof institutionFacultySchema>
