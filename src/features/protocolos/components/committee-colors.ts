import type { Committee } from '@/types/entities'

export const COMMITTEE_COLOR_CLASSES: Record<Committee, string> = {
  CIC: 'bg-committee-cic text-committee-cic-foreground',
  CIEI: 'bg-committee-ciei text-committee-ciei-foreground',
}

export const CONCLUDED_COLOR_CLASS = 'bg-committee-concluded text-committee-concluded-foreground'

export const COMMITTEE_MARKER_CLASSES: Record<Committee, string> = {
  CIC: 'before:bg-committee-cic',
  CIEI: 'before:bg-committee-ciei',
}
