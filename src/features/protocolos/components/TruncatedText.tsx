import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function TruncatedText({ text, threshold = 400, className }: { text: string; threshold?: number; className?: string }) {
  const [expanded, setExpanded] = useState(false)
  const truncatable = text.length > threshold

  return <div className={cn('min-w-0', className)}>
    <p className="whitespace-pre-wrap break-words">{truncatable && !expanded ? `${text.slice(0, threshold)}…` : text}</p>
    {truncatable && <Button type="button" variant="link" className="min-h-11 rounded-none px-0" aria-expanded={expanded} onClick={() => setExpanded((value) => !value)}>
      {expanded ? 'Ver menos' : 'Ver más'}
    </Button>}
  </div>
}
