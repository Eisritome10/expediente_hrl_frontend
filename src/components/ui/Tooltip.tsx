import type { ReactElement, ReactNode } from 'react'
import {
  Tooltip as TooltipPrimitive,
  TooltipContent,
  TooltipTrigger,
} from '@/components/shadcn/tooltip'

export function Tooltip({
  content,
  children,
  side = 'top',
  align = 'center',
  delayDuration,
  disabled = false,
}: {
  content: ReactNode
  children: ReactElement
  side?: 'top' | 'right' | 'bottom' | 'left'
  align?: 'start' | 'center' | 'end'
  delayDuration?: number
  disabled?: boolean
}): ReactElement {
  if (disabled || !content) return children

  return (
    <TooltipPrimitive {...(delayDuration !== undefined ? { delayDuration } : {})}>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side={side} align={align}>
        {content}
      </TooltipContent>
    </TooltipPrimitive>
  )
}
