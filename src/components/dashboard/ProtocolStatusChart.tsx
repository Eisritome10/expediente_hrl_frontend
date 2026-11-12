import type { ReactElement } from 'react'
import { Bar, BarChart, Cell, LabelList, XAxis, YAxis } from 'recharts'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/shadcn/chart'
import type { ChartConfig } from '@/components/shadcn/chart'
import type { ProtocolStatus } from '@/types/entities'

const shortLabels: Record<ProtocolStatus, string> = {
  CREATED: 'Creado',
  CIC_OBSERVED: 'Obs. CIC',
  CIC_CORRECTED: 'Corr. CIC',
  CIEI_OBSERVED: 'Obs. CIEI',
  CIEI_CORRECTED: 'Corr. CIEI',
  FINALIZED: 'Finalizado',
}

export function ProtocolStatusChart({
  byStatus,
  statuses,
  labels,
}: {
  byStatus: Record<ProtocolStatus, number>
  statuses: readonly ProtocolStatus[]
  labels: Record<ProtocolStatus, string>
}): ReactElement {
  const config: ChartConfig = {
    CREATED: {
      label: labels.CREATED,
      theme: { light: '#5c655f', dark: '#a3ada6' },
    },
    CIC_OBSERVED: {
      label: labels.CIC_OBSERVED,
      theme: { light: '#b45309', dark: '#f0bf5e' },
    },
    CIC_CORRECTED: {
      label: labels.CIC_CORRECTED,
      theme: { light: '#2563eb', dark: '#6aa5f0' },
    },
    CIEI_OBSERVED: {
      label: labels.CIEI_OBSERVED,
      theme: { light: '#b45309', dark: '#f0bf5e' },
    },
    CIEI_CORRECTED: {
      label: labels.CIEI_CORRECTED,
      theme: { light: '#2563eb', dark: '#6aa5f0' },
    },
    FINALIZED: {
      label: labels.FINALIZED,
      theme: { light: '#2e7d32', dark: '#4fb072' },
    },
  }
  const data = statuses.map((status) => ({
    status,
    short: shortLabels[status],
    fullLabel: labels[status],
    count: byStatus[status] ?? 0,
    fill: `var(--color-${status})`,
  }))
  const reduceMotion = typeof window !== 'undefined'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (data.reduce((total, row) => total + row.count, 0) === 0) {
    return (
      <p className="py-10 text-center text-sm text-text-muted">
        No hay protocolos en este periodo.
      </p>
    )
  }

  return (
    <div
      role="img"
      aria-label="Gráfico de barras con la cantidad de protocolos por estado"
    >
      <ChartContainer config={config} className="h-64 w-full">
        <BarChart
          accessibilityLayer
          layout="vertical"
          data={data}
          margin={{ top: 4, right: 32, bottom: 4, left: 0 }}
        >
          <XAxis type="number" hide />
          <YAxis
            dataKey="short"
            type="category"
            tickLine={false}
            axisLine={false}
            width={88}
            tick={{ fill: 'var(--color-text-muted)', fontSize: 12 }}
          />
          <ChartTooltip
            cursor={{ fill: 'var(--color-wash)' }}
            content={<ChartTooltipContent labelKey="fullLabel" />}
          />
          <Bar dataKey="count" radius={4} isAnimationActive={!reduceMotion}>
            {data.map((row) => <Cell key={row.status} fill={row.fill} />)}
            <LabelList
              dataKey="count"
              position="right"
              fill="var(--color-text)"
              fontSize={12}
            />
          </Bar>
        </BarChart>
      </ChartContainer>
    </div>
  )
}
