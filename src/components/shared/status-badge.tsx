import type { ReactNode } from 'react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

export type StatusBadgeTone = 'neutral' | 'brand' | 'info' | 'success' | 'warning' | 'danger'

export interface StatusBadgeProps {
  tone: StatusBadgeTone
  children: ReactNode
  className?: string
}

const tones: Record<StatusBadgeTone, string> = {
  neutral: ' bg-muted text-muted-foreground',
  brand: 'bg-muted text-foreground',
  info: ' bg-info-soft text-info-foreground',
  success: ' bg-success-soft text-success-foreground',
  warning: ' bg-warning-soft text-warning-foreground',
  danger: ' bg-danger-soft text-danger-foreground',
}

export function StatusBadge({ tone, children, className }: StatusBadgeProps) {
  return <Badge variant="outline" className={cn('', tones[tone], className)}>{children}</Badge>
}
