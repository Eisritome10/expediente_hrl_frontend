import type { HTMLAttributes, ReactNode } from 'react'
import { Card as CardPrimitive } from '@/components/shadcn/card'
import { cn } from '@/lib/cn'

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  // modo legado: los 25 usos existentes pasan su propio padding y children libres;
  // las páginas rediseñadas usan el primitivo de `shadcn/card` directamente.
  return (
    <CardPrimitive
      className={cn('gap-0 py-0', className)}
      {...props}
    />
  )
}

export function CardHeader({
  title,
  icon,
  action,
}: {
  title: string
  icon?: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-t-xl bg-action px-5 py-3.5 text-white">
      <div className="flex items-center gap-2.5">
        {icon}
        <h2 className="text-sm font-semibold tracking-wide">{title}</h2>
      </div>
      {action}
    </div>
  )
}
