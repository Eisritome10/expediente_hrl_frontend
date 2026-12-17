import type { ReviewEditHistoryEntry } from '../../../types/entities.ts'

export function visibleEditHistory(
  history: readonly ReviewEditHistoryEntry[] | null | undefined,
  limit = 20,
): ReviewEditHistoryEntry[] {
  if (!history?.length || limit <= 0) return []
  return history.slice(0, limit)
}
