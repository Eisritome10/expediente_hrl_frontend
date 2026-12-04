// Solo estos roles editan el expediente directamente; el investigador propone datos y no debe ver este atajo.
const CORRECTION_ROLES: readonly string[] = ['SUPERADMIN', 'ADMIN', 'CIC', 'CIEI']

export function canCorrectProtocolData(roles: readonly (string | null | undefined)[] | null | undefined): boolean {
  return roles?.some((role) => typeof role === 'string' && CORRECTION_ROLES.includes(role)) ?? false
}
