import { CompactSelect } from '@hrl/core-ui'
import type { Committee, ProtocolStage } from '@/types/entities'
import { PROTOCOL_STAGE_CONFIG } from './protocol-status'
import { stagesForCommittee } from './protocol-filters'

export function ProtocolFilters({ committee, stage, onChange }: {
  committee: Committee | ''
  stage: ProtocolStage | ''
  onChange: (committee: Committee | '', stage: ProtocolStage | '') => void
}) {
  return <>
    <div className="ex-protocolo-filter ex-protocolo-filter--committee"><CompactSelect aria-label="Filtrar por comité" value={committee || 'all'} onChange={(event) => {
      const value = event.target.value
      const next = value === 'all' ? '' : value as Committee
      onChange(next, stage && stagesForCommittee(next).includes(stage) ? stage : '')
    }} options={[{ value: 'all', label: 'Todos los comités' }, { value: 'CIC', label: 'CIC' }, { value: 'CIEI', label: 'CIEI' }]} /></div>
    <div className="ex-protocolo-filter ex-protocolo-filter--stage"><CompactSelect aria-label="Filtrar por estado" value={stage || 'all'}
      onChange={(event) => onChange(committee, event.target.value === 'all' ? '' : event.target.value as ProtocolStage)}
      options={[{ value: 'all', label: 'Todos los estados' }, ...stagesForCommittee(committee).map((value) => ({ value, label: PROTOCOL_STAGE_CONFIG[value].label }))]} /></div>
  </>
}
