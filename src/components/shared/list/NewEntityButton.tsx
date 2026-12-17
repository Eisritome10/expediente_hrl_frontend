import { Button } from '@hrl/core-ui'

export function NewEntityButton({ shortLabel, label, onClick }: {
  shortLabel: 'Nuevo' | 'Nueva'
  label: string
  onClick(): void
}) {
  return <Button size="sm" icon="sh-plus" className="ex-list__new" aria-label={label} onClick={onClick}>
    <span className="ex-list__short-label">{shortLabel}</span><span className="ex-list__full-label">{label}</span>
  </Button>
}
