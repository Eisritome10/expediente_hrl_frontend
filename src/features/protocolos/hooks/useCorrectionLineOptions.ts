import { useResearchLinesByType } from '@/hooks/useResearchLines'
import { useResearchLineOptions } from './useResearchLineOptions'
import type { ProtocolFilesScope } from '@/api/protocol-files'
import type { ResearchLineOptions } from '@/types/entities'

export function useCorrectionLineOptions(scope: ProtocolFilesScope, protocolId: string, enabled: boolean): {
  options: ResearchLineOptions | undefined
  isPending: boolean
  isError: boolean
} {
  const mine = useResearchLineOptions(protocolId, enabled && scope === 'mine')
  const hrl = useResearchLinesByType('HRL', { enabled: enabled && scope === 'staff' })
  const meta = useResearchLinesByType('META_2030', { enabled: enabled && scope === 'staff' })

  if (scope === 'mine') {
    return {
      options: mine.data,
      isPending: enabled && mine.isPending,
      isError: mine.isError,
    }
  }

  return {
    options: hrl.data && meta.data ? {
      hrl: hrl.data.data.map((line) => ({ id: line.id, name: line.name })),
      meta2030: meta.data.data.map((line) => ({ id: line.id, name: line.name })),
    } : undefined,
    isPending: enabled && (hrl.isPending || meta.isPending),
    isError: hrl.isError || meta.isError,
  }
}
