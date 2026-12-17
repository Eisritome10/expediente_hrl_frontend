import type { Committee } from '@/types/entities'

export const COMMITTEE_COLOR_CLASSES: Record<Committee, string> = {
  CIC: 'ex-committee--cic',
  CIEI: 'ex-committee--ciei',
}

export const CONCLUDED_COLOR_CLASS = 'ex-committee--concluded'

export const COMMITTEE_MARKER_CLASSES: Record<Committee, string> = {
  CIC: 'ex-committee-marker--cic',
  CIEI: 'ex-committee-marker--ciei',
}
