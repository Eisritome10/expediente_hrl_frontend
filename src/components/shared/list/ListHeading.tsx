import { Stack } from '@hrl/core-ui'
import type { ReactNode } from 'react'

export function ListHeading({ total, action }: { total?: number; action?: ReactNode }) {
  return <Stack direction="row" align="center" justify="between" gap={3} data-slot="list-heading">
    <h2 className="ex-list__heading">Listado{total !== undefined ? ` (${total})` : ''}</h2>
    {action}
  </Stack>
}
