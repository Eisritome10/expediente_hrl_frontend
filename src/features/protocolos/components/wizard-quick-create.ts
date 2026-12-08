export type ResearcherSelectionTarget = 'principal' | 'coinvestigator' | 'advisor'

/** Añade un ID al arreglo seleccionado si no existe aún, preservando el orden actual. */
export function appendUniqueSelection(current: readonly string[], nextId: string): string[] {
  if (!nextId || current.includes(nextId)) return [...current]
  return [...current, nextId]
}

/** Conserva visibles elementos recién creados mientras la caché del catálogo termina de refrescar. */
export function mergeCreatedOptions<T extends { id: string }>(
  options: readonly T[],
  created: readonly T[],
): T[] {
  if (created.length === 0) return [...options]
  const seen = new Set(options.map((option) => option.id))
  const extras = created.filter((option) => option.id && !seen.has(option.id))
  return extras.length === 0 ? [...options] : [...options, ...extras]
}

/** Calcula la selección automática en Equipo respetando exclusiones entre roles. */
export function applyCreatedResearcherSelection(
  target: ResearcherSelectionTarget,
  profileId: string | null | undefined,
  current: {
    principalInvestigatorId: string
    coinvestigatorIds: readonly string[]
    advisorIds: readonly string[]
  },
): {
  principalInvestigatorId?: string
  coinvestigatorIds?: string[]
  advisorIds?: string[]
} {
  if (!profileId) return {}

  if (target === 'principal') {
    const patch: {
      principalInvestigatorId: string
      coinvestigatorIds?: string[]
      advisorIds?: string[]
    } = { principalInvestigatorId: profileId }
    if (current.coinvestigatorIds.includes(profileId)) {
      patch.coinvestigatorIds = current.coinvestigatorIds.filter((id) => id !== profileId)
    }
    if (current.advisorIds.includes(profileId)) {
      patch.advisorIds = current.advisorIds.filter((id) => id !== profileId)
    }
    return patch
  }

  if (target === 'coinvestigator') {
    if (current.principalInvestigatorId === profileId) return {}
    const nextCoinvestigators = appendUniqueSelection(current.coinvestigatorIds, profileId)
    const nextAdvisors = current.advisorIds.includes(profileId)
      ? current.advisorIds.filter((id) => id !== profileId)
      : undefined
    return {
      coinvestigatorIds: nextCoinvestigators,
      ...(nextAdvisors ? { advisorIds: nextAdvisors } : {}),
    }
  }

  if (
    current.principalInvestigatorId === profileId ||
    current.coinvestigatorIds.includes(profileId)
  ) {
    return {}
  }
  return {
    advisorIds: appendUniqueSelection(current.advisorIds, profileId),
  }
}
