import type { ReactNode } from 'react'
import { XIcon } from '@phosphor-icons/react'
import {
  Dialog as DialogPrimitive,
  DialogClose,
  DialogContent,
  DialogTitle,
} from '@/components/shadcn/dialog'

interface DialogProps {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
  className?: string
}

export function Dialog({ open, onClose, title, children, footer, className }: DialogProps) {
  return (
    <DialogPrimitive
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
    >
      <DialogContent aria-describedby={undefined} className={className}>
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-5 py-3.5">
          <DialogTitle className="text-base font-semibold text-text">{title}</DialogTitle>
          <DialogClose asChild>
            <button
              type="button"
              aria-label="Cerrar"
              className="flex size-8 items-center justify-center rounded-md text-text-muted transition-colors hover:bg-surface-muted hover:text-text"
            >
              <XIcon size={18} />
            </button>
          </DialogClose>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">{children}</div>

        {footer && <div className="flex shrink-0 justify-end gap-2 border-t border-border px-5 py-4">{footer}</div>}
      </DialogContent>
    </DialogPrimitive>
  )
}
