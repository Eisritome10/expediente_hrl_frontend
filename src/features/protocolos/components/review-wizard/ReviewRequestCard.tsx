import { useId, type ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

interface ReviewRequestCardProps {
  icon: LucideIcon
  title: string
  description: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  summary: string
  error?: string
  hasStoredContent: boolean
  children: ReactNode
}

export function ReviewRequestCard({ icon: Icon, title, description, checked, onCheckedChange,
  summary, error, hasStoredContent, children }: ReviewRequestCardProps) {
  const id = useId()
  const invalid = checked && Boolean(error)

  return <section aria-labelledby={`${id}-title`} aria-invalid={invalid}
    className={cn('min-w-0 border border-border', invalid && 'border-danger-foreground')}>
    <button type="button" role="switch" aria-checked={checked} aria-expanded={checked}
      aria-controls={`${id}-panel`} aria-labelledby={`${id}-title`} aria-invalid={invalid}
      aria-describedby={`${id}-description ${id}-status${invalid ? ` ${id}-error` : ''}`}
      onClick={() => onCheckedChange(!checked)}
      className={cn('flex min-h-11 w-full min-w-0 items-start gap-3 p-4 text-left hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2 sm:p-5',
        checked && 'bg-muted')}>
      <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      <span className="grid min-w-0 flex-1 gap-1.5">
        <span id={`${id}-title`} className="font-semibold [overflow-wrap:anywhere]">{title}</span>
        <span id={`${id}-description`} className="text-sm text-muted-foreground [overflow-wrap:anywhere]">{description}</span>
        <span id={`${id}-status`} className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <Badge variant="secondary">{invalid ? 'Incompleta' : checked ? 'Activada' : 'Desactivada'}</Badge>
          {checked && <span>{summary}</span>}
          {!checked && hasStoredContent && <span>Contenido guardado, no se enviará</span>}
        </span>
      </span>
      <span aria-hidden="true" className={cn('mt-0.5 flex h-6 w-11 shrink-0 items-center border border-border px-0.5',
        checked ? 'justify-end bg-primary' : 'justify-start bg-background')}>
        <span className={cn('size-4', checked ? 'bg-primary-foreground' : 'bg-muted-foreground')} />
      </span>
    </button>
    <div id={`${id}-panel`} hidden={!checked} className="border-t border-border p-4 sm:p-5">
      {checked && <div className="grid min-w-0 gap-3 [&_button]:min-h-11 [&_[data-slot=multi-combobox]]:min-h-11">
        {children}
      </div>}
    </div>
    <div aria-live="polite" aria-atomic="true">
      {invalid && <p id={`${id}-error`} className="m-0 px-4 pb-4 text-sm text-danger-foreground sm:px-5 sm:pb-5">{error}</p>}
    </div>
  </section>
}
