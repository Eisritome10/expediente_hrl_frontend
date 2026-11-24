import { useQuery } from '@tanstack/react-query'
import { getResearcherStats } from '@/api/researchers'
import { listInstitutions } from '@/api/institutions'
import { getDashboardReport } from '@/api/protocols'
import { INSTITUTION_TYPES } from '@/pages/institutions/institution-types'
import type { InstitutionType } from '@/types/entities'

export function useResearcherStats() {
  return useQuery({
    queryKey: ['researchers', 'stats'],
    queryFn: () => getResearcherStats(),
  })
}

export function useInstitutionStats() {
  return useQuery({
    queryKey: ['institutions', 'stats'],
    queryFn: async () => {
      const [total, ...byTypeResults] = await Promise.all([
        listInstitutions({ limit: 1 }),
        ...INSTITUTION_TYPES.map((type) => listInstitutions({ limit: 1, type })),
      ])
      const byType = INSTITUTION_TYPES.reduce((result, type, index) => {
        result[type] = byTypeResults[index].meta.total
        return result
      }, {} as Record<InstitutionType, number>)
      return { total: total.meta.total, byType }
    },
  })
}

export function useDashboardReport(
  from?: string,
  to?: string,
  enabled = true,
  all = false,
) {
  return useQuery({
    queryKey: ['dashboard', 'report', from ?? null, to ?? null, all],
    queryFn: () => getDashboardReport({ from, to, all }),
    retry: false,
    enabled,
  })
}
