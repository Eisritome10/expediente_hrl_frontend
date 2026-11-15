import { useEffect, useState, type ReactElement } from 'react'
import { Dialog, Spinner, Stack } from '@hrl/core-ui'
import { SharedDialogBody } from './ConfirmDialog'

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
    // hrl-nativo: texto del cronómetro de descarga; no hay temporizador en el kit.
    <p className="ex-download-elapsed">Tiempo transcurrido: {formatElapsed(seconds)}</p>
  )
}

const ignoreClose = () => {}

export function DownloadOverlay({ open, label }: DownloadOverlayProps): ReactElement {
  return (
    <>
      {open && (
        <Dialog title={label} onClose={ignoreClose} closeButton={false}
          maxWidth="calc(var(--space-6) * 12)">
          <SharedDialogBody blocking>
            <Stack align="center" gap={4} className="ex-download-content">
              <Spinner text="Esto puede tardar unos segundos. No cierres esta ventana." height="var(--space-6)" />
              <ElapsedTimer />
            </Stack>
          </SharedDialogBody>
        </Dialog>
      )}
    </>
  )
}
