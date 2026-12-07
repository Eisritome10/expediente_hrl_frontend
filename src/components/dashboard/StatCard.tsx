import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { Icon, StatCard as KitStatCard } from '@hrl/core-ui'

type TrendPoint = { label: string; value: number; title?: string }

type StatCardProps = {
  label: string
  value: ReactNode
  note?: ReactNode
  info?: string
  tone?: 'neutral' | 'success' | 'warning' | 'muted'
  percent?: number
  trend?: TrendPoint[]
}

export function StatCard({ label, value, note, info, tone = 'neutral', percent, trend }: StatCardProps) {
  const container = useRef<HTMLDivElement>(null)
  // Preserve the existing styling/test slots on the kit's equivalent elements.
  useLayoutEffect(() => {
    const slots = {
      '.hrl-stat__top': 'stat-heading', '.hrl-stat__label': 'stat-label',
      '.hrl-stat__cuerpo': 'stat-body', '.hrl-stat__value': 'stat-value',
      '.hrl-stat__note': 'stat-note', '.hrl-stat__track': 'stat-track',
      '.hrl-stat__bar': 'stat-bar', '.hrl-stat__tendencia': 'stat-trend',
      '.hrl-stat__tendencia-hueco': 'stat-trend-empty',
      '.hrl-stat__tendencia-barra': 'stat-trend-bar',
      '.hrl-stat__tendencia-mes': 'stat-trend-label',
    }
    if (!container.current?.querySelector('.hrl-stat__cuerpo')) {
      container.current?.querySelector('.hrl-stat')?.setAttribute('data-slot', 'stat-body')
    }
    for (const [selector, slot] of Object.entries(slots)) {
      container.current?.querySelectorAll(selector).forEach((element) => element.setAttribute('data-slot', slot))
    }
  }, [label, value, note, info, percent, trend])
  const severity = { neutral: 'neutral', success: 'normal', warning: 'suspect', muted: 'nodata' } as const
  return (
    <div ref={container} className={`ex-stat ex-stat--${tone}`} data-slot="stat-card">
      <KitStatCard label={label} value={value} note={note} info={info} severity={severity[tone]}
        percent={percent} trend={trend && trend.length >= 2 ? { points: trend, label: 'Tendencia' } : undefined} />
      {tone === 'warning' && <span className="ex-stat__warning"><Icon name="sh-warn" aria-hidden="true" /></span>}
    </div>
  )
}
