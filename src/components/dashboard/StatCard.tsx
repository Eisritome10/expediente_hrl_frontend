import type { ReactNode } from 'react'
import { Info, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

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

function Trend({ points }: { points: TrendPoint[] }) {
  if (points.length < 2) return null
  const maximum = Math.max(...points.map((point) => point.value), 0)
  const width = (56 - 3 * (points.length - 1)) / points.length
  const detail = points.map((point) => `${point.title ?? point.label} ${point.value.toLocaleString('es-PE')}`).join(' · ')

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <svg data-slot="stat-trend" className="min-w-0 shrink font-mono text-[7px] tabular-nums" width="56" height="24" viewBox="0 0 56 24" role="img" aria-label={`Tendencia: ${detail}`}>
          {points.map((point, index) => {
            const current = index === points.length - 1
            const x = index * (width + 3)
            const height = maximum === 0 ? 0 : Math.max(2, (point.value / maximum) * 14)
            return (
              <g key={`${point.label}-${index}`}>
                <title>{`${point.title ?? point.label}: ${point.value.toLocaleString('es-PE')}`}</title>
                {maximum === 0 ? (
                  <line data-slot="stat-trend-empty" x1={x} x2={x + width} y1="14" y2="14" stroke="currentColor" strokeDasharray="2 2" className="text-muted-foreground" />
                ) : (
                  <rect data-slot="stat-trend-bar" x={x} y={15 - height} width={width} height={height} className={cn('fill-muted-foreground/40', current && 'fill-primary')} />
                )}
                {(index === 0 || current) && (
                  <text data-slot="stat-trend-label" x={current ? 56 : 0} y="23" textAnchor={current ? 'end' : 'start'} className="fill-muted-foreground">{point.label}</text>
                )}
              </g>
            )
          })}
        </svg>
      </TooltipTrigger>
      <TooltipContent className="max-w-80">Tendencia: {detail}</TooltipContent>
    </Tooltip>
  )
}

export function StatCard({ label, value, note, info, tone = 'neutral', percent, trend }: StatCardProps) {
  const fill = cn('bg-foreground', tone === 'success' && 'bg-success', tone === 'warning' && 'bg-warning', tone === 'muted' && 'bg-muted-foreground')

  return (
    <article data-slot="stat-card" className="relative grid min-w-0 grid-rows-[24px_24px_28px] gap-1 bg-card p-3 lg:max-xl:grid-rows-[36px_24px_28px]">
      <div data-slot="stat-heading" className="min-w-0">
        <span data-slot="stat-label" className={cn('section-heading block text-[10px] leading-3 font-medium text-muted-foreground', tone === 'warning' && 'before:bg-warning')}>{label}</span>
      </div>
      <div data-slot="stat-body" className="flex min-w-0 items-center gap-0.5">
        <strong data-slot="stat-value" className={cn('font-mono text-[20px] leading-6 font-semibold whitespace-nowrap tabular-nums xl:text-[22px]', tone === 'muted' && 'text-xs text-muted-foreground xl:text-xs')}>{value}</strong>
        <div className="ml-auto flex min-w-0 items-center gap-0.5">
          {trend && <Trend points={trend} />}
          {info && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button type="button" variant="ghost" size="icon-xs" aria-label={label} className="size-4 text-muted-foreground">
                  <Info className="size-3.5" aria-hidden="true" />
                </Button>
              </TooltipTrigger>
              <TooltipContent className="max-w-80">{info}</TooltipContent>
            </Tooltip>
          )}
          {tone === 'warning' && <TriangleAlert className="size-3.5 shrink-0 text-warning-foreground" aria-hidden="true" />}
        </div>
      </div>
      <span data-slot="stat-note" className="text-2xs leading-[14px] text-muted-foreground tabular-nums">{note}</span>
      {typeof percent === 'number' && (
        <div data-slot="stat-track" className="absolute inset-x-3 bottom-0 h-1 overflow-hidden bg-muted" aria-hidden="true">
          <div data-slot="stat-bar" className={cn('h-full', fill)} style={{ width: `${Math.max(0, Math.min(100, percent))}%` }} />
        </div>
      )}
    </article>
  )
}
