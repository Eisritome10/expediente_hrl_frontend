import type { Committee, ProtocolStage } from '@/types/entities'
import { PROTOCOL_STAGE_CONFIG } from './protocol-status.ts'
import { formatDisplayDate, toIsoDate } from '../../../lib/iso-date.ts'

export type ProtocolPeriod = 'all' | 'month' | 'quarter' | 'year' | 'custom'

export interface ProtocolListFilterState {
  period: ProtocolPeriod
  from: string
  to: string
  committee: Committee | ''
  stage: ProtocolStage | ''
}

export const DEFAULT_PROTOCOL_LIST_FILTERS: ProtocolListFilterState = {
  period: 'all', from: '', to: '', committee: '', stage: '',
}

export interface ReceptionRange { from?: string; to?: string }
export type ProtocolFilterKey = 'period' | 'committee' | 'stage'
export interface ProtocolFilterChip { key: ProtocolFilterKey; label: string }

export function periodLabel(period: ProtocolPeriod, now = new Date()): string {
  switch (period) {
    case 'all': return 'Todos'
    case 'month': return 'Mes actual'
    case 'quarter': return 'Trimestre actual'
    case 'year': return `Año ${now.getFullYear()}`
    case 'custom': return 'Rango personalizado'
  }
}

export function resolveReceptionRange(filters: ProtocolListFilterState, now = new Date()): ReceptionRange {
  switch (filters.period) {
    case 'all': return {}
    case 'month': return {
      from: toIsoDate(new Date(now.getFullYear(), now.getMonth(), 1)),
      to: toIsoDate(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
    }
    case 'quarter': {
      const year = now.getUTCFullYear()
      const quarter = Math.floor(now.getUTCMonth() / 3)
      return {
        from: new Date(Date.UTC(year, quarter * 3, 1)).toISOString().slice(0, 10),
        to: new Date(Date.UTC(year, quarter * 3 + 3, 0)).toISOString().slice(0, 10),
      }
    }
    case 'year': return { from: `${now.getFullYear()}-01-01`, to: `${now.getFullYear()}-12-31` }
    case 'custom': return isFilterStateComplete(filters) ? { from: filters.from, to: filters.to } : {}
  }
}

export function isFilterStateComplete(filters: ProtocolListFilterState): boolean {
  return filters.period !== 'custom' || Boolean(filters.from && filters.to && filters.from <= filters.to)
}

export function activeFilterChips(filters: ProtocolListFilterState, now = new Date()): ProtocolFilterChip[] {
  const chips: ProtocolFilterChip[] = []
  if (filters.period !== 'all') {
    chips.push({
      key: 'period',
      label: filters.period === 'custom'
        ? `${formatDisplayDate(filters.from)} – ${formatDisplayDate(filters.to)}`
        : periodLabel(filters.period, now),
    })
  }
  if (filters.committee) chips.push({ key: 'committee', label: filters.committee })
  if (filters.stage) chips.push({ key: 'stage', label: PROTOCOL_STAGE_CONFIG[filters.stage].label })
  return chips
}

export function removeProtocolFilter(filters: ProtocolListFilterState, key: ProtocolFilterKey): ProtocolListFilterState {
  return key === 'period'
    ? { ...filters, period: 'all', from: '', to: '' }
    : { ...filters, [key]: '' }
}
