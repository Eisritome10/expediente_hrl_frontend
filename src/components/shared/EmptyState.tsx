import type { ReactNode } from 'react'
import { Stack } from '@hrl/core-ui'

export interface EmptyStateProps {
  title: string
  description?: ReactNode
  action?: ReactNode
  'data-slot'?: string
}

export function EmptyState({ title, description, action, 'data-slot': dataSlot = 'empty-state' }: EmptyStateProps) {
  return (
    <Stack direction="column" align="center" gap={2} className="ex-empty-state" data-slot={dataSlot}>
      <strong className="ex-empty-state__title">{title}</strong>
      {description !== undefined && description !== null && description !== '' && (
        <div className="ex-empty-state__description">{description}</div>
      )}
      {action && <div className="ex-empty-state__action">{action}</div>}
    </Stack>
  )
}
