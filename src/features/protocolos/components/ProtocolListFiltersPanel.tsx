import { Input, Stack } from '@hrl/core-ui'
import { FormKitControl } from '@/components/shared/form/FormInput'
import { ListFiltersPanel } from '@/components/shared/list/ListFiltersPanel'
import { useId, type JSX } from 'react'
import { COMMITTEE_COLOR_CLASSES } from '@/features/protocolos/components/committee-colors'
import { stagesForCommittee } from '@/features/protocolos/components/protocol-filters'
import { DEFAULT_PROTOCOL_LIST_FILTERS, isFilterStateComplete, periodLabel, type ProtocolListFilterState, type ProtocolPeriod } from '@/features/protocolos/components/protocol-list-filters'
import { PROTOCOL_STAGE_CONFIG } from '@/features/protocolos/components/protocol-status'
import { formatDisplayDate } from '@/lib/iso-date'
import { sortByLabel } from '@/lib/sort'
import type { Committee, ProtocolStage } from '@/types/entities'

const periods: ProtocolPeriod[] = ['all', 'month', 'quarter', 'year', 'custom']
const committees = (Object.keys(COMMITTEE_COLOR_CLASSES) as Committee[]).sort((a, b) => a.localeCompare(b, 'es'))

export function ProtocolListFiltersPanel({ value, activeCount, onApply, iconOnly }: {
  value: ProtocolListFilterState
  activeCount: number
  onApply(next: ProtocolListFilterState): void
  iconOnly?: boolean
}): JSX.Element {
  const id = useId()
  return <ListFiltersPanel value={value} clearedValue={DEFAULT_PROTOCOL_LIST_FILTERS} activeCount={activeCount} iconOnly={iconOnly}
    onApply={onApply} ariaLabel="Filtros de protocolos" description="Filtra protocolos por periodo, comité y estado."
    canApply={isFilterStateComplete}>
    {(draft, setDraft) => {
      return (
    <Stack gap={4} data-slot="protocol-list-filter-fields" className="ex-protocolo-filter-fields">
      <FormKitControl controlRef={() => {}} attributes={{ id: `${id}-period` }}>
        <Input kind="select" label="Periodo" value={draft.period}
          onChange={(event) => setDraft({ ...draft, period: event.target.value as ProtocolPeriod })}
          options={periods.map((period) => ({ value: period, label: periodLabel(period) }))} />
      </FormKitControl>
      {draft.period === 'custom' && (
        <Stack gap={2} role="group" aria-labelledby={`${id}-range-label`} aria-describedby={`${id}-range-description`} className="ex-protocolo-range">
          <span id={`${id}-range-label`} className="ex-protocolo-form-label">Rango de recepción</span>
          <Stack direction="row" wrap gap={2} className="ex-protocolo-range-inputs">
            {/* hrl-nativo: Input no reenvía min/max ni aria-label; el calendario del kit no admite rangos. */}
            <input type="date" className="ex-protocolo-date" aria-label="Fecha inicial" min="1990-01-01"
              max={draft.to || `${new Date().getFullYear() + 10}-12-31`} value={draft.from}
              onChange={(event) => setDraft({ ...draft, from: event.target.value, to: draft.to && event.target.value > draft.to ? '' : draft.to })} />
            {/* hrl-nativo: Input no reenvía min/max ni aria-label; el calendario del kit no admite rangos. */}
            <input type="date" className="ex-protocolo-date" aria-label="Fecha final" min={draft.from || '1990-01-01'}
              max={`${new Date().getFullYear() + 10}-12-31`} value={draft.to}
              onChange={(event) => setDraft({ ...draft, to: event.target.value })} />
          </Stack>
          <p id={`${id}-range-description`} aria-live="polite" className="ex-protocolo-range-description">
            {draft.from && draft.to
              ? `${formatDisplayDate(draft.from)} – ${formatDisplayDate(draft.to)}`
              : 'Selecciona la fecha inicial y final.'}
          </p>
        </Stack>
      )}
      <FormKitControl controlRef={() => {}} attributes={{ id: `${id}-committee` }}>
        <Input kind="select" label="Comité" value={draft.committee || 'all'} onChange={(event) => {
          const selected = event.target.value
          const committee = selected === 'all' ? '' : selected as Committee
          setDraft({ ...draft, committee, stage: draft.stage && stagesForCommittee(committee).includes(draft.stage) ? draft.stage : '' })
        }} options={[{ value: 'all', label: 'Todos los comités' }, ...committees.map((committee) => ({ value: committee, label: committee }))]} />
      </FormKitControl>
      <FormKitControl controlRef={() => {}} attributes={{ id: `${id}-stage` }}>
        <Input kind="select" label="Estado" value={draft.stage || 'all'}
          onChange={(event) => setDraft({ ...draft, stage: event.target.value === 'all' ? '' : event.target.value as ProtocolStage })}
          options={[{ value: 'all', label: 'Todos los estados' }, ...sortByLabel(stagesForCommittee(draft.committee).map((stage) => ({ value: stage, label: PROTOCOL_STAGE_CONFIG[stage].label })))]} />
      </FormKitControl>
    </Stack>
  )
    }}
  </ListFiltersPanel>
}
