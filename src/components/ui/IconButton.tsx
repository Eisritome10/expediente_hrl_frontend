import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { Button as ButtonPrimitive } from '@/components/shadcn/button'
import { Tooltip } from '@/components/ui/Tooltip'
import { cn } from '@/lib/cn'

type Tone = 'neutral' | 'danger'

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: Tone
  tooltip?: string
  tooltipSide?: 'top' | 'right' | 'bottom' | 'left'
}

const toneClasses: Record<Tone, string> = {
  neutral: 'text-text-muted hover:bg-surface-muted hover:text-text focus-visible:ring-brand-500/50',
  danger: 'text-text-muted hover:bg-red-50 hover:text-red-600 focus-visible:ring-red-500/50',
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { className, tone = 'neutral', type = 'button', tooltip, tooltipSide = 'top', ...props },
  ref,
) {
  const button = (
    <ButtonPrimitive
      ref={ref}
      type={type}
      variant="ghost"
      size="icon"
      className={cn(
        'size-auto p-1.5 pointer-coarse:p-2.5 active:scale-95 focus-visible:ring-offset-1',
        toneClasses[tone],
        className,
      )}
      {...props}
    />
  )

  return tooltip ? (
    <Tooltip content={tooltip} side={tooltipSide}>
      {button}
    </Tooltip>
  ) : button
})
