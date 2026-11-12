import { useEffect, useState } from 'react'
import type { ReactElement } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/shadcn/dialog'

export interface DownloadOverlayProps {
  open: boolean
  label: string
}

function formatElapsed(n: number): string {
  if (n < 60) return `${n} s`
  return `${Math.floor(n / 60)} min ${String(n % 60).padStart(2, '0')} s`
}

function ElapsedTimer(): ReactElement {
  const [seconds, setSeconds] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(interval)
  }, [])

  return (
    <p className="text-sm tabular-nums text-text-muted">
      Tiempo transcurrido: {formatElapsed(seconds)}
    </p>
  )
}

export function DownloadOverlay({ open, label }: DownloadOverlayProps): ReactElement {
  return (
    <Dialog open={open}>
      <DialogContent
        showCloseButton={false}
        className="max-w-xs items-center gap-4 p-8 text-center"
        onEscapeKeyDown={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
      >
        <span aria-hidden className="size-10 animate-spin rounded-full border-4 border-brand-100 border-t-action" />
        <DialogHeader className="items-center">
          <DialogTitle>{label}</DialogTitle>
          <DialogDescription>
            Esto puede tardar unos segundos. No cierres esta ventana.
          </DialogDescription>
        </DialogHeader>
        <ElapsedTimer />
      </DialogContent>
    </Dialog>
  )
}
