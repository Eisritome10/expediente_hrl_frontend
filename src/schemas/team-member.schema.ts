import { z } from 'zod'

export const TEAM_MEMBER_PROFILES = ['OADI', 'CIC', 'CIEI', 'DEVELOPER'] as const
export type TeamMemberProfileValue = (typeof TEAM_MEMBER_PROFILES)[number]

export const TEAM_MEMBER_PROFILE_LABELS: Record<TeamMemberProfileValue, string> = {
  OADI: 'OADI y Unidad de Investigación',
  CIC: 'CIC-HRL',
  CIEI: 'CIEI-HRL',
  DEVELOPER: 'Desarrollador',
}

const photoSchema = z
  .instanceof(File)
  .refine((file) => file.size <= 5 * 1024 * 1024, 'La foto debe pesar máximo 5 MB.')
  .refine((file) => /^image\//.test(file.type), 'Selecciona un archivo de imagen.')
  .optional()
  .nullable()

export const teamMemberFormSchema = z.object({
  name: z.string().trim().min(1, 'Ingresa el nombre.').max(120, 'Máximo 120 caracteres.'),
  position: z.string().trim().min(1, 'Ingresa el cargo.').max(120, 'Máximo 120 caracteres.'),
  profile: z.enum(TEAM_MEMBER_PROFILES, { message: 'Selecciona un perfil.' }),
  detail: z.string().max(1000, 'Máximo 1000 caracteres.').optional().or(z.literal('')),
  isVisible: z.boolean(),
  photo: photoSchema,
})

export type TeamMemberFormValues = z.infer<typeof teamMemberFormSchema>
