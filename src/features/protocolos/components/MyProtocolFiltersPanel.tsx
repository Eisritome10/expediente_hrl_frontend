import { useId } from 'react'
import { Input, Stack } from '@hrl/core-ui'
import { FormKitControl } from '@/components/shared/form/FormInput'
import { ListFiltersPanel } from '@/components/shared/list/ListFiltersPanel'
import { stagesForCommittee } from './protocol-filters'
import { PROTOCOL_STAGE_CONFIG } from './protocol-status'
import type { Committee, ProtocolStage } from '@/types/entities'

export type MyProtocolFilters = { committee: Committee | ''; stage: ProtocolStage | '' }

const EMPTY_FILTERS: MyProtocolFilters = { committee: '', stage: '' }

export function MyProtocolFiltersPanel({ value, activeCount, onApply, iconOnly }: {
  value: MyProtocolFilters
  activeCount: number
  onApply(next: MyProtocolFilters): void
  iconOnly?: boolean
}) {
  const id = useId()
  return <ListFiltersPanel value={value} clearedValue={EMPTY_FILTERS} activeCount={activeCount} iconOnly={iconOnly}
    onApply={onApply} ariaLabel="Filtros de mis protocolos" description="Filtra los protocolos por comité y estado.">
    {(draft, setDraft) => <Stack gap={4} data-slot="my-protocol-filter-fields" className="ex-protocolo-filter-fields">
      <FormKitControl controlRef={() => {}} attributes={{ id: `${id}-committee` }}>
        <Input kind="select" label="Comité" value={draft.committee || 'all'} onChange={(event) => {
          const selected = event.target.value
          const committee = selected === 'all' ? '' : selected as Committee
          setDraft({ committee, stage: draft.stage && stagesForCommittee(committee).includes(draft.stage) ? draft.stage : '' })
        }} options={[
          { value: 'all', label: 'Todos los comités' },
          { value: 'CIC', label: 'CIC' },
          { value: 'CIEI', label: 'CIEI' },
        ]} />
      </FormKitControl>
      <FormKitControl controlRef={() => {}} attributes={{ id: `${id}-stage` }}>
        <Input kind="select" label="Estado" value={draft.stage || 'all'} onChange={(event) => {
          setDraft({ ...draft, stage: event.target.value === 'all' ? '' : event.target.value as ProtocolStage })
        }} options={[
          { value: 'all', label: 'Todos los estados' },
          ...stagesForCommittee(draft.committee).map((stage) => ({ value: stage, label: PROTOCOL_STAGE_CONFIG[stage].label })),
        ]} />
      </FormKitControl>
    </Stack>}
  </ListFiltersPanel>
}
