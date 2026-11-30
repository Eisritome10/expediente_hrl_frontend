import { cn } from '@/lib/utils'
import { COMMITTEE_COLOR_CLASSES, CONCLUDED_COLOR_CLASS } from '@/features/protocolos/components/committee-colors'
import { PROTOCOL_STAGE_CONFIG } from '@/features/protocolos/components/protocol-status'
import type { Committee, ProtocolStage } from '@/types/entities'

export function ProtocolSummaryHeader({ expedientNumber, currentCommittee, stage }: {
  expedientNumber: string
  currentCommittee: Committee | null
  stage: ProtocolStage
}) {
  const colorClass = currentCommittee === null ? CONCLUDED_COLOR_CLASS : COMMITTEE_COLOR_CLASSES[currentCommittee]
  const committeeLabel = currentCommittee ?? 'Concluido'

  return (
    <section data-slot="protocol-summary" className={cn('flex w-full min-w-0 flex-wrap items-center justify-between gap-x-8 gap-y-5 p-5 sm:min-h-[168px] sm:p-8', colorClass)}>
      <div className="flex min-w-0 max-w-full flex-[1_1_16rem] flex-col justify-between gap-5 sm:min-h-[104px]">
        <span className="text-[13px] font-semibold uppercase">
          {PROTOCOL_STAGE_CONFIG[stage].label.toLocaleUpperCase('es-PE')}
        </span>
        <div className="min-w-0">
          <span className="font-mono text-xs font-medium tracking-wide">N° DE EXPEDIENTE</span>
          <p className="m-0 font-mono text-[28px] leading-tight font-bold tabular-nums [overflow-wrap:anywhere] sm:text-[40px]">{expedientNumber}</p>
        </div>
      </div>
      <span className="sr-only">Comité actual: {committeeLabel}</span>
      <span aria-hidden="true" className={cn('min-w-0 max-w-full font-extrabold leading-none [overflow-wrap:anywhere]', currentCommittee === null ? 'text-[28px] sm:text-[56px]' : 'text-5xl sm:text-[88px]')}>
        {currentCommittee ?? 'CONCLUIDO'}
      </span>
    </section>
  )
}
