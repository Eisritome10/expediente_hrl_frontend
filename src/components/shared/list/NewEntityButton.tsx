import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function NewEntityButton({ shortLabel, label, onClick }: {
  shortLabel: 'Nuevo' | 'Nueva'
  label: string
  onClick(): void
}) {
  return <Button size="sm" className="ml-auto shrink-0" aria-label={label} onClick={onClick}>
    <Plus aria-hidden="true" /><span className="sm:hidden">{shortLabel}</span><span className="hidden sm:inline">{label}</span>
  </Button>
}
