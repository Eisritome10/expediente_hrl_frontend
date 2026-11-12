import type { ReactNode } from 'react'
import { Badge as BadgePrimitive } from '@/components/shadcn/badge'

type Tone = 'brand' | 'neutral' | 'warning' | 'success' | 'danger' | 'info'

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <BadgePrimitive variant={tone}>
      {children}
    </BadgePrimitive>
  )
}

export function MockDataNote({ children = 'Datos de ejemplo — módulo pendiente de backend' }: { children?: ReactNode }) {
  return (
    <div className="flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-700">
      <span className="size-1.5 shrink-0 rounded-full bg-amber-500" aria-hidden />
      {children}
    </div>
  )
}
