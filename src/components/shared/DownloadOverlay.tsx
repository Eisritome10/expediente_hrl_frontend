import { useEffect, useRef, useState, type ReactElement } from 'react'
import { Loader2 } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'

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
    <p data-slot="download-elapsed" className="font-mono text-xs text-muted-foreground tabular-nums">Tiempo transcurrido: {formatElapsed(seconds)}</p>
  )
}

export function DownloadOverlay({ open, label }: DownloadOverlayProps): ReactElement | null {
  return open ? <OpenDownloadOverlay label={label} /> : null
}

function OpenDownloadOverlay({ label }: Pick<DownloadOverlayProps, 'label'>): ReactElement {
  const [previous] = useState(() => document.activeElement instanceof HTMLElement ? document.activeElement : null)
  const content = useRef<HTMLDivElement>(null)
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      queueMicrotask(() => {
        if (!mounted.current && previous?.isConnected) previous.focus()
      })
    }
  }, [previous])

  return (
    <Dialog open>
      <DialogContent ref={content} showCloseButton={false} onEscapeKeyDown={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          if (!content.current?.isConnected && previous?.isConnected) previous.focus()
        }}
        onInteractOutside={(event) => event.preventDefault()}>
        <DialogHeader>
          <DialogTitle>{label}</DialogTitle>
          <DialogDescription>Esto puede tardar unos segundos. No cierres esta ventana.</DialogDescription>
        </DialogHeader>
        <div data-slot="download-progress" className="flex flex-col items-center gap-4" role="status" aria-label="Descargando">
          <Loader2 className="size-6 animate-spin" aria-hidden="true" />
          <ElapsedTimer />
        </div>
      </DialogContent>
    </Dialog>
  )
}
