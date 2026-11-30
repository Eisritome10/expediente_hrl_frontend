import { useId, useState, type JSX } from 'react'
import { SlidersHorizontal } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { COMMITTEE_COLOR_CLASSES } from '@/features/protocolos/components/committee-colors'
import { stagesForCommittee } from '@/features/protocolos/components/protocol-filters'
import { DEFAULT_PROTOCOL_LIST_FILTERS, isFilterStateComplete, periodLabel, type ProtocolListFilterState, type ProtocolPeriod } from '@/features/protocolos/components/protocol-list-filters'
import { PROTOCOL_STAGE_CONFIG } from '@/features/protocolos/components/protocol-status'
import { useIsMobile } from '@/hooks/use-mobile'
import { formatDisplayDate, parseIsoDate, toIsoDate } from '@/lib/iso-date'
import type { Committee, ProtocolStage } from '@/types/entities'

const periods: ProtocolPeriod[] = ['all', 'month', 'quarter', 'year', 'custom']
const committees = Object.keys(COMMITTEE_COLOR_CLASSES) as Committee[]

export function ProtocolListFiltersPanel({ value, activeCount, onApply }: {
  value: ProtocolListFilterState
  activeCount: number
  onApply(next: ProtocolListFilterState): void
}): JSX.Element {
  const id = useId()
  const isMobile = useIsMobile()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(value)
  const from = parseIsoDate(draft.from)
  const to = parseIsoDate(draft.to)

  function handleOpenChange(next: boolean) {
    setDraft(value)
    setOpen(next)
  }

  function apply(next: ProtocolListFilterState) {
    onApply(next)
    setOpen(false)
  }

  const trigger = (
    <Button data-slot="protocol-list-filters-trigger" type="button" variant="outline"
      aria-label={activeCount > 0 ? `Filtros (${activeCount} activos)` : 'Filtros'}>
      <SlidersHorizontal aria-hidden="true" />
      Filtros
      {activeCount > 0 && <Badge className="bg-foreground text-background font-mono tabular-nums">{activeCount}</Badge>}
    </Button>
  )

  const fields = (
    <div data-slot="protocol-list-filter-fields" className="flex flex-col gap-4 py-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-period`}>Periodo</Label>
        <Select value={draft.period} onValueChange={(period) => setDraft({ ...draft, period: period as ProtocolPeriod })}>
          <SelectTrigger id={`${id}-period`} className="w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            {periods.map((period) => <SelectItem key={period} value={period}>{periodLabel(period)}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      {draft.period === 'custom' && (
        <div role="group" aria-labelledby={`${id}-range-label`} aria-describedby={`${id}-range-description`} className="flex min-w-0 flex-col gap-2">
          <Label id={`${id}-range-label`}>Rango de recepción</Label>
          <Calendar
            mode="range"
            captionLayout="dropdown"
            startMonth={new Date(1990, 0)}
            endMonth={new Date(new Date().getFullYear() + 10, 11)}
            selected={from ? { from, to } : undefined}
            defaultMonth={from ?? to}
            onSelect={(range) => setDraft({
              ...draft,
              from: range?.from ? toIsoDate(range.from) : '',
              to: range?.to ? toIsoDate(range.to) : '',
            })}
          />
          <p id={`${id}-range-description`} aria-live="polite" className="text-xs text-muted-foreground">
            {draft.from && draft.to
              ? `${formatDisplayDate(draft.from)} – ${formatDisplayDate(draft.to)}`
              : 'Selecciona la fecha inicial y final.'}
          </p>
        </div>
      )}
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-committee`}>Comité</Label>
        <Select value={draft.committee || 'all'} onValueChange={(selected) => {
          const committee = selected === 'all' ? '' : selected as Committee
          setDraft({ ...draft, committee, stage: draft.stage && stagesForCommittee(committee).includes(draft.stage) ? draft.stage : '' })
        }}>
          <SelectTrigger id={`${id}-committee`} className="w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los comités</SelectItem>
            {committees.map((committee) => <SelectItem key={committee} value={committee}>{committee}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-stage`}>Estado</Label>
        <Select value={draft.stage || 'all'} onValueChange={(stage) => setDraft({ ...draft, stage: stage === 'all' ? '' : stage as ProtocolStage })}>
          <SelectTrigger id={`${id}-stage`} className="w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los estados</SelectItem>
            {stagesForCommittee(draft.committee).map((stage) => (
              <SelectItem key={stage} value={stage}>{PROTOCOL_STAGE_CONFIG[stage].label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  )

  const actions = (
    <>
      <Button type="button" variant="ghost" onClick={() => apply(DEFAULT_PROTOCOL_LIST_FILTERS)}>Limpiar filtros</Button>
      <Button type="button" disabled={!isFilterStateComplete(draft)} onClick={() => apply(draft)}>Aplicar</Button>
    </>
  )

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={handleOpenChange}>
        <SheetTrigger asChild>{trigger}</SheetTrigger>
        <SheetContent side="bottom" className="max-h-[85dvh] gap-0 p-0">
          <SheetHeader>
            <SheetTitle>Filtros</SheetTitle>
            <SheetDescription className="sr-only">Filtra protocolos por periodo, comité y estado.</SheetDescription>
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
      <PopoverContent align="end" aria-label="Filtros de protocolos" className="w-80 max-h-(--radix-popover-content-available-height) overflow-y-auto">
        {fields}
        <div data-slot="protocol-list-filter-actions" className="flex items-center justify-between gap-2">{actions}</div>
      </PopoverContent>
    </Popover>
  )
}
