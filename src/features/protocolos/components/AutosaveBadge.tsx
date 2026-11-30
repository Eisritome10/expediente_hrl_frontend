import { Badge } from '@/components/ui/badge'
import { cn, formatTime } from '@/lib/utils'

export interface AutosaveBadgeProps {
  savedAt: string | null
  storageFailed: boolean
  paused: boolean
}

export function AutosaveBadge({ savedAt, storageFailed, paused }: AutosaveBadgeProps) {
  const visible = storageFailed || paused || savedAt !== null

  return (
    <span data-slot="autosave-status" role="status" aria-live="polite" aria-atomic="true">
      {visible && <Badge variant="secondary" className={cn('text-2xs', storageFailed && 'bg-danger-soft text-danger-foreground')}>
        {storageFailed ? 'No se pudo guardar' : paused ? 'Guardado pausado' : <>
          Borrador guardado <time data-slot="autosave-time" dateTime={savedAt!} className="font-mono tabular-nums">{formatTime(savedAt!)}</time>
        </>}
      </Badge>}
    </span>
  )
}
