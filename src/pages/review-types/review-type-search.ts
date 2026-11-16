import type { ReviewType } from '@/types/entities'

function normalize(value: string) {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

export function matchesReviewTypeSearch(reviewType: ReviewType, term: string): boolean {
  const query = normalize(term)
  if (!query) return true

  return normalize(reviewType.name).includes(query)
}
