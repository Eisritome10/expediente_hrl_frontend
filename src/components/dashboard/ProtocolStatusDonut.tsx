import type { CSSProperties, ReactElement } from 'react'
import { Cell, Pie, PieChart } from 'recharts'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/shadcn/chart'
import type { ChartConfig } from '@/components/shadcn/chart'
import { useTheme } from '@/lib/theme'
import type { ProtocolStatus } from '@/types/entities'
import { groupProtocolStatuses, PROTOCOL_STATUS_GROUPS } from './protocol-status-groups'
import type { ProtocolStatusGroupKey } from './protocol-status-groups'

const groupThemes: Record<ProtocolStatusGroupKey, { light: string; dark: string }> = {
  inProgress: { light: '#2563eb', dark: '#6aa5f0' },
  observed: { light: '#b45309', dark: '#f0bf5e' },
  finalized: { light: '#2e7d32', dark: '#4fb072' },
}

export function ProtocolStatusDonut({
  byStatus,
}: {
  byStatus: Record<ProtocolStatus, number>
}): ReactElement {
  const { isDark } = useTheme()
  const config: ChartConfig = Object.fromEntries(
    PROTOCOL_STATUS_GROUPS.map((group) => [group.key, {
      label: group.label,
      theme: groupThemes[group.key],
    }]),
  )
  const data = groupProtocolStatuses(byStatus).map((group) => ({
    ...group,
    fill: `var(--color-${group.key})`,
  }))
  const total = data.reduce((sum, row) => sum + row.count, 0)
  const reduceMotion = typeof window !== 'undefined'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (total === 0) {
    return (
      <p className="py-10 text-center text-sm text-text-muted">
        No hay protocolos en este periodo.
      </p>
    )
  }

  const summary = data.map((row) => {
    const label = row.key === 'observed' && row.count === 1
      ? 'observado'
      : row.key === 'finalized' && row.count === 1
        ? 'finalizado'
        : row.label.toLocaleLowerCase('es-PE')
    return `${row.count} ${label}`
  }).join(', ')
  // The HTML legend sits outside ChartContainer and needs the same color variables.
  const cssVars = Object.fromEntries(
    PROTOCOL_STATUS_GROUPS.map((group) => [
      `--color-${group.key}`,
      groupThemes[group.key][isDark ? 'dark' : 'light'],
    ]),
  ) as CSSProperties

  return (
    <div
      role="img"
      aria-label={`Gráfico de dona: ${summary}. Total ${total} protocolos`}
      style={cssVars}
    >
      <div className="relative">
        <ChartContainer config={config} className="h-56 w-full">
          <PieChart>
            <ChartTooltip content={<ChartTooltipContent hideLabel />} />
            <Pie
              data={data}
              dataKey="count"
              nameKey="label"
              innerRadius="62%"
              outerRadius="88%"
              paddingAngle={2}
              strokeWidth={0}
              isAnimationActive={!reduceMotion}
            >
              {data.map((row) => <Cell key={row.key} fill={row.fill} />)}
            </Pie>
          </PieChart>
        </ChartContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-semibold tabular-nums text-text">
            {total.toLocaleString('es-PE')}
          </span>
          <span className="text-xs text-text-muted">protocolos</span>
        </div>
      </div>
      <ul className="mt-4 grid gap-2">
        {data.map((row) => (
          <li key={row.key} className="flex items-center gap-2 text-sm text-text">
            <span
              aria-hidden
              className="size-2.5 rounded-full"
              style={{ backgroundColor: row.fill }}
            />
            <span>{row.label}</span>
            <span className="ml-auto tabular-nums">
              {row.count.toLocaleString('es-PE')} ({Math.round((row.count / total) * 100)}%)
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
