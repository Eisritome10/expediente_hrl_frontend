import { ListFiltersPanel } from '@/components/shared/list/ListFiltersPanel'
import { useId, type JSX } from 'react'
import { Calendar } from '@/components/ui/calendar'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { COMMITTEE_COLOR_CLASSES } from '@/features/protocolos/components/committee-colors'
import { stagesForCommittee } from '@/features/protocolos/components/protocol-filters'
import { DEFAULT_PROTOCOL_LIST_FILTERS, isFilterStateComplete, periodLabel, type ProtocolListFilterState, type ProtocolPeriod } from '@/features/protocolos/components/protocol-list-filters'
import { PROTOCOL_STAGE_CONFIG } from '@/features/protocolos/components/protocol-status'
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
  return <ListFiltersPanel value={value} clearedValue={DEFAULT_PROTOCOL_LIST_FILTERS} activeCount={activeCount}
    onApply={onApply} ariaLabel="Filtros de protocolos" description="Filtra protocolos por periodo, comité y estado."
    canApply={isFilterStateComplete}>
    {(draft, setDraft) => {
      const from = parseIsoDate(draft.from)
      const to = parseIsoDate(draft.to)
      return (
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
    }}
  </ListFiltersPanel>
}
