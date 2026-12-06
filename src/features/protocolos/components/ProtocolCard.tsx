import { formatDateOnly } from '@/lib/date-format'
import type { JSX } from 'react'
import { Link } from 'react-router-dom'
import { User } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { ProtocolCommitteeBadge } from '@/features/protocolos/components/ProtocolCommitteeBadge'
import { ProtocolStatusBadge } from '@/features/protocolos/components/ProtocolStatusBadge'
import type { Protocol } from '@/types/entities'

const cardClassName = 'flex min-w-0 scroll-mt-32 flex-col gap-1.5 rounded-none border border-border bg-card p-3.5 transition-colors hover:border-foreground/30 active:bg-accent/50 focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2'

export function ProtocolCard({ protocol }: { protocol: Protocol }): JSX.Element {
  const receptionDate = formatDateOnly(protocol.receptionDate)

  return (
    <Link data-slot="protocol-card" to={`/protocolos/${protocol.id}`} className={cardClassName}>
      <div className="flex min-w-0 items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate font-mono tabular-nums text-xs text-muted-foreground">{protocol.expedientNumber}</span>
          <ProtocolCommitteeBadge currentCommittee={protocol.currentCommittee} />
        </div>
        <div className="shrink-0"><ProtocolStatusBadge stage={protocol.stage} /></div>
      </div>
      <h3 className="line-clamp-2 break-words text-sm font-semibold leading-snug text-foreground">{protocol.title}</h3>
      <div className="flex min-w-0 items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <User aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="truncate text-xs text-muted-foreground">
            <span className="sr-only">Investigador principal: </span>
            {protocol.principalInvestigator.firstName} {protocol.principalInvestigator.lastName}
          </span>
        </div>
        <time dateTime={protocol.receptionDate} className="shrink-0 font-mono tabular-nums text-xs text-muted-foreground">
          <span className="sr-only">Recepción: </span>{receptionDate}
        </time>
      </div>
    </Link>
  )
}

export function ProtocolCardSkeleton(): JSX.Element {
  return (
    <div data-slot="protocol-card-skeleton" aria-hidden="true" className={cardClassName}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-5 w-10" />
        </div>
        <Skeleton className="h-5 w-20 shrink-0" />
      </div>
      <div className="flex flex-col gap-1">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
      </div>
      <div className="flex items-center justify-between gap-2">
        <Skeleton className="h-4 w-2/5" />
        <Skeleton className="h-4 w-20 shrink-0" />
      </div>
    </div>
  )
}
