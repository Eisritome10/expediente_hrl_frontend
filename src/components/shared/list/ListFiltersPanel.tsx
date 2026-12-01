import { useState, type ReactNode } from 'react'
import { SlidersHorizontal } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { useIsMobile } from '@/hooks/use-mobile'

export function ListFiltersPanel<T>({ value, clearedValue, activeCount, onApply, ariaLabel, description, canApply, children }: {
  value: T
  clearedValue: T
  activeCount: number
  onApply(value: T): void
  ariaLabel: string
  description: string
  canApply?(draft: T): boolean
  children(draft: T, setDraft: (value: T) => void): ReactNode
}) {
  const isMobile = useIsMobile()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(value)
  function handleOpenChange(next: boolean) {
    setDraft(value)
    setOpen(next)
  }
  function apply(next: T) {
    onApply(next)
    setOpen(false)
  }
  const trigger = (
    <Button data-slot="list-filters-trigger" type="button" variant="outline"
      aria-label={activeCount > 0 ? `Filtros (${activeCount} activos)` : 'Filtros'}>
      <SlidersHorizontal aria-hidden="true" />
      Filtros
      {activeCount > 0 && <Badge className="bg-foreground text-background font-mono tabular-nums">{activeCount}</Badge>}
    </Button>
  )

  const fields = children(draft, setDraft)

  const actions = (
    <>
      <Button type="button" variant="ghost" onClick={() => apply(clearedValue)}>Limpiar filtros</Button>
      <Button type="button" disabled={canApply ? !canApply(draft) : false} onClick={() => apply(draft)}>Aplicar</Button>
    </>
  )

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={handleOpenChange}>
        <SheetTrigger asChild>{trigger}</SheetTrigger>
        <SheetContent side="bottom" className="max-h-[85dvh] gap-0 p-0">
          <SheetHeader>
            <SheetTitle>Filtros</SheetTitle>
            <SheetDescription className="sr-only">{description}</SheetDescription>
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto px-4">{fields}</div>
          <SheetFooter className="flex-row justify-between">{actions}</SheetFooter>
        </SheetContent>
      </Sheet>
    )
  }

  return (
    <Popover modal open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent align="end" aria-label={ariaLabel} className="w-80 max-h-(--radix-popover-content-available-height) overflow-y-auto">
        {fields}
        <div data-slot="list-filter-actions" className="flex items-center justify-between gap-2">{actions}</div>
      </PopoverContent>
    </Popover>
  )
}
