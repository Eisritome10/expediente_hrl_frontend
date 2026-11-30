import { useId, useState, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'

export function ProtocolHistoryCard({ title, summary, children }: { title: string; summary?: string; children: ReactNode }) {
  const [open, setOpen] = useState(true)
  const contentId = useId()
  return (
    <Card>
      <CardHeader>
        <h2 data-slot="card-title" className="section-heading m-0">
          <Button type="button" variant="ghost" className="h-auto min-h-8 w-full justify-between whitespace-normal px-2 text-left font-semibold" aria-expanded={open} aria-controls={contentId} onClick={() => setOpen((value) => !value)}>
            <span data-slot="history-title" className="flex min-w-0 flex-wrap items-center gap-2">{title}{summary !== undefined && <span className="font-mono text-xs font-normal tabular-nums text-muted-foreground">{summary}</span>}</span>
            <span className="flex shrink-0 items-center gap-2 text-xs"><span>{open ? 'Ocultar' : 'Mostrar'}</span><ChevronDown aria-hidden="true" className={cn('size-4 shrink-0 transition-transform motion-reduce:transition-none', open && 'rotate-180')} /></span>
          </Button>
        </h2>
      </CardHeader>
      {open && <Separator className="mx-4 data-[orientation=horizontal]:w-auto" />}
      <CardContent id={contentId} hidden={!open} className={!open ? 'hidden' : undefined}>{children}</CardContent>
    </Card>
  )
}
