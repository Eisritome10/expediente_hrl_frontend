import type { ReactNode } from 'react'
import { Badge, cx, type BadgeTone } from '@hrl/core-ui'

export type StatusBadgeTone = 'neutral' | 'brand' | 'info' | 'success' | 'warning' | 'danger'

export interface StatusBadgeProps {
  tone: StatusBadgeTone
  children: ReactNode
  className?: string
}

const tones: Record<StatusBadgeTone, BadgeTone> = {
  neutral: 'none', brand: 'none', info: 'info', success: 'ok', warning: 'warn', danger: 'crit',
}

export function StatusBadge({ tone, children, className }: StatusBadgeProps) {
  return <span className={cx('ex-status-badge', className)} data-slot="badge"><Badge tone={tones[tone]} label={children} /></span>
}
