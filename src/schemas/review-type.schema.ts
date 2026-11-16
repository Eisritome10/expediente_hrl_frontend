import { z } from 'zod'

export const reviewTypeFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Ingresa el nombre del tipo de revisión.')
    .max(150, 'Máximo 150 caracteres.'),
})

export type ReviewTypeFormValues = z.infer<typeof reviewTypeFormSchema>
