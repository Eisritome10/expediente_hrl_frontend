import type { CorrectionSubmission } from '@/types/entities'
export const attemptLabels = { IN_REVIEW: 'En revisión', ACCEPTED: 'Corregido', REJECTED: 'Pendiente de corrección', SUPERSEDED: 'Intento anterior' }
export function observationStatus(id: string | null, resolvedAt: string | null, submissions: readonly CorrectionSubmission[]) {
  if (resolvedAt) return 'ACCEPTED' as const
  const attempts = submissions.filter(s => s.observations.some(o => o.id === id)).sort((a,b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id))
  const latest = attempts[0]?.observations.find(o => o.id === id)
  return latest?.status === 'IN_REVIEW' ? 'IN_REVIEW' as const : 'REJECTED' as const
}
