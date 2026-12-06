import { useQuery } from '@tanstack/react-query'
import { getMyResearchLineOptions } from '@/api/protocols'

export function useResearchLineOptions(protocolId: string, enabled: boolean) {
  return useQuery({
    queryKey: ['protocols', 'mine', protocolId, 'research-line-options'],
    queryFn: () => getMyResearchLineOptions(protocolId),
    enabled,
    staleTime: 5 * 60 * 1000,
  })
}
