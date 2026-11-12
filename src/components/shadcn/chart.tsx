import { createContext, useContext } from 'react'
import type { ComponentProps, CSSProperties, ReactElement, ReactNode } from 'react'
import { ResponsiveContainer, Tooltip as RechartsTooltip } from 'recharts'
import { cn } from '@/lib/cn'
import { useTheme } from '@/lib/theme'

export type ChartConfig = Record<string, {
  label?: ReactNode
  color?: string
  theme?: { light: string; dark: string }
}>

const ChartContext = createContext<ChartConfig | null>(null)

function useChart() {
  const config = useContext(ChartContext)

  if (!config) {
    throw new Error('useChart debe usarse dentro de ChartContainer')
  }

  return config
}

export function ChartContainer({
  config,
  className,
  children,
  ...props
}: ComponentProps<'div'> & {
  config: ChartConfig
  children: ReactElement
}): ReactElement {
  const { isDark } = useTheme()
  const cssVars = Object.fromEntries(
    Object.entries(config).map(([key, value]) => [
      `--color-${key}`,
      value.theme ? value.theme[isDark ? 'dark' : 'light'] : value.color,
    ]),
  ) as CSSProperties

  return (
    <ChartContext.Provider value={config}>
      <div
        data-slot="chart"
        style={cssVars}
        className={cn('flex w-full justify-center text-xs', className)}
        {...props}
      >
        <ResponsiveContainer width="100%" height="100%">
          {children}
        </ResponsiveContainer>
      </div>
    </ChartContext.Provider>
  )
}

export const ChartTooltip = RechartsTooltip

export function ChartTooltipContent({
  active,
  payload,
  label,
  labelKey,
  hideLabel,
  className,
}: {
  active?: boolean
  payload?: {
    dataKey?: string | number
    name?: string | number
    value?: number | string
    color?: string
    payload?: Record<string, unknown>
  }[]
  label?: ReactNode
  labelKey?: string
  hideLabel?: boolean
  className?: string
}): ReactElement | null {
  const config = useChart()

  if (!active || !payload?.length) return null

  const tooltipLabel = labelKey
    ? String(payload[0].payload?.[labelKey] ?? '')
    : label

  return (
    <div
      data-slot="chart-tooltip-content"
      className={cn(
        'rounded-lg border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg',
        className,
      )}
    >
      {!hideLabel && <div className="mb-1 font-medium">{tooltipLabel}</div>}
      <div className="grid gap-1">
        {payload.map((item, index) => (
          <div key={`${item.dataKey ?? item.name ?? 'item'}-${index}`} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="size-2 shrink-0 rounded-full"
              style={{
                backgroundColor: typeof item.payload?.fill === 'string'
                  ? item.payload.fill
                  : item.color,
              }}
            />
            <span>{config[item.dataKey ?? '']?.label ?? item.name}</span>
            <span className="ml-auto font-semibold tabular-nums">
              {Number(item.value).toLocaleString('es-PE')}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
