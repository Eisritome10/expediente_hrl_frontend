import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { Committee, ProtocolStage } from '@/types/entities'
import { PROTOCOL_STAGE_CONFIG } from './protocol-status'
import { stagesForCommittee } from './protocol-filters'

export function ProtocolFilters({ committee, stage, onChange }: {
  committee: Committee | ''
  stage: ProtocolStage | ''
  onChange: (committee: Committee | '', stage: ProtocolStage | '') => void
}) {
  return <>
    <Select value={committee || 'all'} onValueChange={(value) => {
      const next = value === 'all' ? '' : value as Committee
      onChange(next, stage && stagesForCommittee(next).includes(stage) ? stage : '')
    }}>
      <SelectTrigger aria-label="Filtrar por comité" className="w-full sm:w-40"><SelectValue /></SelectTrigger>
      <SelectContent>
        <SelectItem value="all">Todos los comités</SelectItem>
        <SelectItem value="CIC">CIC</SelectItem>
        <SelectItem value="CIEI">CIEI</SelectItem>
      </SelectContent>
    </Select>
    <Select value={stage || 'all'} onValueChange={(value) => onChange(committee, value === 'all' ? '' : value as ProtocolStage)}>
      <SelectTrigger aria-label="Filtrar por estado" className="w-full sm:w-44"><SelectValue /></SelectTrigger>
      <SelectContent>
        <SelectItem value="all">Todos los estados</SelectItem>
        {stagesForCommittee(committee).map((value) => <SelectItem key={value} value={value}>{PROTOCOL_STAGE_CONFIG[value].label}</SelectItem>)}
      </SelectContent>
    </Select>
  </>
}
