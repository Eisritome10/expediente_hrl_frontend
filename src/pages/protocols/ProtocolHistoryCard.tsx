import { useId, useState, type ReactNode } from 'react'
import { Button, Card, Icon, Stack } from '@hrl/core-ui'

export function ProtocolHistoryCard({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(true)
  const contentId = useId()
  return (
    <Card title={
      <Button tone="plain" className="ex-history-toggle" aria-expanded={open} aria-controls={contentId} onClick={() => setOpen((value) => !value)}>
        <Stack as="span" direction="row" align="center" gap={2}><Icon name="sh-clock" />{title}</Stack>
        <Icon name="sh-chevron-down" className={open ? 'ex-history-chevron ex-history-chevron--open' : 'ex-history-chevron'} />
      </Button>
    }>
      <div id={contentId} hidden={!open}>{children}</div>
    </Card>
  )
}
